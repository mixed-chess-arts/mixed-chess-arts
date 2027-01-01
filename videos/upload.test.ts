import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { plan, problems, touched, type Ideas, type Puzzle, type Video } from './month.ts';
import { begin, codeFrom, findPlaylist, scope } from './login.ts';
import { choose, details, githubRecords, remaining, uploadAll, youtubeAt, type Log, type Records } from './upload.ts';

const json = (path: string) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const puzzles: Puzzle[] = json('../puzzles/puzzles.json');
const now = Date.parse('2027-01-20T09:00:00Z');
const videos: Video[] = ['a', 'b', 'c'].map((id, n) => ({
	id,
	date: `2027-02-0${n + 1}`,
	variant: 'atomic',
	publishAt: `2027-02-0${n + 1}T14:00:00Z`,
	title: `Video ${id}`,
	description: 'Words'
}));

let folder: string;
beforeEach(() => {
	folder = mkdtempSync(join(tmpdir(), 'videos-'));
	for (const { id } of videos) writeFileSync(join(folder, `${id}.mp4`), `film ${id}`);
});
afterEach(() => rmSync(folder, { recursive: true }));

/** Records kept in memory. `saved` is what would survive a crash. */
function memory(saved: Log = {}): Records & { saved: Log } {
	return {
		saved,
		async read() {
			return structuredClone(this.saved);
		},
		async write(log) {
			this.saved = structuredClone(log);
		}
	};
}
const quiet = () => {};
const addToPlaylist = async () => 'list';

describe('uploading a month', () => {
	it('uploads each video once, and a second run uploads nothing', async () => {
		const sent: string[] = [];
		const youtube = { addToPlaylist, upload: async ({ id }: Video) => (sent.push(id), `yt-${id}`) };
		const records = memory();
		await uploadAll(videos, folder, records, youtube, quiet, () => now);
		await uploadAll(videos, folder, records, youtube, quiet, () => now);
		expect(sent).toEqual(['a', 'b', 'c']);
		expect(records.saved.b).toMatchObject({ state: 'uploaded', videoId: 'yt-b' });
	});

	it('stops at a failure, and will not guess whether that video arrived', async () => {
		const sent: string[] = [];
		const youtube = {
			addToPlaylist,
			upload: async ({ id }: Video) => {
				if (id === 'b') throw new Error('lost');
				return (sent.push(id), `yt-${id}`);
			}
		};
		const records = memory();
		await expect(uploadAll(videos, folder, records, youtube, quiet, () => now)).rejects.toThrow('lost');
		expect(records.saved.b.state).toBe('started');
		await expect(uploadAll(videos, folder, records, youtube, quiet, () => now)).rejects.toThrow('Look in YouTube Studio');
		expect(sent).toEqual(['a']);
	});

	it('sends nothing if the records cannot be written or a file is missing', async () => {
		let sent = 0;
		const youtube = { addToPlaylist, upload: async () => `yt-${++sent}` };
		const broken: Records = { read: async () => ({}), write: async () => Promise.reject(new Error('no records')) };
		await expect(uploadAll(videos, folder, broken, youtube, quiet, () => now)).rejects.toThrow('no records');
		rmSync(join(folder, 'c.mp4'));
		await expect(uploadAll(videos, folder, memory(), youtube, quiet, () => now)).rejects.toThrow('c.mp4');
		expect(sent).toBe(0);
	});

	it('refuses a publish time that has passed, because YouTube would publish at once', () => {
		expect(() => remaining(videos, {}, Date.parse('2027-02-01T13:30:00Z'))).toThrow('Too late to schedule 2027-02-01');
	});

	it('can send just one video, and then the rest without it', async () => {
		const sent: string[] = [];
		const youtube = { addToPlaylist, upload: async ({ id }: Video) => (sent.push(id), `yt-${id}`) };
		const records = memory();
		await uploadAll(choose(videos, 'b'), folder, records, youtube, quiet, () => now);
		await uploadAll(choose(videos, 'b'), folder, records, youtube, quiet, () => now);
		expect(sent).toEqual(['b']);
		await uploadAll(choose(videos), folder, records, youtube, quiet, () => now);
		expect(sent).toEqual(['b', 'a', 'c']);
		expect(() => choose(videos, 'x')).toThrow('not in this month');
	});

	it('puts each video in the playlist, and after a failure adds it without uploading again', async () => {
		const sent: string[] = [];
		const added: string[] = [];
		let broken = true;
		const youtube = {
			upload: async ({ id }: Video) => (sent.push(id), `yt-${id}`),
			addToPlaylist: async (videoId: string) => {
				if (broken && videoId === 'yt-b') throw new Error('no playlist');
				return (added.push(videoId), 'list');
			}
		};
		// One from before there was a playlist.
		const records = memory({ a: { state: 'uploaded', videoId: 'yt-a', title: 'Video a', publishAt: '', at: '' } });
		await expect(uploadAll(videos, folder, records, youtube, quiet, () => now)).rejects.toThrow('no playlist');
		expect(sent).toEqual(['b', 'c']);
		broken = false;
		await uploadAll(videos, folder, records, youtube, quiet, () => now);
		await uploadAll(videos, folder, records, youtube, quiet, () => now);
		expect(sent).toEqual(['b', 'c']);
		expect(added).toEqual(['yt-a', 'yt-b', 'yt-c']);
		expect(records.saved.c).toMatchObject({ state: 'uploaded', videoId: 'yt-c', playlist: 'list' });
	});

	it('always says private, and not made for kids', () => {
		expect(details(videos[0]).status).toEqual({ privacyStatus: 'private', publishAt: '2027-02-01T14:00:00Z', selfDeclaredMadeForKids: false });
	});
});

