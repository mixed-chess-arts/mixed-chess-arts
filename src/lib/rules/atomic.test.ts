import { describe, expect, it } from 'vitest';
import * as t from './testing.ts';
import type { Piece } from './testing.ts';

const v = 'atomic';

describe('atomic special rules', () => {
	it('a capture removes both pieces and everything around except pawns', () => {
		const pieces: Piece[] = [['R', 3, 7], ['n', 3, 3], ['b', 2, 2], ['r', 4, 2], ['p', 2, 3], ['P', 4, 4], ['N', 4, 3], ['K', 7, 7], ['k', 7, 0]];
		t.withGame(v, t.fenOf(v, pieces), (game) => {
			t.playAll(game, 'd1d5');
			const left: Piece[] = [['k', 7, 0], ['p', 2, 3], ['P', 4, 4], ['K', 7, 7]];
			expect(game.fen().split(' ')[0]).toBe(t.fenOf(v, left).split(' ')[0]);
		});
	});
	it('a pawn that captures is removed too', () => {
		const pieces: Piece[] = [['K', 7, 7], ['k', 7, 0], ['P', 2, 4], ['p', 3, 3], ['P', 0, 6]];
		t.withGame(v, t.fenOf(v, pieces), (game) => {
			t.playAll(game, 'c4d5');
			expect(game.fen().split(' ')[0]).toBe('7k/8/8/8/8/8/P7/7K');
		});
	});
	it('a king cannot capture', () => {
		expect(t.reach(v, [['K', 4, 5], ['n', 5, 4], ['k', 0, 0], ['P', 0, 6]], 4, 5)).not.toContain('5,4');
	});
	it('you cannot blow up your own king', () => {
		expect(t.reach(v, [['K', 4, 6], ['R', 0, 5], ['n', 4, 5], ['k', 7, 0]], 0, 5)).not.toContain('4,5');
	});
	it('touching kings cannot be in check', () => {
		const pieces: Piece[] = [['K', 4, 4], ['k', 4, 3], ['r', 0, 4], ['P', 7, 6]];
		expect(t.statusOf(v, t.fenOf(v, pieces))).toEqual({ over: false, turn: 'white', check: false });
		expect(t.reach(v, pieces, 7, 6)).toHaveLength(2);
	});
});

describe('atomic blasts', () => {
	const blast = (fen: string, move: string) =>
		t.withGame(v, fen, (game) => {
			t.playAll(game, move);
			const after = game.fen();
			const found = game.lastBlast();
			expect(game.fen(), 'looking must not change the game').toBe(after);
			return found && { centre: found.centre, emptied: found.emptied.sort() };
		});

	it('names the emptied squares, and leaves out pawns that survive', () => {
		expect(blast('7k/8/2b1r3/2pnN3/4P3/8/8/3R3K w - - 0 1', 'd1d5')).toEqual({
			centre: 'd5', emptied: ['c6', 'd1', 'd5', 'e5', 'e6']
		});
	});
	it('works for en passant and for a capture that promotes', () => {
		expect(blast('7k/8/2n1n3/3pP3/8/8/8/K7 w - d6 0 1', 'e5d6')).toEqual({
			centre: 'd6', emptied: ['c6', 'd5', 'e5', 'e6']
		});
		expect(blast('1n5k/P7/8/8/8/8/8/K7 w - - 0 1', 'a7b8q')).toEqual({ centre: 'b8', emptied: ['a7', 'b8'] });
	});
	it('is null for castling, a quiet move, and before any move', () => {
		expect(blast('4k3/8/8/8/8/8/P7/4K2R w K - 0 1', 'e1g1')).toBeNull();
		t.withGame(v, undefined, (game) => {
			expect(game.lastBlast()).toBeNull();
			t.playAll(game, 'g1f3 a7a6 f3g5 a6a5 g5f7');
			expect(game.lastBlast()?.centre).toBe('f7');
			game.undo();
			expect(game.lastBlast()).toBeNull();
		});
	});
	it('is null in other variants', () => {
		t.withGame('chess', undefined, (game) => {
			t.playAll(game, 'e2e4 d7d5 e4d5');
			expect(game.lastBlast()).toBeNull();
		});
	});
});

describe('atomic endings', () => {
	it('a full game, won by exploding the king', () => {
		t.withGame(v, undefined, (game) => {
			t.playAll(game, 'g1f3 a7a6 f3g5 a6a5 g5f7');
			expect(game.status()).toEqual({ over: true, winner: 'white', reason: 'king-exploded', check: false });
			expect(game.legalMoves()).toEqual([]);
		});
	});
	it('checkmate wins too', () => {
		const pieces: Piece[] = [['k', 6, 0], ['p', 5, 1], ['p', 6, 1], ['p', 7, 1], ['R', 3, 0], ['K', 6, 7]];
		expect(t.statusOf(v, t.fenOf(v, pieces, { side: 'b' }))).toMatchObject({ winner: 'white', reason: 'checkmate' });
	});
	it('stalemate is a draw', () => {
		expect(t.statusOf(v, t.fenOf(v, [['k', 7, 0], ['Q', 6, 2], ['K', 1, 7]], { side: 'b' }))).toMatchObject({
			winner: null, reason: 'stalemate'
		});
	});
	it('two bare kings is a draw', () => {
		expect(t.statusOf(v, t.fenOf(v, [['k', 7, 0], ['K', 0, 7]]))).toMatchObject({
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
		expect(t.statusOf(v, 'r7/5k2/8/8/8/8/2K5/7R w - - 99 80', 'h1h2')).toMatchObject({
			winner: null, reason: 'move-limit'
		});
	});
});
