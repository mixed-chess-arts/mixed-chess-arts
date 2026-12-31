import { describe, expect, it } from 'vitest';
import { movesIn, playAll, statusOf, withGame } from '#lib/rules/testing.ts';
import { exampleOf, targets } from './testing.ts';

const example = (id: string) => exampleOf('chess', id);
const moves = (id: string) => movesIn('chess', example(id).fen);

/** The rules page must agree with ffish. */
describe('the chess rules', () => {
	it('the setup is the real starting position, and White moves first', () => {
		withGame('chess', undefined, (game) => {
			expect(game.fen()).toBe(example('setup').fen);
			expect(game.turn()).toBe('white');
		});
	});

	it.each([
		['rook', 'c3'],
		['bishop', 'd3'],
		['queen', 'd4'],
		['knight', 'd4'],
		['king', 'e2'],
		['pawn', 'e2'],
		['pawnCapture', 'e4']
	])('the dots and rings are exactly where the piece can go: %s', (id, from) => {
		const { marks } = example(id);
		expect(targets('chess', example(id).fen, from)).toEqual([...(marks.dots ?? []), ...(marks.rings ?? [])].sort());
	});

	it('promotion to four pieces', () => {
		const promotions = moves('promotion').filter((move) => move.startsWith('f7'));
		expect(promotions.sort()).toEqual(['f7f8b', 'f7f8n', 'f7f8q', 'f7f8r']);
	});

	it('castling both ways', () => {
		expect(moves('castling')).toEqual(expect.arrayContaining(['e1c1', 'e1g1']));
	});

	it('no castling through check, out of it, into it, or after the king has moved', () => {
		const castles = (fen: string) => movesIn('chess', fen).includes('e1g1');
		expect(castles('2k5/8/8/8/8/8/8/4K2R w K - 0 1')).toBe(true);
		expect(castles(example('noCastling').fen)).toBe(false);
		expect(castles('2k5/4r3/8/8/8/8/8/4K2R w K - 0 1')).toBe(false);
		expect(castles('2k5/6r1/8/8/8/8/8/4K2R w K - 0 1')).toBe(false);
		withGame('chess', '2k5/8/8/8/8/8/8/4K2R w K - 0 1', (game) => {
			playAll(game, 'e1e2 c8c7 e2e1 c7c8');
			expect(game.legalMoves().map((move) => move.uci)).not.toContain('e1g1');
		});
	});

	it('en passant, only on the very next move', () => {
		withGame('chess', '7k/3p4/8/4P3/8/8/8/7K b - - 0 1', (game) => {
			playAll(game, 'd7d5');
			expect(game.fen()).toBe(example('enPassant').fen);
			expect(game.legalMoves().map((move) => move.uci)).toContain('e5d6');
			playAll(game, 'h1g1 h8g8');
			expect(game.legalMoves().map((move) => move.uci)).not.toContain('e5d6');
		});
	});

	it('check: move away, block or capture, and nothing else', () => {
		const { fen, marks } = example('check');
		expect(statusOf('chess', fen)).toMatchObject({ over: false, check: true });
		expect(moves('check').sort()).toEqual(['c3e5', 'e1d1', 'e1d2', 'e1f1', 'e1f2', 'h7e7']);
		const shown = [...marks.dots!, ...marks.rings!].sort();
		expect(moves('check').map((move) => move.slice(2)).sort()).toEqual(shown);
	});

	it('checkmate wins, and stalemate is a draw', () => {
		expect(statusOf('chess', example('checkmate').fen)).toMatchObject({ winner: 'white', reason: 'checkmate' });
		expect(statusOf('chess', example('stalemate').fen)).toMatchObject({ winner: null, reason: 'stalemate', check: false });
	});

	it('king and bishop against king is a draw', () => {
		expect(statusOf('chess', example('draws').fen)).toMatchObject({ winner: null, reason: 'insufficient-material' });
	});
});
