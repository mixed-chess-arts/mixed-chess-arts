import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { readPuzzles, videoFor } from './due.ts';
import type { Puzzle } from './month.ts';
import { bufferAt, caption } from './tiktok.ts';
import { NotSent, uploadDue, type Log, type Records } from './upload.ts';

const days: Puzzle[] = [['a', 1], ['b', 3], ['c', 5]].map(([id, day]) => ({ id: String(id), variant: 'atomic', date: `2027-02-0${day}`, position: '8 w', solution: ['e2e4'], source: '' }));
const now = () => Date.parse('2027-01-30T09:00:00Z');
const film = Buffer.from('0123456789');
const good = { id: 'ch', service: 'tiktok', isDisconnected: false, isLocked: false, isQueuePaused: false };

let server: Server;
let at: string;
/** What the pretend Buffer has and says. Each test changes what it needs. */
let buffer: { channels: object[]; upload: { status: number; body: unknown }; post: () => { status: number; body: unknown } | 'hang up' };
let posts: Record<string, unknown>[];
let uploads: { headers: Record<string, unknown>; body: string }[];

beforeEach(async () => {
	posts = [];
	uploads = [];
	buffer = {
		channels: [{ ...good, id: 'other', service: 'youtube' }, good],
		upload: { status: 201, body: { id: 'asset', status: 'ready' } },
		post: () => ({ status: 200, body: { data: { createPost: { post: { id: 'post' } } } } })
	};
	server = createServer((request, response) => {
		let body = '';
		request.on('data', (part) => (body += part));
		request.on('end', () => {
			const send = ({ status, body }: { status: number; body: unknown }) => (response.writeHead(status), response.end(JSON.stringify(body)));
			if (request.headers.authorization !== 'Bearer key') return send({ status: 401, body: {} });
			if (request.url === '/uploads') return uploads.push({ headers: request.headers, body }), send(buffer.upload);
			const { query, variables } = JSON.parse(body);
			if (query.includes('organizations')) return send({ status: 200, body: { data: { account: { organizations: [{ id: 'org' }] } } } });
			if (query.includes('channels')) return send({ status: 200, body: { data: { channels: buffer.channels } } });
			posts.push(variables.input);
			const reply = buffer.post();
			if (reply === 'hang up') return void request.socket.destroy();
			send(reply);
		});
	});
	await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
	at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterEach(() => new Promise((resolve) => server.close(resolve)));

const tiktok = (key = 'key') => bufferAt(key, at, `${at}/uploads`);
const failure = (promise: Promise<unknown>) => promise.then(() => undefined, (error: unknown) => error);

describe('sending a video to TikTok through Buffer', () => {
	it('stores the file, then schedules one post on the TikTok account', async () => {
		const video = videoFor(days[0]);
		expect(await tiktok().upload(video, film)).toBe('post');
		expect(uploads).toHaveLength(1);
		expect(uploads[0].body).toBe('0123456789');
		expect(uploads[0].headers['upload-metadata']).toBe(`filename ${btoa('a.mp4')},organizationId ${btoa('org')}`);
		expect(posts).toEqual([
			{ text: caption(video), channelId: 'ch', schedulingType: 'automatic', mode: 'customScheduled', dueAt: '2027-02-01T14:00:00Z', assets: [{ video: { id: 'asset' } }] }
		]);
	});

	it.each([
		['the key is wrong', () => {}, 'wrong', '401'],
		['there is no TikTok account', () => (buffer.channels = []), 'key', '0 TikTok accounts'],
		['there are two', () => (buffer.channels = [good, good]), 'key', '2 TikTok accounts'],
		['the account is disconnected', () => (buffer.channels = [{ ...good, isDisconnected: true }]), 'key', 'disconnected'],
		['the key may not upload', () => (buffer.upload = { status: 403, body: {} }), 'key', 'assets:write'],
		['Buffer cannot read the file', () => (buffer.upload = { status: 200, body: { id: 'asset', status: 'error' } }), 'key', 'could not read']
	])('posts nothing, and can try again, when %s', async (_name, spoil, key, message) => {
		spoil();
		const error = await failure(tiktok(key).upload(videoFor(days[0]), film));
		expect(error).toBeInstanceOf(NotSent);
		expect(String(error)).toContain(message);
		expect(posts).toEqual([]);
	});

	it('knows a clear no from an answer that got lost', async () => {
		const ask = () => failure(tiktok().upload(videoFor(days[0]), film));
		buffer.post = () => ({ status: 200, body: { data: { createPost: { message: 'Too many posts' } } } });
		expect(await ask()).toEqual(new NotSent('Buffer said no to a: Too many posts'));
		buffer.post = () => ({ status: 429, body: {} });
		expect(await ask()).toBeInstanceOf(NotSent);
		buffer.post = () => ({ status: 200, body: { errors: [{ message: 'no', extensions: { code: 'FORBIDDEN' } }] } });
		expect(await ask()).toBeInstanceOf(NotSent);
		for (const lost of ['hang up', { status: 502, body: {} }, { status: 200, body: { errors: [{ message: 'oops' }] } }] as const) {
			buffer.post = () => lost;
			const error = await ask();
			expect(error).toBeInstanceOf(Error);
			expect(error).not.toBeInstanceOf(NotSent);
		}
	});
});

describe('with its own records', () => {
	let folder: string;
	beforeEach(() => {
		folder = mkdtempSync(join(tmpdir(), 'tiktok-'));
		for (const { id } of days) writeFileSync(join(folder, `${id}.mp4`), `film ${id}`);
	});
	afterEach(() => rmSync(folder, { recursive: true }));

	const memory = (saved: Log = {}): Records & { saved: Log } => ({
		saved,
		async read() {
			return structuredClone(this.saved);
		},
		async write(log) {
			this.saved = structuredClone(log);
		}
	});

	it('sends one to try it out, then the rest, and nothing twice', async () => {
		const records = memory();
		const run = (most?: number) => uploadDue(days, folder, records, tiktok(), () => {}, now, most);
		expect(await run(1)).toEqual([]);
		expect(Object.keys(records.saved)).toEqual(['a']);
		expect(await run()).toEqual([]);
		expect(await run()).toEqual([]);
		expect(posts.map(({ dueAt }) => dueAt)).toEqual(['2027-02-01T14:00:00Z', '2027-02-03T14:00:00Z', '2027-02-05T14:00:00Z']);
		expect(records.saved.b).toMatchObject({ state: 'uploaded', videoId: 'post' });
	});

	it('asks a person to look if an answer got lost, and does not send that one again', async () => {
		const records = memory();
		buffer.post = () => 'hang up';
		await uploadDue(days, folder, records, tiktok(), () => {}, now, 1);
		expect(records.saved.a.state).toBe('started');
		const [trouble] = await uploadDue(days, folder, records, tiktok(), () => {}, now, 0);
		expect(trouble).toContain('Look in Buffer and TikTok. In tiktok.json');
		expect(posts).toHaveLength(1);
	});
});

it('has a caption for every puzzle that suits TikTok', () => {
	for (const puzzle of readPuzzles()) {
		const text = caption(videoFor(puzzle));
		expect(text.length).toBeLessThanOrEqual(2200);
		expect(text).not.toMatch(/#shorts|youtube|https?:|undefined/i);
		expect(text).toMatch(/#mixedchessarts$/);
	}
});
