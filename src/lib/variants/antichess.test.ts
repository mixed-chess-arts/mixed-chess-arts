import { describe, expect, it } from 'vitest';
import { movesIn, statusOf } from '#lib/rules/testing.ts';
import { exampleOf } from './testing.ts';

const fen = (id: string) => exampleOf('antichess', id).fen;
const moves = (id: string) => movesIn('antichess', fen(id));

/** The rules page must agree with ffish. */
describe('the antichess rules', () => {
	it('the bishop must capture', () => {
		expect(moves('mustCapture')).toEqual(['f1b5']);
	});

	it('with two captures, you choose', () => {
		expect(moves('choose').sort()).toEqual(['d4d7', 'd4g4']);
	});

	it('an offered rook must be taken', () => {
		expect(moves('offer')).toEqual(['b5a4']);
	});

	it('the king can be taken, and the game goes on', () => {
		expect(moves('king')).toEqual(['e7e3']);
		expect(statusOf('antichess', fen('king'))).toMatchObject({ over: false, check: false });
		expect(statusOf('antichess', fen('king'), 'e7e3')).toMatchObject({ over: false });
	});

	it('there is no castling', () => {
		const castling = movesIn('antichess', 'r3k3/8/8/8/8/8/8/R3K2R w - - 0 1').filter((move) => /^e1[cg]1$/.test(move));
		expect(castling).toEqual([]);
	});

	it('a pawn can become a king, or any other piece', () => {
		const promotions = moves('promotion').filter((move) => move.startsWith('b7'));
		expect(promotions.sort()).toEqual(['b7b8b', 'b7b8k', 'b7b8n', 'b7b8q', 'b7b8r']);
	});

	it('losing your last piece wins', () => {
		expect(statusOf('antichess', fen('win'), 'e7e4')).toMatchObject({ winner: 'white', reason: 'no-pieces' });
	});

	it('having no legal move wins', () => {
		expect(statusOf('antichess', fen('stuck'))).toMatchObject({ winner: 'white', reason: 'stalemate' });
	});
});
