/**
 * Sends the puzzle videos that are due to TikTok, through Buffer, each with a time to go public.
 *   RECORDS=tiktok.json node tiktok.ts <folder of mp4s>   says what it would do, and sends nothing
 *   node tiktok.ts <folder of mp4s> --post                does it
 *   node tiktok.ts <folder of mp4s> --post --one          only the soonest, to try it out
 *
 * TikTok lets only checked apps post in public, and Buffer's is one. Buffer holds each video until its time.
 * upload.ts has the rules that keep a video from being sent twice. TikTok has records of its own, so
 * trouble here never touches YouTube.
 *
 * It uses nothing but Node, so that no package is ever near the key.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { due, readPuzzles } from './due.ts';
import type { Video } from './month.ts';
import { githubRecords, NotSent, uploadDue, type Platform } from './upload.ts';

export const recordsFile = 'tiktok.json';
/** The most that Buffer takes in one request. */
const largest = 100 * 1024 * 1024;

/** What Buffer calls an error that means it did nothing. */
const refusals = ['UNAUTHENTICATED', 'UNAUTHORIZED', 'FORBIDDEN', 'NOT_FOUND', 'BAD_USER_INPUT', 'GRAPHQL_VALIDATION_FAILED', 'RATE_LIMIT_EXCEEDED'];

/** TikTok has one text, with no title of its own. */
export const caption = ({ title, description }: Video): string => `${title}\n\n${description.replace('#shorts ', '')}`;

const reason = (error: unknown) => (error instanceof Error ? error.message : String(error));

export function bufferAt(key: string, api = 'https://api.buffer.com', uploads = 'https://uploads.buffer.com/uploads'): Platform {
	const headers = { authorization: `Bearer ${key}` };
	let found: Promise<{ organization: string; channel: string }> | undefined;

	/** Throws a `NotSent` if Buffer clearly refused, and any other error if nobody can know. */
	async function ask<T>(query: string, variables: object = {}): Promise<T> {
		const response = await fetch(api, { method: 'POST', headers: { ...headers, 'content-type': 'application/json' }, body: JSON.stringify({ query, variables }) });
		const text = await response.text();
		// Most of Buffer's errors come with status 200.
		const { data, errors } = (response.ok ? JSON.parse(text) : {}) as { data?: T; errors?: { message: string; extensions?: { code?: string } }[] };
		if (!data || errors?.length) {
			const what = `Buffer said ${response.status}: ${errors?.map(({ message }) => message).join(' ') || text.slice(0, 300)}`;
			const refused = (response.status >= 400 && response.status < 500) || (errors?.length && errors.every(({ extensions }) => refusals.includes(extensions?.code ?? '')));
			throw refused ? new NotSent(what) : new Error(what);
		}
		return data;
	}

	/** The one TikTok account connected to Buffer. */
	async function findChannel() {
		const { account } = await ask<{ account: { organizations: { id: string }[] } }>('query { account { organizations { id } } }');
		const all = [];
		for (const { id } of account.organizations) {
			const { channels } = await ask<{ channels: { id: string; service: string; isDisconnected: boolean; isLocked: boolean; isQueuePaused: boolean }[] }>(
				'query Channels($id: OrganizationId!) { channels(input: { organizationId: $id }) { id service isDisconnected isLocked isQueuePaused } }',
				{ id }
			);
			all.push(...channels.filter(({ service }) => service === 'tiktok').map((channel) => ({ ...channel, organization: id })));
		}
		if (all.length !== 1) throw new Error(`Buffer has ${all.length} TikTok accounts, and there should be one.`);
		const [{ id, organization, isDisconnected, isLocked, isQueuePaused }] = all;
		if (isDisconnected || isLocked || isQueuePaused) throw new Error('TikTok is disconnected, locked or paused in Buffer. Open Buffer to put it right.');
		return { organization, channel: id };
	}

	/** Gives Buffer the file. That posts nothing, so it is safe to do again. */
	async function store(id: string, file: Buffer, organization: string): Promise<string> {
		if (file.length > largest) throw new Error(`${id} is over 100 MB, which is more than Buffer takes at once.`);
		const encode = (text: string) => Buffer.from(text).toString('base64');
		const response = await fetch(uploads, {
			method: 'POST',
			headers: {
				...headers,
				'tus-resumable': '1.0.0',
				'content-type': 'application/offset+octet-stream',
				'upload-length': String(file.length),
				'upload-metadata': `filename ${encode(`${id}.mp4`)},organizationId ${encode(organization)}`
			},
			body: new Uint8Array(file)
		});
		const text = await response.text();
		const hint = response.status === 403 ? ' The key may lack the assets:write permission.' : '';
		if (!response.ok) throw new Error(`Buffer would not take ${id}: ${response.status} ${text.slice(0, 300)}${hint}`);
		const asset = JSON.parse(text) as { id?: string; status?: string };
		if (!asset.id || asset.status !== 'ready') throw new Error(`Buffer could not read ${id}: ${text.slice(0, 300)}`);
		return asset.id;
	}

	return {
		look: 'Buffer and TikTok',
		file: recordsFile,
		async upload(video, file) {
			let channel: string, asset: string;
			try {
				const where = await (found ??= findChannel());
				channel = where.channel;
				asset = await store(video.id, file, where.organization);
			} catch (error) {
				found = undefined;
				throw new NotSent(reason(error));
			}
			// From here on, an answer that gets lost may mean there is a post. So only a clear no is a NotSent.
			const { createPost } = await ask<{ createPost: { post?: { id: string }; message?: string } }>(
				`mutation Post($input: CreatePostInput!) {
					createPost(input: $input) { ... on PostActionSuccess { post { id } } ... on MutationError { message } }
				}`,
				{
					input: {
						text: caption(video),
						channelId: channel,
						schedulingType: 'automatic', // the other kind only reminds someone to post it
						mode: 'customScheduled',
						dueAt: video.publishAt,
						assets: [{ video: { id: asset } }]
					}
				}
			);
			if (createPost.post) return createPost.post.id;
			throw new NotSent(`Buffer said no to ${video.id}: ${createPost.message}`);
		}
	};
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const [folder, ...flags] = process.argv.slice(2);
	const need = (name: string) => process.env[name] || (() => { throw new Error(`${name} is not set.`); })();
	if (!flags.includes('--post')) {
		const videos = due(Date.now(), readPuzzles(), JSON.parse(readFileSync(need('RECORDS'), 'utf8')));
		for (const video of videos) console.log(`${video.id}, public at ${video.publishAt}\n${caption(video)}\n\n---\n`);
		console.log(`Dry run. ${videos.length} videos would go to TikTok.`);
	} else {
		const records = githubRecords(need('GITHUB_REPOSITORY'), need('GITHUB_TOKEN'), undefined, recordsFile);
		const troubles = await uploadDue(readPuzzles(), folder, records, bufferAt(need('BUFFER_API_KEY')), console.log, Date.now, flags.includes('--one') ? 1 : Infinity);
		for (const trouble of troubles) console.error(`PROBLEM: ${trouble}`);
		if (troubles.length) process.exit(1);
	}
}
