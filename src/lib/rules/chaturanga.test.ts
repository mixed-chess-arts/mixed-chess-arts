import { describe, expect, it } from 'vitest';
import * as t from './testing.ts';
import type { Cell, Piece } from './testing.ts';

/** ffish writes the elephant as b and the minister as q. */
const v = 'chaturanga';
const kings: Piece[] = [['k', 7, 0], ['K', 7, 7]];
/** Keeps the game going when the piece being tested is too weak to win alone. */
const spare: Piece = ['R', 0, 7];

describe('chaturanga pieces', () => {
	it('king', () => {
		expect(t.reach(v, [['K', 4, 5], ['k', 0, 0], ['R', 7, 7]], 4, 5)).toEqual(
			t.sorted(t.ray(v, 4, 5, [...t.straight, ...t.diagonal], 1))
		);
	});
	it('rook', () => {
		const pieces: Piece[] = [['k', 0, 0], ['K', 7, 7], ['R', 2, 5], ['n', 6, 4]];
		expect(t.reach(v, pieces, 2, 5)).toEqual(t.sorted(t.ray(v, 2, 5, t.straight)));
	});
	it('elephant jumps exactly two diagonally', () => {
		const around: Piece[] = [['P', 3, 4], ['p', 5, 4], ['P', 3, 6], ['P', 5, 6]];
		const expected: Cell[] = [[2, 3], [6, 3], [2, 7], [6, 7]];
		expect(t.reach(v, [...kings, ['B', 4, 5], spare], 4, 5)).toEqual(t.sorted(expected));
		expect(t.reach(v, [...kings, ['B', 4, 5], ...around, spare], 4, 5)).toEqual(t.sorted(expected));
	});
	it('minister moves one square diagonally', () => {
		expect(t.reach(v, [...kings, ['Q', 3, 5], spare], 3, 5)).toEqual(t.sorted(t.ray(v, 3, 5, t.diagonal, 1)));
	});
	it('soldier has no double step, and captures diagonally', () => {
		expect(t.reach(v, [...kings, ['P', 4, 6], spare], 4, 6)).toEqual(t.sorted([[4, 5]]));
		expect(t.reach(v, [...kings, ['P', 4, 5], ['p', 5, 4], ['n', 4, 4]], 4, 5)).toEqual(t.sorted([[5, 4]]));
	});
	it('soldier promotes only to minister', () => {
		const moves = t.movesIn(v, t.fenOf(v, [...kings, ['P', 2, 1], spare]));
		expect(moves.filter((m) => m.startsWith('c7'))).toEqual(['c7c8q']);
	});
});

describe('chaturanga endings', () => {
	it('a full game', () => {
		t.withGame(v, undefined, (game) => {
			t.playAll(game, 'g1h3 h7h6 h3f4 c8e6 f4e6 g8f6 e6g7');
			expect(game.status()).toEqual({ over: true, winner: 'white', reason: 'checkmate', check: true });
		});
	});
	it('checkmate wins', () => {
		const pieces: Piece[] = [['k', 4, 0], ['R', 0, 1], ['R', 7, 0], ['K', 4, 7]];
		expect(t.statusOf(v, t.fenOf(v, pieces, { side: 'b' }))).toMatchObject({ winner: 'white', reason: 'checkmate' });
	});
	it('stalemate loses for the side that cannot move', () => {
		expect(t.statusOf(v, t.fenOf(v, [['k', 0, 0], ['K', 2, 1], ['Q', 1, 2]], { side: 'b' }))).toEqual({
			over: true, winner: 'white', reason: 'stalemate', check: false
		});
	});
	it('a bare king plays on', () => {
		const pieces: Piece[] = [['k', 5, 1], ['n', 2, 3], ['R', 2, 6], ['K', 6, 6]];
		expect(t.statusOf(v, t.fenOf(v, pieces), 'c2c5')).toEqual({ over: false, turn: 'black', check: false });
	});
	it('the same position three times is a draw', () => {
		t.withGame(v, t.fenOf(v, [['K', 2, 6], ['R', 7, 7], ['k', 5, 1], ['r', 0, 0]]), (game) => {
			expect(t.repeatUntilOver(game, 'c2c3 f7f6 c3c2 f6f7')).toBe(8);
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
	});
	it('seventy moves each without progress is a draw, not fifty', () => {
		expect(t.statusOf(v, 'r7/5k2/8/8/8/8/2K5/7R w - - 99 80', 'h1h2')).toMatchObject({ over: false });
		expect(t.statusOf(v, 'r7/5k2/8/8/8/8/2K5/7R w - - 139 80', 'h1h2')).toMatchObject({
			winner: null, reason: 'move-limit'
		});
	});
});
