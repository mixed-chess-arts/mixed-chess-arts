import { describe, expect, it } from 'vitest';
import * as t from './testing.ts';
import type { Cell, Piece } from './testing.ts';

const v = 'chess';
const kings: Piece[] = [['K', 7, 7], ['k', 7, 0]];
/** Without this, ffish calls king and one minor piece against king a draw. */
const spare: Piece = ['P', 0, 6];
const knight: Cell[] = [[2, 2], [4, 2], [1, 3], [5, 3], [1, 5], [5, 5], [2, 6], [4, 6]];

describe('chess pieces', () => {
	it('rook', () => {
		const pieces: Piece[] = [['K', 7, 6], ['k', 0, 0], ['R', 2, 5], ['n', 6, 5]];
		expect(t.reach(v, pieces, 2, 5)).toEqual(
			t.sorted([...t.row(5, 0, 1), ...t.row(5, 3, 6), ...t.column(2, 0, 4), ...t.column(2, 6, 7)])
		);
	});
	it('bishop', () => {
		const pieces: Piece[] = [['K', 0, 7], ['k', 7, 1], ['B', 3, 5], spare];
		expect(t.reach(v, pieces, 3, 5)).toEqual(t.sorted(t.ray(v, 3, 5, t.diagonal)));
	});
	it('queen', () => {
		const pieces: Piece[] = [['K', 7, 6], ['k', 5, 0], ['Q', 3, 4]];
		expect(t.reach(v, pieces, 3, 4)).toEqual(
			t.sorted(t.ray(v, 3, 4, [...t.diagonal, ...t.straight]))
		);
	});
	it('knight, which jumps', () => {
		const crowd: Piece[] = [['P', 2, 5], ['p', 3, 3], ['P', 4, 5], ['p', 2, 3], ['P', 3, 5], ['p', 4, 3], ['P', 2, 4], ['P', 4, 4]];
		expect(t.reach(v, [...kings, ['N', 3, 4], spare], 3, 4)).toEqual(t.sorted(knight));
		expect(t.reach(v, [...kings, ['N', 3, 4], ...crowd], 3, 4)).toEqual(t.sorted(knight));
	});
	it('king, which cannot step into attack', () => {
		expect(t.reach(v, [['K', 4, 6], ['k', 7, 0], ['r', 3, 1]], 4, 6)).toEqual(
			t.sorted([[4, 5], [5, 5], [5, 6], [4, 7], [5, 7]])
		);
	});
	it('pawn moves forward and captures diagonally', () => {
		expect(t.reach(v, [...kings, ['P', 4, 6]], 4, 6)).toEqual(t.sorted([[4, 5], [4, 4]]));
		expect(t.reach(v, [...kings, ['P', 4, 4], ['p', 5, 3], ['n', 4, 3]], 4, 4)).toEqual(
			t.sorted([[5, 3]])
		);
	});
});

describe('chess special rules', () => {
	it('promotion to four pieces', () => {
		const moves = t.movesIn(v, t.fenOf(v, [['K', 0, 7], ['k', 0, 2], ['P', 5, 1]]));
		expect(moves.filter((m) => m.startsWith('f7')).sort()).toEqual(['f7f8b', 'f7f8n', 'f7f8q', 'f7f8r']);
	});
	it('castling both ways, but not through attack', () => {
		const free = t.movesIn(v, t.fenOf(v, [['K', 4, 7], ['R', 7, 7], ['R', 0, 7], ['k', 4, 0]], { castling: 'KQ' }));
		expect(free).toEqual(expect.arrayContaining(['e1g1', 'e1c1']));
		const attacked = t.movesIn(v, t.fenOf(v, [['K', 4, 7], ['R', 7, 7], ['k', 2, 0], ['r', 5, 1]], { castling: 'K' }));
		expect(attacked).not.toContain('e1g1');
	});
	it('en passant, only straight away', () => {
		t.withGame(v, t.fenOf(v, [...kings, ['P', 4, 3], ['p', 3, 1]], { side: 'b' }), (game) => {
			t.playAll(game, 'd7d5');
			expect(game.legalMoves().map((m) => m.uci)).toContain('e5d6');
			t.playAll(game, 'h1g1 h8g8');
			expect(game.legalMoves().map((m) => m.uci)).not.toContain('e5d6');
		});
	});
});

describe('chess endings', () => {
	it('a full game: Morphy at the opera, 1858', () => {
		const moves =
			'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 ' +
			'b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8';
		t.withGame(v, undefined, (game) => {
			t.playAll(game, moves);
			expect(game.status()).toEqual({ over: true, winner: 'white', reason: 'checkmate', check: true });
		});
	});
	it('stalemate is a draw', () => {
		expect(t.statusOf(v, t.fenOf(v, [['k', 7, 0], ['Q', 6, 2], ['K', 1, 7]], { side: 'b' }))).toEqual({
			over: true, winner: null, reason: 'stalemate', check: false
		});
	});
	it('king and bishop against king is a draw', () => {
		expect(t.statusOf(v, t.fenOf(v, [['K', 2, 6], ['B', 3, 6], ['k', 5, 1]]))).toMatchObject({
			winner: null, reason: 'insufficient-material'
		});
	});
	it('the same position three times is a draw', () => {
		t.withGame(v, undefined, (game) => {
			expect(t.repeatUntilOver(game, 'g1f3 g8f6 f3g1 f6g8')).toBe(8);
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
	});
	it('fifty moves each without progress is a draw', () => {
		const fen = 'r7/5k2/8/8/8/8/2K5/7R w - - 98 80';
		expect(t.statusOf(v, fen, 'h1h2')).toMatchObject({ over: false });
		expect(t.statusOf(v, fen, 'h1h2 a8a7')).toMatchObject({ winner: null, reason: 'move-limit' });
	});
});
