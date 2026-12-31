import { describe, expect, it } from 'vitest';
import { janggiStart } from './janggi.ts';
import { piecesIn } from './position.ts';
import * as t from './testing.ts';
import type { Cell, Piece } from './testing.ts';

const v = 'janggi';
const kings: Piece[] = [['k', 3, 0], ['K', 5, 9]];
/** Keeps the game going when the piece being tested is too weak to win alone. */
const spare: Piece = ['P', 0, 6];

describe('janggi pieces', () => {
	it('king and guard follow the palace lines', () => {
		expect(t.reach(v, [['K', 4, 8], ['k', 3, 0], spare], 4, 8)).toEqual(
			t.sorted([[3, 7], [4, 7], [5, 7], [3, 8], [5, 8], [3, 9], [4, 9], [5, 9]])
		);
		expect(t.reach(v, [['K', 4, 9], ['k', 5, 0], ['A', 3, 7], spare], 3, 7)).toEqual(
			t.sorted([[4, 7], [3, 8], [4, 8]])
		);
	});
	it('rook uses palace diagonals, but only inside a palace', () => {
		const outside: Piece[] = [['k', 4, 0], ['K', 5, 9], ['p', 4, 4]];
		expect(t.reach(v, [...outside, ['R', 3, 5]], 3, 5)).toEqual(t.sorted(t.ray(v, 3, 5, t.straight)));
		const inside = t.reach(v, [['k', 4, 0], ['K', 5, 9], ['R', 3, 2]], 3, 2);
		expect(inside).toEqual(expect.arrayContaining(['4,1', '5,0']));
		expect(inside).not.toContain('2,1');
	});
	it('horse can be blocked', () => {
		const all: Cell[] = [[3, 4], [5, 4], [3, 8], [5, 8], [2, 5], [2, 7], [6, 5], [6, 7]];
		expect(t.reach(v, [...kings, ['N', 4, 6], spare], 4, 6)).toEqual(t.sorted(all));
		expect(t.reach(v, [...kings, ['N', 4, 6], ['P', 4, 5]], 4, 6)).toEqual(t.sorted(all.slice(2)));
	});
	it('elephant goes one straight then two diagonally, and can be blocked', () => {
		const all: Cell[] = [[2, 3], [6, 3], [2, 9], [6, 9], [1, 4], [7, 4], [1, 8], [7, 8]];
		expect(t.reach(v, [...kings, ['B', 4, 6], spare], 4, 6)).toEqual(t.sorted(all));
		expect(t.reach(v, [...kings, ['B', 4, 6], ['p', 5, 4], spare], 4, 6)).toEqual(
			t.sorted(all.filter(([x, y]) => x !== 6 || y !== 3))
		);
	});
	it('cannon must jump one piece, never another cannon', () => {
		expect(t.reach(v, [['k', 3, 0], ['K', 4, 8], ['C', 2, 9], ['P', 2, 6], ['n', 2, 2]], 2, 9)).toEqual(
			t.sorted([[2, 5], [2, 4], [2, 3], [2, 2]])
		);
		const limits: Piece[] = [['C', 6, 8], ['c', 6, 5], ['p', 6, 2], ['P', 4, 8], ['c', 1, 8]];
		expect(t.reach(v, [...kings, ...limits], 6, 8)).toEqual(t.sorted([[3, 8], [2, 8]]));
	});
	it('soldier moves forward or sideways, and along palace diagonals', () => {
		expect(t.reach(v, [...kings, ['P', 4, 6]], 4, 6)).toEqual(t.sorted([[4, 5], [3, 6], [5, 6]]));
		expect(t.reach(v, [['k', 5, 0], ['K', 4, 9], ['P', 3, 2]], 3, 2)).toEqual(
			t.sorted([[4, 1], [3, 1], [2, 2], [4, 2]])
		);
	});
});

