import { describe, expect, it } from 'vitest';
import * as t from './testing.ts';
import type { Piece } from './testing.ts';

const v = 'antichess';

describe('antichess special rules', () => {
	it('you must capture if you can', () => {
		expect(t.movesIn(v, 'rnbqkbnr/p1pppppp/8/1p6/4P3/8/PPPP1PPP/RNBQKBNR w - - 0 1')).toEqual(['f1b5']);
	});
	it('says when you must capture, and only then', () => {
		t.withGame(v, undefined, (game) => {
			expect(game.mustCapture()).toBe(false);
			t.playAll(game, 'e2e4 b7b5');
			expect(game.mustCapture()).toBe(true);
		});
		// En passant counts, though nothing stands on the square it lands on.
		t.withGame(v, '8/3p4/8/4P3/8/8/8/8 b - - 0 1', (game) => {
			t.playAll(game, 'd7d5');
			expect(game.legalMoves().map((move) => move.uci)).toEqual(['e5d6']);
			expect(game.mustCapture()).toBe(true);
		});
		t.withGame('chess', '7k/8/8/3p4/4P3/8/8/7K w - - 0 1', (game) => expect(game.mustCapture()).toBe(false));
	});

	it('with two captures, you choose', () => {
		const pieces: Piece[] = [['R', 3, 4], ['n', 3, 1], ['b', 6, 4], ['P', 1, 6]];
		expect(t.reach(v, pieces, 3, 4)).toEqual(t.sorted([[3, 1], [6, 4]]));
		expect(t.movesIn(v, t.fenOf(v, pieces))).toHaveLength(2);
	});
	it('an offered rook must be taken', () => {
		const pieces: Piece[] = [['R', 0, 4], ['p', 1, 3], ['P', 6, 6], ['p', 6, 1]];
		expect(t.movesIn(v, t.fenOf(v, pieces, { side: 'b' }))).toEqual(['b5a4']);
	});
	it('the king is just a piece, and can be taken', () => {
		const pieces: Piece[] = [['K', 4, 5], ['r', 4, 1], ['P', 1, 6]];
		expect(t.reach(v, pieces, 4, 1, { side: 'b' })).toEqual(t.sorted([[4, 5]]));
		expect(t.statusOf(v, t.fenOf(v, pieces, { side: 'b' }), 'e7e3')).toMatchObject({ over: false });
	});
	it('a pawn can become a king', () => {
		const moves = t.movesIn(v, t.fenOf(v, [['P', 1, 1], ['r', 6, 5]]));
		expect(moves).toContain('b7b8k');
	});
});

describe('antichess endings', () => {
	it('a full game', () => {
		const moves =
			'b1a3 a7a5 a3b5 b7b6 b5c7 d8c7 a2a3 c7h2 h1h2 c8b7 h2h7 b7g2 h7g7 g2f1 g7f7 f1e2 f7e7 f8e7 ' +
			'd1e2 e7a3 a1a3 h8h3 e2e8 h3a3 e8g8 a3b3 c2b3 b8c6 g8a8 c6d4 a8a5 d4b3 a5b6 b3d2 e1d2 d7d6 b6d6';
		t.withGame(v, undefined, (game) => {
			t.playAll(game, moves);
			expect(game.status()).toEqual({ over: true, winner: 'black', reason: 'no-pieces', check: false });
		});
	});
	it('losing your last piece wins', () => {
		expect(t.statusOf(v, t.fenOf(v, [['P', 4, 4], ['r', 4, 1]], { side: 'b' }), 'e7e4')).toMatchObject({
			winner: 'white', reason: 'no-pieces'
		});
	});
	it('having no move wins', () => {
		expect(t.statusOf(v, t.fenOf(v, [['P', 2, 4], ['p', 2, 3]]))).toMatchObject({
			winner: 'white', reason: 'stalemate'
		});
	});
	it('the same position three times is a draw', () => {
		t.withGame(v, undefined, (game) => {
			expect(t.repeatUntilOver(game, 'g1f3 g8f6 f3g1 f6g8')).toBe(8);
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
	});
});
