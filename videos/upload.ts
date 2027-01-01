/**
 * Uploads the puzzle videos that are due to YouTube as private, each with a time to go public.
 *   RECORDS=uploads.json node upload.ts <folder of mp4s>   says what it would do, and uploads nothing
 *   node upload.ts <folder of mp4s> --upload               does it
 *
 * It writes down that an upload is starting before it sends anything, and YouTube's id straight after. So a
 * second run skips what is done. If a run died in between, nobody can know if the video arrived, so it leaves
 * that one alone and asks a person to look. One video's trouble never stops the others.
 *
 * After the uploads, each video goes in the playlist. It looks there first, so none is added twice, and if
 * that fails, the next run adds the video without uploading it again.
 *
 * It uses nothing but Node, so that no package is ever near the YouTube keys.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { due, readPuzzles } from './due.ts';
import type { Puzzle, Video } from './month.ts';
import { langFor, tagOf } from './words.ts';

export interface Entry {
	state: 'started' | 'uploaded';
	videoId?: string;
	/** The playlist it was added to. */
	playlist?: string;
	title: string;
	publishAt: string;
	at: string;
}
export type Log = Record<string, Entry>;
export interface Records {
	read(): Promise<Log>;
	/** Must not return until it is safely stored. */
	write(log: Log, why: string): Promise<void>;
}
/** Somewhere that videos go: YouTube here, and TikTok in tiktok.ts. */
export interface Platform {
	/** Where a person can see if a video arrived. YouTube Studio if left out. */
	look?: string;
	/** Its records, on the video-records branch. uploads.json if left out. */
	file?: string;
	/** Sends one video, and gives back its id. */
	upload(video: Video, file: Buffer): Promise<string>;
	/** Puts a video in the playlist, unless it is there already. Gives back the playlist's id. */
	addToPlaylist?(videoId: string): Promise<string>;
}
export type YouTube = Required<Pick<Platform, 'upload' | 'addToPlaylist'>>;

/** Nothing was sent, so it is safe to try again. */
export class NotSent extends Error {}
const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

/** Gives back what went wrong. Empty if all is well. `most` is how many to send in this run. */
export async function uploadDue(puzzles: Puzzle[], folder: string, records: Records, platform: Platform, say: (text: string) => void, now = Date.now, most = Infinity): Promise<string[]> {
	const log = await records.read();
	const troubles = Object.keys(log)
		.filter((id) => log[id].state === 'started')
		.map(
			(id) =>
				`An earlier run stopped while uploading ${id}. Look in ${platform.look ?? 'YouTube Studio'}. In ${platform.file ?? 'uploads.json'} on the video-records branch, ` +
				'add its videoId and set the state to "uploaded" if it is there, or delete its entry if it is not.'
		);
	const left = due(now(), puzzles, log).slice(0, most);
	say(`${left.length} to upload.`);
	for (const video of left) {
		const { id, date, title, publishAt } = video;
		const file = join(folder, `${id}.mp4`);
		if (!existsSync(file)) {
			troubles.push(`${date} ${id} was not rendered. The next run tries again.`);
			continue;
		}
		const film = readFileSync(file);
		log[id] = { state: 'started', title, publishAt, at: new Date(now()).toISOString() };
		await records.write(log, `Start ${id}`);
		try {
			const videoId = await platform.upload(video, film);
			log[id] = { state: 'uploaded', videoId, title, publishAt, at: new Date(now()).toISOString() };
		} catch (error) {
			troubles.push(`${date} ${id}: ${reason(error)}`);
			if (!(error instanceof NotSent)) continue;
			delete log[id];
		}
		await records.write(log, log[id] ? `Uploaded ${id}` : `Nothing was sent for ${id}`);
		if (log[id]) say(`${date} ${id} is uploaded as ${log[id].videoId}, and goes public at ${publishAt}.`);
	}
	// Last, so that trouble with the playlist never holds up an upload.
	for (const [id, entry] of Object.entries(log)) {
		if (!platform.addToPlaylist) break;
		if (entry.state !== 'uploaded' || entry.playlist) continue;
		try {
			entry.playlist = await platform.addToPlaylist(entry.videoId!);
		} catch (error) {
			troubles.push(`${id} is uploaded, but not in the playlist: ${reason(error)}`);
			continue;
		}
		await records.write(log, `Playlist ${id}`);
		say(`${id} is in the playlist.`);
	}
	return troubles;
}

/** What YouTube is told about a video. */
export const details = ({ variant, title, description, publishAt }: Video) => ({
	snippet: { title, description, categoryId: '20', defaultLanguage: tagOf[langFor(variant)] }, // 20 is Gaming
	// Always say private. Left out, YouTube could make it public at once.
	status: { privacyStatus: 'private', publishAt, selfDeclaredMadeForKids: false }
});

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
async function must(response: Response, what: string): Promise<Response> {
	if (!response.ok) throw new Error(`${what} failed: ${response.status} ${(await response.text()).slice(0, 500)}`);
	return response;
}

