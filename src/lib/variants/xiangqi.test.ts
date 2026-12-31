import { describe, expect, it } from 'vitest';
import { movesIn, playAll, repeatUntilOver, statusOf, withGame } from '#lib/rules/testing.ts';
import { exampleOf, targets } from './testing.ts';

const example = (id: string) => exampleOf('xiangqi', id);

/** The rules page must agree with ffish. */
describe('the xiangqi rules', () => {
	it('the setup is the real starting position, and White moves first', () => {
		withGame('xiangqi', undefined, (game) => {
			expect(game.fen()).toBe(example('setup').fen);
			expect(game.turn()).toBe('white');
		});
	});

	it.each([
		['king', 'e2'],
		['guard', 'e2'],
		['elephant', 'e3'],
		['elephantBlocked', 'e3'],
		['horse', 'e4'],
		['horseBlocked', 'e4'],
		['rook', 'c4'],
		['cannon', 'h3'],
		['soldier', 'e4'],
		['soldierCrossed', 'e6'],
		['facingKings', 'e5'],
		['endlessChecks', 'e10']
	])('the dots and rings are exactly where the piece can go: %s', (id, from) => {
		const { marks } = example(id);
		expect(targets('xiangqi', example(id).fen, from)).toEqual([...(marks.dots ?? []), ...(marks.rings ?? [])].sort());
	});

	it('the king and guards never leave the palace', () => {
		for (const [king, guard] of [['d1', 'd3'], ['e2', 'f3'], ['f3', 'e2'], ['d3', 'f1']]) {
			const rows = Array.from({ length: 10 }, () => Array<string>(9).fill('1'));
			const put = (square: string, piece: string) => (rows[10 - Number(square.slice(1))]['abcdefghi'.indexOf(square[0])] = piece);
			for (const [square, piece] of [[king, 'K'], [guard, 'A'], ['a4', 'P'], ['e10', 'k'], ['e7', 'p']]) put(square, piece);
			const fen = `${rows.map((row) => row.join('')).join('/').replace(/1+/g, (gap) => String(gap.length))} w - - 0 1`;
			for (const from of [king, guard]) for (const to of targets('xiangqi', fen, from)) expect(to).toMatch(/^[def][123]$/);
		}
	});

	it('an elephant cannot cross the river', () => {
		expect(targets('xiangqi', '4k4/9/9/9/9/2B6/P8/9/9/3K5 w - - 0 1', 'c5')).toEqual(['a3', 'e3']);
	});

	it('a cannon must jump exactly one piece to capture', () => {
		const moves = movesIn('xiangqi', example('cannonCapture').fen);
		expect(moves).toContain('h3h10');
		expect(moves).not.toContain('h3h8');
		expect(moves).not.toContain('h3h9'); // it cannot jump without capturing
		expect(movesIn('xiangqi', '4k2nr/7p1/7c1/9/9/9/9/7C1/9/5K3 w - - 0 1')).not.toContain('h3h10');
		// Your own piece works too.
		expect(movesIn('xiangqi', '4k2nr/9/9/9/9/9/7P1/7C1/9/5K3 w - - 0 1')).toContain('h3h10');
		withGame('xiangqi', example('cannonCapture').fen, (game) => {
			playAll(game, 'h3h10');
			expect(game.legalMoves().map((move) => move.uci)).toContain('i10h10');
		});
	});

	it('a soldier never moves back, and stays a soldier on the last row', () => {
		expect(targets('xiangqi', '5k3/P8/9/9/9/9/9/9/9/3K5 w - - 0 1', 'a9')).toEqual(['a10', 'b9']);
		expect(movesIn('xiangqi', '5k3/P8/9/9/9/9/9/9/9/3K5 w - - 0 1').filter((move) => move.startsWith('a9a10'))).toEqual(['a9a10']);
		expect(targets('xiangqi', 'P4k3/9/9/9/9/9/9/9/9/3K5 w - - 0 1', 'a10')).toEqual(['b10']);
	});

	it('checking for ever loses', () => {
		withGame('xiangqi', example('endlessChecks').fen, (game) => {
			repeatUntilOver(game, 'e10e9 i10i9 e9e10 i9i10');
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
	});

	it('chasing the same piece for ever loses', () => {
		withGame('xiangqi', '4k4/9/9/9/c8/9/9/9/9/1R1K5 w - - 0 1', (game) => {
			playAll(game, 'b1a1');
			repeatUntilOver(game, 'a6b6 a1b1 b6a6 b1a1');
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition', check: false });
		});
	});

	it('checkmate wins, and so does leaving the enemy no move', () => {
		expect(statusOf('xiangqi', example('checkmate').fen)).toMatchObject({ winner: 'white', reason: 'checkmate' });
		expect(statusOf('xiangqi', example('stalemate').fen)).toMatchObject({ winner: 'white', reason: 'stalemate', check: false });
	});

	it('draws: three times, fifty moves each with no capture, or nobody can win', () => {
		withGame('xiangqi', example('draws').fen, (game) => {
			expect(repeatUntilOver(game, 'i1i2 a10a9 i2i1 a9a10')).toBe(8);
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
		const after = (halfMoves: number) => example('draws').fen.replace('0 1', `${halfMoves} 80`);
		expect(statusOf('xiangqi', after(98), 'i1i2')).toMatchObject({ over: false });
		expect(statusOf('xiangqi', after(99), 'i1i2')).toMatchObject({ winner: null, reason: 'move-limit' });
		// A soldier move does not start the count again. Only a capture does.
		expect(statusOf('xiangqi', '3k5/9/9/9/9/9/P8/9/9/4K4 w - - 99 80', 'a4a5')).toMatchObject({ reason: 'move-limit' });
		expect(statusOf('xiangqi', '3k5/9/9/9/9/9/9/4B4/4A4/4K4 w - - 0 1')).toMatchObject({ winner: null, reason: 'insufficient-material' });
	});
});
