import { describe, expect, it } from 'vitest';
import { mostRounds, pairUp, settle, type Entrant, type Met, type Round } from './pairing.ts';

/** Random numbers that are the same on every run, so that a failure can be repeated. */
function dice(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

const names = (count: number) => Array.from({ length: count }, (_, n) => `p${n}`);
const newEntrants = (count: number): Entrant[] => names(count).map((id) => ({ id, score: 0, met: [], byes: 0 }));

/** What matters most first: second byes, then people meeting again, then how far apart the scores are. */
function judge(entrants: readonly Entrant[], { pairs, bye }: Round): [number, number, number] {
	const of = (id: string) => entrants.find((each) => each.id === id)!;
	const lowest = Math.min(...entrants.map(({ score }) => score), 0) - 1;
	let apart = bye === null ? 0 : (of(bye).score - lowest) ** 2;
	let repeats = 0;
	for (const [a, b] of pairs) {
		apart += (of(a).score - of(b).score) ** 2;
		repeats += of(a).met.filter((id) => id === b).length;
	}
	return [bye === null ? 0 : of(bye).byes, repeats, apart];
}

/** Every possible round. */
function* everyRound(ids: string[], bye: string | null = null): Generator<Round> {
	if (ids.length % 2) {
		for (const out of ids) yield* everyRound(ids.filter((id) => id !== out), out);
		return;
	}
	if (!ids.length) return yield { pairs: [], bye };
	const [first, ...others] = ids;
	for (const other of others) for (const rest of everyRound(others.filter((id) => id !== other), bye)) yield { pairs: [[first, other], ...rest.pairs], bye };
}

const compare = (a: number[], b: number[]) => a.map((value, n) => value - b[n]).find((difference) => difference) ?? 0;

/** Plays a whole title with random results. `each` sees every round before it is played. */
function play(count: number, rounds: number, random: () => number, each: (entrants: Entrant[], round: Round) => void, leaving = 0) {
	let entrants = newEntrants(count);
	for (let n = 0; n < rounds; n++) {
		const here = entrants.filter(() => random() >= leaving);
		if (here.length < 2) continue;
		const round = pairUp(here);
		each(here, round);
		const score = new Map<string, number>();
		for (const [a, b] of round.pairs) {
			const result = Math.floor(random() * 3);
			score.set(a, result).set(b, 2 - result);
		}
		const against = (id: string) => round.pairs.find((pair) => pair.includes(id))?.find((other) => other !== id);
		entrants = entrants.map((one) => {
			if (round.bye === one.id) return { ...one, score: one.score + 2, byes: one.byes + 1 };
			const other = against(one.id);
			return other ? { ...one, score: one.score + score.get(one.id)!, met: [...one.met, other] } : one;
		});
	}
}

describe('pairing', () => {
	it('gives everyone exactly one place in every round', () => {
		const random = dice(1);
		for (let n = 0; n < 400; n++) {
			const count = 3 + Math.floor(random() * 30);
			play(count, 5, random, (entrants, { pairs, bye }) => {
				const placed = [...pairs.flat(), ...(bye === null ? [] : [bye])];
				expect(placed.sort()).toEqual(entrants.map(({ id }) => id).sort());
				expect(bye === null).toBe(entrants.length % 2 === 0);
			}, 0.1);
		}
	});

	it('is as good as the best of every possible round, for up to 8 people', () => {
		const random = dice(2);
		for (let n = 0; n < 120; n++) {
			const count = 3 + Math.floor(random() * 6);
			play(count, 5, random, (entrants, round) => {
				let best = [Infinity, Infinity, Infinity];
				for (const other of everyRound(entrants.map(({ id }) => id))) {
					const score = judge(entrants, other);
					if (compare(score, best) < 0) best = score;
				}
				expect(judge(entrants, round)).toEqual(best);
			}, 0.15);
		}
	});

	it('never repeats an opponent or a bye when there are enough people', () => {
		const random = dice(3);
		for (let n = 0; n < 300; n++) {
			const count = 10 + Math.floor(random() * 30);
			play(count, 5, random, (entrants, round) => expect(judge(entrants, round).slice(0, 2)).toEqual([0, 0]));
		}
	});

	it('pairs people on the same score when nobody has met', () => {
		const entrants = [4, 0, 2, 4, 2, 0, 2, 2].map((score, n) => ({ id: `p${n}`, score, met: [], byes: 0 }));
		const { pairs } = pairUp(entrants);
		for (const pair of pairs) expect(new Set(pair.map((id) => entrants.find((each) => each.id === id)!.score)).size).toBe(1);
	});

	it('gives the bye to someone at the bottom who has not had one', () => {
		const entrants: Entrant[] = [[4, 0], [2, 0], [2, 0], [0, 1], [1, 0]].map(([score, byes], n) => ({ id: `p${n}`, score, met: [], byes }));
		expect(pairUp(entrants).bye).toBe('p4');
	});

	it('lets people meet again only when there is no other way', () => {
		const entrants: Entrant[] = [{ id: 'a', score: 2, met: ['b'], byes: 0 }, { id: 'b', score: 0, met: ['a'], byes: 0 }];
		expect(pairUp(entrants)).toEqual({ pairs: [['a', 'b']], bye: null });
	});

	it('is quick with a full room', () => {
		const random = dice(4);
		const start = performance.now();
		let slowest = 0;
		for (let n = 0; n < 40; n++) {
			let before = performance.now();
			play(60, 5, random, () => {
				slowest = Math.max(slowest, performance.now() - before);
				before = performance.now();
			});
		}
		expect(slowest).toBeLessThan(500);
		expect(performance.now() - start).toBeLessThan(10_000);
	});

	it('knows how many rounds fit', () => {
		expect([3, 4, 5, 6, 12].map(mostRounds)).toEqual([3, 3, 5, 5, 11]);
	});
});

describe('equal points', () => {
	const won = (winner: string, loser: string): Met => ({ players: [winner, loser], winner });
	const drew = (a: string, b: string): Met => ({ players: [a, b], winner: null });

	it('goes to whoever won when they met', () => {
		expect(settle(['a', 'b'], [won('b', 'a'), won('a', 'c')])).toEqual(['b']);
	});
	it('stays level if they drew, or never met', () => {
		expect(settle(['a', 'b'], [drew('a', 'b')])).toEqual(['a', 'b']);
		expect(settle(['a', 'b'], [won('a', 'c')])).toEqual(['a', 'b']);
	});
	it('goes to someone who beat all the others, even if they never met each other', () => {
		expect(settle(['a', 'b', 'c'], [won('a', 'b'), won('a', 'c')])).toEqual(['a']);
	});
	it('does not go to someone who only beat one of them', () => {
		expect(settle(['a', 'b', 'c'], [won('a', 'b')])).toEqual(['a', 'b', 'c']);
	});
	it('stays level when they beat each other in a circle', () => {
		expect(settle(['a', 'b', 'c'], [won('a', 'b'), won('b', 'c'), won('c', 'a')])).toEqual(['a', 'b', 'c']);
	});
	it('looks again at those still level', () => {
		// a and b both have 3 half points against the group, and a beat b.
		const games = [won('a', 'b'), won('b', 'c'), won('b', 'd'), won('a', 'c'), won('d', 'a'), won('c', 'd')];
		expect(settle(['a', 'b', 'c', 'd'], games)).toEqual(['a']);
	});
});
