import { describe, expect, it } from 'vitest';
import { movesIn, repeatUntilOver, statusOf, withGame } from '#lib/rules/testing.ts';
import { exampleOf, targets } from './testing.ts';

const example = (id: string) => exampleOf('chaturanga', id);

/** The rules page must agree with ffish. */
describe('the chaturanga rules', () => {
	it('the setup is the real starting position, and White moves first', () => {
		withGame('chaturanga', undefined, (game) => {
			expect(game.fen()).toBe(example('setup').fen);
			expect(game.turn()).toBe('white');
		});
	});

	it.each([
		['king', 'e3'],
		['rook', 'c3'],
		['horse', 'd4'],
		['elephant', 'e3'],
		['minister', 'd3'],
		['soldier', 'e3'],
		['promotion', 'c7']
	])('the dots and rings are exactly where the piece can go: %s', (id, from) => {
		const { marks } = example(id);
		expect(targets('chaturanga', example(id).fen, from)).toEqual([...(marks.dots ?? []), ...(marks.rings ?? [])].sort());
	});

	it('there is no castling, and no double step for soldiers', () => {
		expect(movesIn('chaturanga', '4k3/8/8/8/8/8/8/R3K2R w - - 0 1').filter((move) => /^e1[cg]1$/.test(move))).toEqual([]);
		const start = movesIn('chaturanga', example('setup').fen);
		expect(start).toContain('e2e3');
		expect(start).not.toContain('e2e4');
	});

	it('an elephant can only ever reach eight squares', () => {
		const files = 'abcdefgh';
		const seen = new Set(['c1']);
		for (const from of seen) {
			// The kings stand where this elephant can never go.
			const rows = Array.from({ length: 8 }, () => Array<string>(8).fill('1'));
			[rows[0][7], rows[7][7], rows[6][0]] = ['k', 'K', 'P'];
			rows[8 - Number(from[1])][files.indexOf(from[0])] = 'B';
			const fen = `${rows.map((row) => row.join('')).join('/').replace(/1+/g, (gap) => String(gap.length))} w - - 0 1`;
			for (const to of targets('chaturanga', fen, from)) seen.add(to);
		}
		expect(seen.size).toBe(8);
	});

	it('a soldier becomes a minister and nothing else', () => {
		const promotions = movesIn('chaturanga', example('promotion').fen).filter((move) => move.startsWith('c7'));
		expect(promotions).toEqual(['c7c8q']);
	});

	it('checkmate wins, and so does leaving the enemy no move', () => {
		expect(statusOf('chaturanga', example('checkmate').fen)).toMatchObject({ winner: 'white', reason: 'checkmate' });
		expect(statusOf('chaturanga', example('stalemate').fen)).toMatchObject({ winner: 'white', reason: 'stalemate', check: false });
	});

	it('a lone king plays on', () => {
		expect(statusOf('chaturanga', example('loneKing').fen)).toMatchObject({ over: false });
	});

	it('three times the same position, or seventy moves each, is a draw', () => {
		withGame('chaturanga', example('draws').fen, (game) => {
			repeatUntilOver(game, 'c2c3 f7f6 c3c2 f6f7');
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
		const after = (halfMoves: number) => example('draws').fen.replace('0 1', `${halfMoves} 80`);
		expect(statusOf('chaturanga', after(138), 'h1h2')).toMatchObject({ over: false });
		expect(statusOf('chaturanga', after(139), 'h1h2')).toMatchObject({ winner: null, reason: 'move-limit' });
	});
});