describe('talking to YouTube and GitHub', () => {
	let server: Server;
	let at: string;
	/** What the pretend server does with each request. */
	let answer: (request: { method: string; url: string; headers: Record<string, unknown>; body: string }) => { status: number; headers?: Record<string, string>; body?: unknown } | 'hang up';
	beforeEach(async () => {
		server = createServer((request, response) => {
			let body = '';
			request.on('data', (part) => (body += part));
			request.on('end', () => {
				const reply = answer({ method: request.method!, url: request.url!, headers: request.headers, body });
				if (reply === 'hang up') return void request.socket.destroy();
				response.writeHead(reply.status, reply.headers);
				response.end(reply.body === undefined ? '' : JSON.stringify(reply.body));
			});
		});
		await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
		at = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
	});
	afterEach(() => new Promise((resolve) => server.close(resolve)));

	const keys = { id: 'i', secret: 's', refresh: 'r' };
	const film = Buffer.from('0123456789');

	/** Answers the sign-in and the start, and hands each piece sent to `piece`. */
	function pretend(piece: (range: string, body: string) => ReturnType<typeof answer>) {
		const seen = { started: [] as string[], ranges: [] as string[] };
		answer = ({ method, url, headers, body }) => {
			if (url === '/token') return { status: 200, body: { access_token: 'pass' } };
			if (method === 'POST') {
				seen.started.push(body);
				return { status: 200, headers: { location: `${at}/session` } };
			}
			const range = String(headers['content-range']);
			seen.ranges.push(range);
			return piece(range, body);
		};
		return seen;
	}
	const youtube = () => youtubeAt(keys, 'list', `${at}/token`, `${at}/videos`, `${at}/items`, 1);

	it('sends the file and gives back the id', async () => {
		const seen = pretend((_, body) => (body === '0123456789' ? { status: 200, body: { id: 'yt' } } : { status: 400 }));
		expect(await youtube().upload(videos[0], film)).toBe('yt');
		expect(JSON.parse(seen.started[0]).status.privacyStatus).toBe('private');
	});

	it('carries on from where it stopped, without starting a second video', async () => {
		let turn = 0;
		const seen = pretend((range, body) => {
			turn++;
			if (turn === 1) return 'hang up';
			if (turn === 2) return { status: 308, headers: { range: 'bytes=0-3' } };
			return body === '456789' ? { status: 200, body: { id: 'yt' } } : { status: 400 };
		});
		expect(await youtube().upload(videos[0], film)).toBe('yt');
		expect(seen.started).toHaveLength(1);
		expect(seen.ranges).toEqual(['bytes 0-9/10', 'bytes */10', 'bytes 4-9/10']);
	});

	it('finds a video that had arrived although the answer was lost', async () => {
		let turn = 0;
		const seen = pretend(() => (++turn === 1 ? { status: 503 } : { status: 200, body: { id: 'yt' } }));
		expect(await youtube().upload(videos[0], film)).toBe('yt');
		expect(seen.ranges).toEqual(['bytes 0-9/10', 'bytes */10']);
	});

	it('stops when YouTube says no', async () => {
		const seen = pretend(() => ({ status: 403, body: { error: 'quota' } }));
		await expect(youtube().upload(videos[0], film)).rejects.toThrow('403');
		expect(seen.ranges).toHaveLength(1);
	});

	it('adds a video to the playlist once, even if YouTube was busy or it is there already', async () => {
		const inside = new Set(['old']);
		let posts = 0;
		let reply: (videoId: string) => number = () => 200;
		answer = ({ method, url, body }) => {
			if (url === '/token') return { status: 200, body: { access_token: 'pass' } };
			const query = new URL(url, at).searchParams;
			if (method === 'GET') return { status: 200, body: { items: query.get('playlistId') === 'list' && inside.has(query.get('videoId')!) ? [{}] : [] } };
			posts++;
			const { playlistId, resourceId } = JSON.parse(body).snippet;
			expect(playlistId).toBe('list');
			return { status: reply(resourceId.videoId), body: {} };
		};
		expect(await youtube().addToPlaylist('old')).toBe('list');
		expect(posts).toBe(0);
		reply = () => (posts === 1 ? 409 : 200);
		await youtube().addToPlaylist('new');
		expect(posts).toBe(2);
		// It arrived, although YouTube said it did not.
		posts = 0;
		reply = (videoId) => (inside.add(videoId), 503);
		await youtube().addToPlaylist('lost');
		expect(posts).toBe(1);
		reply = () => 403;
		await expect(youtube().addToPlaylist('other')).rejects.toThrow('403');
	});

	it('finds the one playlist with our name, on any page', async () => {
		const list = (title: string, id: string) => ({ id, snippet: { title, channelTitle: 'Us' } });
		let second = [list('chess puzzles', 'yes')];
		answer = ({ url }) => {
			const more = new URL(url, at).searchParams.get('pageToken');
			return { status: 200, body: more ? { items: second } : { items: [list('Rules', 'no')], nextPageToken: 'more' } };
		};
		expect(await findPlaylist('pass', `${at}/lists`)).toEqual({ id: 'yes', channel: 'Us' });
		second = [];
		await expect(findPlaylist('pass', `${at}/lists`)).rejects.toThrow('has 0 playlists');
		second = [list('Chess Puzzles', 'one'), list('Chess Puzzles', 'two')];
		await expect(findPlaylist('pass', `${at}/lists`)).rejects.toThrow('has 2 playlists');
	});

	it('keeps the records on their own branch, and never takes a missing file for an empty one', async () => {
		const writes: { branch: string; sha: string; content: string }[] = [];
		answer = ({ method, body }) => {
			if (method === 'GET') return { status: 200, body: { sha: 'one', content: Buffer.from('{}').toString('base64') } };
			writes.push(JSON.parse(body));
			return { status: 200, body: { content: { sha: 'two' } } };
		};
		const records = githubRecords('o/r', 't', at);
		expect(await records.read()).toEqual({});
		await records.write({ a: { state: 'started', title: 'é', publishAt: '', at: '' } }, 'Start a');
		await records.write({}, 'Again');
		expect(writes.map(({ branch, sha }) => [branch, sha])).toEqual([['video-records', 'one'], ['video-records', 'two']]);
		expect(JSON.parse(Buffer.from(writes[0].content, 'base64').toString()).a.title).toBe('é');
		answer = () => ({ status: 404 });
		await expect(records.read()).rejects.toThrow('404');
	});
});

