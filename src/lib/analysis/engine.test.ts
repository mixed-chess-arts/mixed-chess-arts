import { describe, expect, it } from 'vitest';
import type { Line } from '#lib/engine/index.ts';
import { isCancelled } from '#lib/engine/engine.ts';
import { startEngine } from '#lib/engine/testing.ts';
import { variantIds } from '#lib/rules/index.ts';
import { rules, withGame } from '#lib/rules/testing.ts';
import { chanceOf, verdictOn } from './chance.ts';
import { readLines } from './lines.ts';
import { biggestSwings, findTurningPoints } from './turning.ts';

const points = (value: number): Line['score'] => ({ kind: 'centipawns', value });
const mate = (value: number): Line['score'] => ({ kind: 'mate', value });

describe('the chance of winning', () => {
	it.each(variantIds)('%s: even at 0, rises with the score, and is the same from either side', (variant) => {
		expect(chanceOf(variant, points(0), 'white')).toBe(0.5);
		expect(chanceOf(variant, points(300), 'white')).toBeGreaterThan(chanceOf(variant, points(100), 'white'));
		expect(chanceOf(variant, points(300), 'black')).toBeCloseTo(1 - chanceOf(variant, points(300), 'white'));
		expect([chanceOf(variant, mate(3), 'white'), chanceOf(variant, mate(3), 'black'), chanceOf(variant, mate(-3), 'white')]).toEqual([1, 0, 0]);
	});

	it('puts it into words', () => {
		expect(verdictOn('chess', points(10), 'white')).toEqual({ kind: 'even' });
		expect(verdictOn('chess', points(-150), 'white')).toEqual({ kind: 'slightly', side: 'black' });
		expect(verdictOn('chess', points(2000), 'black')).toEqual({ kind: 'winning', side: 'black' });
		expect(verdictOn('antichess', mate(4), 'black')).toEqual({ kind: 'forced', side: 'black', moves: 4 });
		expect(verdictOn('chess', mate(-2), 'black')).toEqual({ kind: 'forced', side: 'white', moves: 2 });
	});
});

describe('the engine’s lines', () => {
	it('are named, cut short, and leave the game as it was', () =>
		withGame('chess', undefined, (game) => {
			const moves = 'e2e4 e7e5 g1f3 b8c6 f1b5'.split(' ');
			const [line] = readLines(game, [{ score: points(30), moves, depth: 9 }], 4);
			expect(line).toMatchObject({ moves: moves.slice(0, 4), names: ['e4', 'e5', 'Nf3', 'Nc6'] });
			expect(game.history()).toEqual([]);
		}));

	it('go if they start with a move our rules refuse, and stop before one later on', () =>
		// Dropping the pawn on e8 would be checkmate, which shogi forbids.
		withGame('shogi', undefined, (game) => {
			const lines = [['P@e8'], ['a3a4', 'a7a6', 'a3a4']].map((moves) => ({ score: points(0), moves, depth: 9 }));
			expect(readLines(game, lines).map(({ moves }) => moves)).toEqual([['a3a4', 'a7a6']]);
		}));
});

describe('turning points', () => {
	it('are the three moves that cost the most, in order, and never a rise', () => {
		//                      W     B    W    B     W    B    W    B
		const chances = [0.5, 0.52, 0.7, 0.2, 0.25, 0.1, 0.9, 0.95, 0.5];
		expect(biggestSwings(chances, 'white').map(({ at, side }) => [at, side])).toEqual([[2, 'black'], [3, 'white'], [6, 'black']]);
		expect(biggestSwings([0.5, 0.1, 0.9], 'black')).toEqual([]);
		expect(biggestSwings([0.5, 0.45, 0.5], 'white')).toEqual([]);
	});

	it('finds the move that lost, reports progress, and can be cancelled', async () => {
		const engine = await startEngine();
		const game = { variant: 'atomic' as const, history: 'g1f3 f7f6 b1c3 e7e6 a2a3 a7a6'.split(' ') };
		const seen: number[] = [];
		await findTurningPoints(engine, rules, game, { milliseconds: 30, signal: new AbortController().signal, onprogress: (done) => seen.push(done) });
		expect(seen).toEqual([1, 2, 3, 4, 5, 6, 7]);

		const mated = { variant: 'chess' as const, history: 'f2f3 e7e5 g2g4 d8h4'.split(' ') };
		const found = await findTurningPoints(engine, rules, mated, { milliseconds: 100, signal: new AbortController().signal });
		expect(found.at(-1)).toMatchObject({ at: 3, side: 'white', after: 0 });

		const cancel = new AbortController();
		const stopped = findTurningPoints(engine, rules, game, { milliseconds: 60_000, signal: cancel.signal });
		setTimeout(() => cancel.abort(), 50);
		expect(isCancelled(await stopped.catch((error: unknown) => error))).toBe(true);
	}, 20_000);
});
