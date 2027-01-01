/**
 * Uploads a month of videos to YouTube as private, each with a time to go public.
 *   node upload.ts 2027-02 <folder of mp4s>            says what it would do, and uploads nothing
 *   node upload.ts 2027-02 <folder of mp4s> --upload   does it
 * With a puzzle's id in ONLY, it does just that one.
 *
 * It writes down that an upload is starting before it sends anything, and YouTube's id straight after. So
 * a second run skips what is done. If a run died in between, nobody can know if the video arrived, so the
 * next run stops and asks for a person to look.
 *
 * After the uploads, each video goes in the playlist. It looks there first, so none is added twice, and if
 * that fails, the next run adds the video without uploading it again.
 *
 * It uses nothing but Node, so that no package is ever near the YouTube keys.
 */
import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readMonth, type Video } from './month.ts';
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
export interface YouTube {
	/** Sends one video, and gives back its id. */
	upload(video: Video, file: Buffer): Promise<string>;
	/** Puts a video in the playlist, unless it is there already. Gives back the playlist's id. */
	addToPlaylist(videoId: string): Promise<string>;
}

const hour = 3_600_000;

/** One video of the month, or all of them if no id is given. */
export function choose(videos: Video[], id = ''): Video[] {
	const chosen = id ? videos.filter((each) => each.id === id) : videos;
	if (!chosen.length) throw new Error(`${id} is not in this month.`);
	return chosen;
}

/** What is left to upload. Throws, before anything is sent, if it is not safe to start. */
export function remaining(videos: Video[], log: Log, now: number): Video[] {
	const unsure = videos.filter(({ id }) => log[id]?.state === 'started');
	if (unsure.length) {
		throw new Error(
			`An earlier run stopped while uploading ${unsure.map(({ id }) => id).join(', ')}. Look in YouTube Studio. ` +
				'In uploads.json on the video-records branch, add its videoId and set the state to "uploaded" if it is there, or delete its entry if it is not.'
		);
	}
	const left = videos.filter(({ id }) => !log[id]);
	const late = left.filter(({ publishAt }) => Date.parse(publishAt) < now + hour);
	if (late.length) throw new Error(`Too late to schedule ${late.map(({ date }) => date).join(', ')}. Take those days out of the month's file.`);
	return left;
}

export async function uploadAll(videos: Video[], folder: string, records: Records, youtube: YouTube, say: (text: string) => void, now = Date.now): Promise<void> {
	const log = await records.read();
	const left = remaining(videos, log, now());
	say(`${videos.length - left.length} already uploaded, ${left.length} to go.`);
	// Read every file first, so that a missing one stops the run before the first upload.
	const files = new Map(left.map(({ id }) => [id, readFileSync(join(folder, `${id}.mp4`))]));
	for (const video of left) {
		const { id, title, publishAt } = video;
		log[id] = { state: 'started', title, publishAt, at: new Date(now()).toISOString() };
		await records.write(log, `Start ${id}`);
		const videoId = await youtube.upload(video, files.get(id)!);
		log[id] = { state: 'uploaded', videoId, title, publishAt, at: new Date(now()).toISOString() };
		await records.write(log, `Uploaded ${id}`);
		say(`${video.date} ${id} is uploaded as ${videoId}, and goes public at ${publishAt}.`);
	}
	// Last, so that trouble with the playlist never holds up an upload.
	for (const { id } of videos) {
		const entry = log[id];
		if (entry.playlist) continue;
		entry.playlist = await youtube.addToPlaylist(entry.videoId!);
		await records.write(log, `Playlist ${id}`);
		say(`${id} is in the playlist.`);
	}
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
			const access_token = await signIn();
			const begun = await must(
				await fetch(`${api}?uploadType=resumable&part=snippet,status`, {
					method: 'POST',
					headers: { authorization: `Bearer ${access_token}`, 'content-type': 'application/json', 'x-upload-content-type': 'video/mp4', 'x-upload-content-length': String(file.length) },
					body: JSON.stringify(details(video))
				}),
				`Starting ${video.id}`
			);
			const session = begun.headers.get('location');
			if (!session) throw new Error(`YouTube gave nowhere to send ${video.id}.`);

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

/** Keeps uploads.json on a branch of its own, so that writing to it does not rebuild the website. */
export function githubRecords(repo: string, token: string, api = 'https://api.github.com'): Records {
	const branch = 'video-records';
	const file = `${api}/repos/${repo}/contents/uploads.json`;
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
	const [month, folder, flag] = process.argv.slice(2);
	const videos = choose(readMonth(month), process.env.ONLY);
	if (flag !== '--upload') {
		console.log('Dry run. Nothing is uploaded.\n');
		for (const video of videos) {
			const { size } = statSync(join(folder, `${video.id}.mp4`));
			console.log(`${video.date} ${video.id}.mp4, ${(size / 1e6).toFixed(1)} MB\n${JSON.stringify(details(video), null, 2)}\n`);
		}
		console.log(`${videos.length} videos would be uploaded, and put in the playlist.`);
	} else {
		const need = (name: string) => process.env[name] || (() => { throw new Error(`${name} is not set.`); })();
		const keys = { id: need('YOUTUBE_CLIENT_ID'), secret: need('YOUTUBE_CLIENT_SECRET'), refresh: need('YOUTUBE_REFRESH_TOKEN') };
		await uploadAll(videos, folder, githubRecords(need('GITHUB_REPOSITORY'), need('GITHUB_TOKEN')), youtubeAt(keys, need('YOUTUBE_PLAYLIST')), console.log);
	}
}