describe('signing in', () => {
	it('asks for one permission, and only takes the answer to its own question', () => {
		const { url, state } = begin('me', 'http://127.0.0.1:1');
		const asked = new URL(url).searchParams;
		expect(asked.get('scope')).toBe(scope);
		expect(asked.get('state')).toBe(state);
		expect(url).not.toContain('verifier');
		expect(codeFrom(new URLSearchParams({ state, code: 'c' }), state)).toBe('c');
		expect(() => codeFrom(new URLSearchParams({ state: 'other', code: 'c' }), state)).toThrow('not for this');
		expect(() => codeFrom(new URLSearchParams({ state, error: 'access_denied' }), state)).toThrow('access_denied');
	});
});

describe('planning a month', () => {
	const ideas: Ideas = { english: json('ideas.json'), native: json('ideas-native.json') };
	const february = plan('2027-02', puzzles);

	it('takes Monday, Wednesday and Friday, and the puzzle the website shows', () => {
		expect(february).toHaveLength(12);
		expect(february.every(({ date }) => [1, 3, 5].includes(new Date(date).getUTCDay()))).toBe(true);
		expect(february.every(({ id, date }) => puzzles.find((each) => each.id === id)?.date === date)).toBe(true);
		expect(new Set(february.map(({ variant }) => variant)).size).toBe(7);
		expect(new Set(february.map(({ title }) => title)).size).toBe(12);
	});

	it('has nothing wrong in the months that are planned', () => {
		expect(problems('2027-02', json('months/2027-02.json'), puzzles, ideas)).toEqual([]);
	});

	it('uses the language of the country for xiangqi, shogi and janggi, and English for the rest', () => {
		const letters: Record<string, RegExp> = { xiangqi: /象棋/, shogi: /将棋/, janggi: /장기/ };
		const languages: Record<string, string> = { xiangqi: 'zh-CN', shogi: 'ja', janggi: 'ko' };
		for (const video of february) {
			const { variant, title, description, english } = video;
			if (letters[variant]) expect(title + description).toMatch(letters[variant]);
			else expect(title + description).toMatch(/^[\x20-\x7e\n]+$/);
			expect(Boolean(english)).toBe(variant in letters);
			expect(details(video).snippet.defaultLanguage).toBe(languages[variant] ?? 'en');
		}
		const shogi = february.find(({ variant }) => variant === 'shogi')!;
		expect(problems('2027-02', february, puzzles, { ...ideas, native: { ...ideas.native, [shogi.id]: '' } }).join()).toContain('ideas-native.json');
	});

	it('finds the month whose idea lines changed', () => {
		const id = february[2].id;
		const months = { one: february.slice(0, 2), two: february.slice(2) };
		expect(touched(ideas, ideas, months)).toEqual([]);
		expect(touched(ideas, { ...ideas, native: { ...ideas.native, [id]: 'x' } }, months)).toEqual(['two']);
	});

	it('notices a blank idea, a link, a long title, a wrong time and a repeated variant', () => {
		const spoil = (change: Partial<Video>, n = 1) => problems('2027-02', february.map((each, k) => (k === n ? { ...each, ...change } : each)), puzzles, ideas).join();
		expect(problems('2027-02', february, puzzles, { ...ideas, english: { ...ideas.english, [february[0].id]: ' ' } }).join()).toContain('needs a line');
		expect(spoil({ description: 'See https://example.com' })).toContain('no links');
		expect(spoil({ title: 'x'.repeat(101) })).toContain('1 to 100');
		expect(spoil({ publishAt: '2027-02-03T14:00:00' })).toContain('publish time');
		expect(spoil({ variant: february[0].variant })).toContain('same variant');
		expect(spoil({ id: february[0].id })).toContain('twice');
	});
});