describe('janggi special rules', () => {
	it('you may pass, but not in check', () => {
		t.withGame(v, t.fenOf(v, [['k', 3, 0], ['K', 4, 8], spare]), (game) => {
			expect(game.legalMoves()).toContainEqual({ kind: 'pass', uci: 'e2e2', square: 'e2' });
			t.playAll(game, 'e2e2');
			expect(game.turn()).toBe('black');
		});
		t.withGame(v, t.fenOf(v, [['k', 3, 0], ['K', 4, 8], ['r', 4, 3]]), (game) => {
			expect(game.status().check).toBe(true);
			expect(game.legalMoves().filter((move) => move.kind === 'pass')).toEqual([]);
		});
	});
	it('all sixteen starting setups work', () => {
		const choices = [false, true].flatMap((a) => [false, true].map((i) => ({ a, i })));
		const seen = new Set<string>();
		for (const white of choices) {
			for (const black of choices) {
				const start = janggiStart({ white, black });
				seen.add(start);
				expect(t.movesIn(v, start)).toHaveLength(32);
			}
		}
		expect(seen.size).toBe(16);
		const usual = { a: false, i: false };
		t.withGame(v, undefined, (game) => expect(game.fen()).toBe(janggiStart({ white: usual, black: usual })));
		const pieces = piecesIn(janggiStart({ white: { a: true, i: false }, black: { a: false, i: true } }));
		expect(['b1', 'c1', 'g1', 'h1', 'b10', 'c10', 'g10', 'h10'].map((at) => pieces.get(at)).join('')).toBe('BNBNnbnb');
	});
	it('says when the kings face, and only while you can pass', () => {
		t.withGame(v, undefined, (game) => {
			expect(game.facingKings()).toBe(false);
			t.playAll(game, 'e4d4 e7d7');
			expect(game.facingKings()).toBe(true);
			t.playAll(game, 'e2d2');
			expect(game.facingKings()).toBe(false);
		});
	});
	it('our points agree with who ffish says has won', () => {
		// The same "random" games every time.
		let seed = 7;
		const pick = <T>(from: T[]) => from[(seed = (seed * 48271) % 2147483647) % from.length];
		const winners = { white: 0, black: 0 };
		for (let n = 0; n < 60; n++) {
			t.withGame(v, undefined, (game) => {
				const passes = () => game.legalMoves().filter((move) => move.kind === 'pass');
				while (!game.status().over && game.history().length < n * 3) {
					const pieces = piecesIn(game.fen());
					const moves = game.legalMoves().filter((move) => move.kind === 'move');
					if (!moves.length) break; // only a pass is left
					const captures = moves.filter((move) => pieces.has(move.to));
					game.play(pick(captures.length ? captures : moves).uci);
				}
				while (!game.status().over && passes().length) game.play(passes()[0].uci);
				const status = game.status();
				if (!status.over || status.reason === 'checkmate') return;
				const { white, black } = game.points()!;
				expect(status.winner, game.fen()).toBe(white > black ? 'white' : 'black');
				winners[status.winner!]++;
			});
		}
		expect(Math.min(winners.white, winners.black)).toBeGreaterThan(5);
	});
});

describe('janggi endings', () => {
	it('a full game', () => {
		t.withGame(v, undefined, (game) => {
			t.playAll(game, 'e2d3 e9e10 i1i2 d10d9 i2f2 e10d10 f2f10');
			expect(game.status()).toEqual({ over: true, winner: 'white', reason: 'checkmate', check: true });
		});
	});
	it('checkmate wins', () => {
		const pieces: Piece[] = [['k', 4, 0], ['R', 0, 1], ['R', 8, 0], ['K', 3, 9]];
		expect(t.statusOf(v, t.fenOf(v, pieces, { side: 'b' }))).toMatchObject({ winner: 'white', reason: 'checkmate' });
	});
	it('facing kings then a pass ends the game on points', () => {
		const pieces: Piece[] = [['k', 4, 1], ['K', 4, 8], ['N', 4, 5], ['R', 0, 9], ['r', 8, 0]];
		t.withGame(v, t.fenOf(v, pieces), (game) => {
			t.playAll(game, 'e5f7');
			expect(game.status()).toMatchObject({ over: false, turn: 'black' });
			t.playAll(game, 'e9e9');
			expect(game.status()).toMatchObject({ over: true, winner: 'white', reason: 'facing-kings' });
		});
	});
	it('two passes in a row end the game on points', () => {
		expect(t.statusOf(v, t.fenOf(v, [['k', 3, 1], ['K', 5, 8], ['P', 0, 6]]), 'f2f2 d9d9')).toMatchObject({
			winner: 'white', reason: 'both-passed'
		});
		expect(t.statusOf(v, t.fenOf(v, [['k', 3, 1], ['K', 5, 8], ['p', 0, 3]]), 'f2f2 d9d9')).toMatchObject({
			winner: 'black', reason: 'both-passed'
		});
	});
	it('a repetition is decided on points', () => {
		for (const [soldier, winner] of [[['P', 0, 6], 'white'], [['p', 0, 3], 'black']] as [Piece, string][]) {
			t.withGame(v, t.fenOf(v, [['k', 3, 1], ['K', 4, 8], soldier]), (game) => {
				expect(t.repeatUntilOver(game, 'e2e1 d9d10 e1e2 d10d9')).toBe(8);
				expect(game.status()).toMatchObject({ winner, reason: 'repetition' });
			});
		}
	});
	it('fifty moves each without progress is decided on points: level, so Black wins', () => {
		expect(t.statusOf(v, 'r3k4/9/9/9/9/9/9/9/9/3K4R w - - 99 80', 'i1i2')).toMatchObject({
			winner: 'black', reason: 'move-limit'
		});
	});
	it('is never a draw: with too little left to win, points decide', () => {
		const guard: Piece = ['A', 3, 9];
		const cases: [Piece[], string][] = [
			[[['k', 3, 1], ['K', 4, 8]], 'black'], // level, so the 1.5 for moving second decides
			[[['k', 4, 1], ['K', 4, 8]], 'black'], // the same, with the kings facing
			[[['k', 3, 1], ['K', 4, 8], guard], 'white'],
			[[['k', 4, 1], ['K', 4, 8], guard], 'white'],
			[[['k', 3, 1], ['K', 4, 8], ['a', 3, 0]], 'black']
		];
		for (const [pieces, winner] of cases) {
			for (const side of ['w', 'b'] as const) {
				const fen = t.fenOf(v, pieces, { side });
				t.withGame(v, fen, (game) => {
					expect(game.status(), fen).toMatchObject({ over: true, winner, reason: 'insufficient-material' });
					expect(game.fen()).toBe(fen);
				});
			}
		}
	});
});