export function youtubeAt(
	keys: { id: string; secret: string; refresh: string },
	playlist: string,
	tokens = 'https://oauth2.googleapis.com/token',
	api = 'https://www.googleapis.com/upload/youtube/v3/videos',
	items = 'https://www.googleapis.com/youtube/v3/playlistItems',
	pause = 5000
): YouTube {
	async function signIn(): Promise<string> {
		const signedIn = await must(
			await fetch(tokens, { method: 'POST', body: new URLSearchParams({ client_id: keys.id, client_secret: keys.secret, refresh_token: keys.refresh, grant_type: 'refresh_token' }) }),
			'Signing in to YouTube'
		);
		return ((await signedIn.json()) as { access_token: string }).access_token;
	}
	/** Gives back the address to send the film to. Until something is sent there, there is no video. */
	async function start(video: Video, size: number): Promise<string> {
		const access_token = await signIn();
		const begun = await must(
			await fetch(`${api}?uploadType=resumable&part=snippet,status`, {
				method: 'POST',
				headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json', 'x-upload-content-type': 'video/mp4', 'x-upload-content-length': String(size) },
				body: JSON.stringify(details(video))
			}),
			`Starting ${video.id}`
		);
		const session = begun.headers.get('location');
		if (!session) throw new Error(`YouTube gave nowhere to send ${video.id}.`);
		return session;
	}
	return {
		async addToPlaylist(videoId) {
			const headers = { authorization: `Bearer ${await signIn()}`, 'content-type': 'application/json' };
			const body = JSON.stringify({ snippet: { playlistId: playlist, resourceId: { kind: 'youtube#video', videoId } } });
			for (let attempt = 0; ; attempt++) {
				if (attempt) await wait(pause * attempt);
				// YouTube lets a playlist hold the same video twice, so look first, every time.
				const there = await must(await fetch(`${items}?${new URLSearchParams({ part: 'id', playlistId: playlist, videoId })}`, { headers }), 'Looking in the playlist');
				if (((await there.json()) as { items?: unknown[] }).items?.length) return playlist;
				const added = await fetch(`${items}?part=snippet`, { method: 'POST', headers, body });
				// 409 and 5xx mean YouTube was busy.
				if ((added.status === 409 || added.status >= 500) && attempt < 4) continue;
				await must(added, `Adding ${videoId} to the playlist`);
				return playlist;
			}
		},
		async upload(video, file) {
			const session = await start(video, file.length).catch((error) => {
				throw new NotSent(reason(error));
			});

			// If the connection drops, ask how much arrived and carry on from there. This can't make a second video.
			const total = file.length;
			let from: number | null = 0; // null when we have to ask
			for (let attempt = 0; attempt < 10; attempt++) {
				if (attempt) await wait(pause * attempt);
				let response: Response;
				try {
					response = await fetch(session, {
						method: 'PUT',
						headers: { 'content-range': from === null ? `bytes */${total}` : `bytes ${from}-${total - 1}/${total}` },
						body: from === null ? undefined : new Uint8Array(file.subarray(from))
					});
				} catch {
					from = null;
					continue;
				}
				if (response.status === 308) {
					const end = /-(\d+)$/.exec(response.headers.get('range') ?? '')?.[1];
					from = end ? Number(end) + 1 : 0;
				} else if (response.status >= 500) from = null;
				else {
					const { id } = (await (await must(response, `Sending ${video.id}`)).json()) as { id?: string };
					if (!id) throw new Error(`YouTube gave no id for ${video.id}.`);
					return id;
				}
			}
			throw new Error(`Gave up sending ${video.id}.`);
		}
	};
}

/** Keeps the records on a branch of its own, so that writing to it does not rebuild the website. */
export function githubRecords(repo: string, token: string, api = 'https://api.github.com', name = 'uploads.json'): Records {
	const branch = 'video-records';
	const file = `${api}/repos/${repo}/contents/${name}`;
	const headers = { authorization: `Bearer ${token}`, accept: 'application/vnd.github+json', 'x-github-api-version': '2022-11-28' };
	let sha: string | undefined;
	return {
		async read() {
			const response = await fetch(`${file}?ref=${branch}`, { headers, cache: 'no-store' });
			// Never take a missing file to mean that nothing was uploaded. It is made once, by hand.
			const { content, sha: now } = (await (await must(response, 'Reading the upload records')).json()) as { content: string; sha: string };
			sha = now;
			return JSON.parse(Buffer.from(content, 'base64').toString('utf8'));
		},
		async write(log, why) {
			const body = JSON.stringify({ message: why, branch, sha, content: Buffer.from(JSON.stringify(log, null, '\t') + '\n').toString('base64') });
			// GitHub refuses this if someone else changed the file since we read it.
			const response = await must(await fetch(file, { method: 'PUT', headers, body }), 'Writing the upload records');
			sha = ((await response.json()) as { content: { sha: string } }).content.sha;
		}
	};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const [folder, flag] = process.argv.slice(2);
	const need = (name: string) => process.env[name] || (() => { throw new Error(`${name} is not set.`); })();
	if (flag !== '--upload') {
		const videos = due(Date.now(), readPuzzles(), JSON.parse(readFileSync(need('RECORDS'), 'utf8')));
		for (const video of videos) console.log(`${video.date} ${video.id}${existsSync(join(folder, `${video.id}.mp4`)) ? '' : ' (NOT RENDERED)'}\n${JSON.stringify(details(video), null, 2)}\n`);
		console.log(`Dry run. ${videos.length} videos would be uploaded, and put in the playlist.`);
	} else {
		const keys = { id: need('YOUTUBE_CLIENT_ID'), secret: need('YOUTUBE_CLIENT_SECRET'), refresh: need('YOUTUBE_REFRESH_TOKEN') };
		const troubles = await uploadDue(readPuzzles(), folder, githubRecords(need('GITHUB_REPOSITORY'), need('GITHUB_TOKEN')), youtubeAt(keys, need('YOUTUBE_PLAYLIST')), console.log);
		for (const trouble of troubles) console.error(`PROBLEM: ${trouble}`);
		if (troubles.length) process.exit(1);
	}
}
