import { afterEach, describe, expect, it, vi } from 'vitest';
import { variantIds, type VariantId } from '#lib/rules/types.ts';
import { emptyBadge, fillOf, readBadge, sides, tried, withElsewhere, withFinished, writeBadge, type Badge } from './badge.ts';
import { countNames, countsFor, isCountName, longestCount } from './counts.ts';
import { askLichess, readAnswer, readUsername } from './lichess.ts';
import { nextVariant } from './neighbours.ts';
import { asksForPrivacy, sendCount } from './send.ts';

const badge = (here: VariantId[], elsewhere: VariantId[] = []): Badge => ({ here, elsewhere });

describe('the badge', () => {
	it('has one side for each variant', () => expect([...sides].sort()).toEqual([...variantIds].sort()));

	it('fills a side in for a game here, and only draws its outline for games elsewhere', () => {
		const mine = withFinished(withElsewhere(emptyBadge, ['chess', 'atomic']), 'atomic');
		expect(variantIds.map((id) => fillOf(mine, id))).toEqual(['outline', 'empty', 'solid', 'empty', 'empty', 'empty', 'empty']);
		expect(tried(mine)).toBe(2);
		expect(withFinished(mine, 'atomic')).toBe(mine);
	});

	it('comes back as it was saved, and is empty if that makes no sense', () => {
		const mine = badge(['shogi', 'chess'], ['atomic']);
		expect(readBadge(writeBadge(mine))).toEqual(mine);
		expect(readBadge('{"version":1,"here":["shogi","shogi","go",3],"elsewhere":"x"}')).toEqual(badge(['shogi']));
		for (const text of [null, '', 'null', '7', '{', '{"version":2,"here":["chess"]}']) expect(readBadge(text)).toEqual(emptyBadge);
	});
});

describe('what to play next', () => {
	it('is the nearest neighbour of the last one', () => {
		expect(nextVariant(badge(['xiangqi']), 'atomic')).toBe('janggi');
		expect(nextVariant(badge(['janggi']), 'atomic')).toBe('xiangqi');
		expect(nextVariant(badge(['chess']), 'atomic')).toBe('antichess');
		expect(nextVariant(badge(['chess', 'antichess']), 'atomic')).toBe('atomic');
	});

	it('is the language’s own game for someone new, and near the most played for someone from elsewhere', () => {
		expect(nextVariant(emptyBadge, 'shogi')).toBe('shogi');
		expect(nextVariant(badge([], ['chess', 'atomic']), 'shogi')).toBe('antichess');
		expect(nextVariant(badge([], ['chess', 'atomic', 'antichess']), 'shogi')).toBe('chaturanga');
	});

	it('leads through all seven from any start, and then stops', () => {
		for (const first of variantIds) {
			let mine = emptyBadge;
			for (let next = nextVariant(mine, first); next; next = nextVariant(mine, first)) mine = withFinished(mine, next);
			expect([...mine.here].sort()).toEqual([...variantIds].sort());
		}
		expect(nextVariant(badge(variantIds.slice(1), [...variantIds]), 'chess')).toBe('chess');
	});
});

describe('the counts', () => {
	const game = { variant: 'atomic', from: 'computer', you: 'white' } as const;

	it('says a variant was finished, and when someone reaches two, three and seven', () => {
		expect(countsFor(game, 0, 1)).toEqual(['finished:atomic']);
		expect(countsFor(game, 1, 2)).toEqual(['finished:atomic', 'reached:2']);
		expect(countsFor(game, 2, 2)).toEqual(['finished:atomic']);
		expect(countsFor(game, 2, 3)).toEqual(['finished:atomic', 'reached:3']);
		expect(countsFor(game, 3, 4)).toEqual(['finished:atomic']);
		expect(countsFor(game, 6, 7)).toEqual(['finished:atomic', 'reached:7']);
	});

	it('counts a game between two browsers once, but each of them can reach two', () => {
		expect(countsFor({ ...game, from: 'challenge' }, 1, 2)).toEqual(['finished:atomic', 'reached:2']);
		expect(countsFor({ ...game, from: 'challenge', you: 'black' }, 1, 2)).toEqual(['reached:2']);
		expect(countsFor({ ...game, from: 'friend', you: null }, 0, 1)).toEqual(['finished:atomic']);
	});

	it('knows its own names and no others', () => {
		expect(new Set(countNames).size).toBe(17);
		expect(countNames.every((name) => isCountName(name) && name.length < longestCount)).toBe(true);
		for (const text of ['', 'reached:4', 'started:go', 'started:atomic ', 'finished']) expect(isCountName(text)).toBe(false);
	});
});

