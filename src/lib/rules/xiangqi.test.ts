import { describe, expect, it } from 'vitest';
import * as t from './testing.ts';
import type { Cell, Piece } from './testing.ts';

const v = 'xiangqi';
const kings: Piece[] = [['k', 3, 0], ['K', 5, 9]];
/** Keeps the game going when the piece being tested is too weak to win alone. */
const spare: Piece = ['P', 0, 6];

describe('xiangqi pieces', () => {
	it('king stays in the palace', () => {
		const pieces: Piece[] = [['k', 4, 0], ['a', 4, 1], ['K', 4, 8], ['p', 4, 3], spare];
		expect(t.reach(v, pieces, 4, 8)).toEqual(t.sorted([[4, 7], [4, 9], [3, 8], [5, 8]]));
	});
	it('king may not step onto an open line facing the other king', () => {
		const pieces: Piece[] = [['k', 3, 0], ['a', 4, 1], ['K', 4, 8], ['p', 4, 3], spare];
		expect(t.reach(v, pieces, 4, 8)).toEqual(t.sorted([[4, 7], [4, 9], [5, 8]]));
	});
	it('guard moves one diagonally in the palace', () => {
		expect(t.reach(v, [...kings, ['A', 4, 8], spare], 4, 8)).toEqual(t.sorted([[3, 7], [5, 7], [3, 9]]));
	});
	it('elephant moves two diagonally, cannot cross the river, and can be blocked', () => {
		expect(t.reach(v, [...kings, ['B', 2, 9], spare], 2, 9)).toEqual(t.sorted([[0, 7], [4, 7]]));
		expect(t.reach(v, [...kings, ['B', 4, 7], spare], 4, 7)).toEqual(t.sorted([[2, 5], [6, 5], [2, 9], [6, 9]]));
		expect(t.reach(v, [...kings, ['B', 2, 5], spare], 2, 5)).toEqual(t.sorted([[0, 7], [4, 7]]));
		expect(t.reach(v, [...kings, ['B', 4, 7], ['p', 5, 6], spare], 4, 7)).toEqual(t.sorted([[2, 5], [2, 9], [6, 9]]));
	});
	it('horse can be blocked', () => {
		const all: Cell[] = [[3, 4], [5, 4], [3, 8], [5, 8], [2, 5], [2, 7], [6, 5], [6, 7]];
		expect(t.reach(v, [...kings, ['N', 4, 6]], 4, 6)).toEqual(t.sorted(all));
		expect(t.reach(v, [...kings, ['N', 4, 6], ['P', 4, 5]], 4, 6)).toEqual(t.sorted(all.slice(2)));
	});
	it('rook', () => {
		expect(t.reach(v, [...kings, ['R', 2, 6], ['n', 7, 6]], 2, 6)).toEqual(
			t.sorted([...t.row(6, 0, 1), ...t.row(6, 3, 7), ...t.column(2, 0, 5), ...t.column(2, 7, 9)])
		);
	});
	it('cannon jumps exactly one piece to capture', () => {
		const pieces: Piece[] = [...kings, ['C', 7, 7], ['c', 7, 2], ['n', 7, 0], ['r', 8, 0]];
		expect(t.reach(v, pieces, 7, 7)).toEqual(
			t.sorted([...t.column(7, 3, 6), ...t.column(7, 8, 9), ...t.row(7, 0, 6), [8, 7], [7, 0]])
		);
	});
	it('soldier moves sideways only after the river', () => {
		expect(t.reach(v, [...kings, ['P', 4, 6]], 4, 6)).toEqual(t.sorted([[4, 5]]));
		expect(t.reach(v, [...kings, ['P', 4, 5]], 4, 5)).toEqual(t.sorted([[4, 4]]));
		expect(t.reach(v, [...kings, ['P', 4, 4]], 4, 4)).toEqual(t.sorted([[4, 3], [3, 4], [5, 4]]));
	});
	it('kings may not face each other, so a piece between them is stuck', () => {
		expect(t.reach(v, [['k', 4, 0], ['K', 4, 9], ['N', 4, 5]], 4, 5)).toEqual([]);
	});
});

describe('xiangqi endings', () => {
	it('a full game', () => {
		t.withGame(v, undefined, (game) => {
			t.playAll(game, 'h3h5 h8h1 b3e3 b8b7 e3e7 a10a9 h5e5');
			expect(game.status()).toEqual({ over: true, winner: 'white', reason: 'checkmate', check: true });
		});
	});
	it('checkmate wins', () => {
		const pieces: Piece[] = [['k', 4, 0], ['R', 0, 1], ['R', 8, 0], ['K', 3, 9]];
		expect(t.statusOf(v, t.fenOf(v, pieces, { side: 'b' }))).toMatchObject({ winner: 'white', reason: 'checkmate' });
	});
	it('stalemate loses for the side that cannot move', () => {
		expect(t.statusOf(v, t.fenOf(v, [['k', 3, 0], ['P', 3, 2], ['K', 4, 9]], { side: 'b' }))).toEqual({
			over: true, winner: 'white', reason: 'stalemate', check: false
		});
	});
	it('checking for ever loses', () => {
		t.withGame(v, t.fenOf(v, [['k', 4, 0], ['R', 8, 5], ['K', 3, 9]]), (game) => {
			t.playAll(game, 'i5i10 e10e9');
			t.repeatUntilOver(game, 'i10i9 e9e10 i9i10 e10e9');
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
	});
	it('a quiet repetition is a draw', () => {
		t.withGame(v, t.fenOf(v, [['k', 4, 0], ['R', 8, 5], ['K', 3, 9]]), (game) => {
			expect(t.repeatUntilOver(game, 'i5i6 e10e9 i6i5 e9e10')).toBe(8);
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
	});
	it('fifty moves each without progress is a draw', () => {
		expect(t.statusOf(v, 'r3k4/9/9/9/9/9/9/9/9/3K4R w - - 99 80', 'i1i2')).toMatchObject({
			winner: null, reason: 'move-limit'
		});
	});
});