describe('sending', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('sends the name alone, with nothing that says who it is', () => {
		const fetch = vi.fn(() => Promise.resolve(new Response()));
		vi.stubGlobal('fetch', fetch);
		vi.stubGlobal('navigator', {});
		sendCount('reached:2');
		expect(fetch.mock.calls).toEqual([[expect.stringMatching(/\/counts$/), { method: 'POST', body: 'reached:2', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }]]);
	});

	it('sends nothing to someone who asked not to be tracked', () => {
		const fetch = vi.fn(() => Promise.resolve(new Response()));
		vi.stubGlobal('fetch', fetch);
		for (const browser of [{ doNotTrack: '1' }, { globalPrivacyControl: true }]) {
			vi.stubGlobal('navigator', browser);
			sendCount('started:chess');
		}
		expect(fetch).not.toHaveBeenCalled();
		expect([{}, { doNotTrack: '0' }, { doNotTrack: null }, { globalPrivacyControl: false }].map(asksForPrivacy)).toEqual([false, false, false, false]);
	});
});

describe('Lichess', () => {
	afterEach(() => vi.unstubAllGlobals());
	const perf = (games: number, rating = 1500, prov = false) => ({ games, rating, rd: 50, prog: 0, ...(prov && { prov }) });

	it('reads a name, or the link to someone’s page', () => {
		for (const text of ['Some_Name-1', ' @Some_Name-1 ', 'https://lichess.org/@/Some_Name-1', 'lichess.org/@/Some_Name-1/all?x=1']) expect(readUsername(text)).toBe('Some_Name-1');
		for (const text of ['', 'a', 'two words', 'né', 'x'.repeat(31), '../api', 'https://example.com/@/name']) expect(readUsername(text)).toBeNull();
	});

	it('adds up the speeds, and leaves out Chess960, puzzles and other variants', () => {
		const perfs = { ultraBullet: perf(1), bullet: perf(20), blitz: perf(300, 1650), rapid: perf(4, 2400), classical: perf(5), correspondence: perf(6), chess960: perf(1000), crazyhouse: perf(1000), puzzle: perf(1000), atomic: perf(40, 1950, true), storm: { runs: 9, score: 9 } };
		expect(readAnswer({ username: 'X', perfs })).toEqual({ kind: 'found', name: 'X', played: [{ variant: 'chess', games: 336, level: 3 }, { variant: 'atomic', games: 40 }] });
	});

	it('says so for a closed account, and for someone with no games', () => {
		expect(readAnswer({ username: 'X', disabled: true })).toEqual({ kind: 'closed' });
		expect(readAnswer({ username: 'X', perfs: { blitz: perf(0, 1500, true) } })).toEqual({ kind: 'found', name: 'X', played: [] });
		expect(readAnswer({ username: 'X' })).toEqual({ kind: 'found', name: 'X', played: [] });
		expect(readAnswer({})).toEqual({ kind: 'failed' });
	});

	it('suggests a level from a rating', () => {
		const level = (rating: number) => {
			const answer = readAnswer({ username: 'X', perfs: { blitz: perf(50, rating) } });
			return answer.kind === 'found' && answer.played[0].level;
		};
		expect([600, 900, 1499, 1500, 1899, 1900, 2800].map(level)).toEqual([0, 1, 2, 3, 3, 4, 4]);
	});

	it('handles a wrong name and no connection, and waits when it is told to', async () => {
		const fetch = vi.fn(async (): Promise<Response> => new Response('{}', { status: 404 }));
		vi.stubGlobal('fetch', fetch);
		expect(await askLichess('nobody', 1000)).toEqual({ kind: 'missing' });
		expect(fetch).toHaveBeenLastCalledWith('https://lichess.org/api/user/nobody?profile=false', expect.objectContaining({ credentials: 'omit', referrerPolicy: 'no-referrer' }));
		fetch.mockRejectedValueOnce(new TypeError());
		expect(await askLichess('nobody', 1000)).toEqual({ kind: 'failed' });
		fetch.mockResolvedValueOnce(new Response('', { status: 429 }));
		expect(await askLichess('nobody', 1000)).toEqual({ kind: 'wait', until: 61_000 });
		expect(await askLichess('nobody', 60_999)).toEqual({ kind: 'wait', until: 61_000 });
		expect(fetch).toHaveBeenCalledTimes(3);
		await askLichess('nobody', 61_000);
		expect(fetch).toHaveBeenCalledTimes(4);
	});
});
