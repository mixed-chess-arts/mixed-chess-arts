import { describe, expect, it } from 'vitest';
import { janggiValues } from '#lib/rules/janggi.ts';
import { movesIn, playAll, repeatUntilOver, statusOf, withGame } from '#lib/rules/testing.ts';
import { piecesIn } from '#lib/rules/position.ts';
import { exampleOf, targets } from './testing.ts';

const v = 'janggi';
const example = (id: string) => exampleOf(v, id);

/** The rules page must agree with ffish. */
describe('the janggi rules', () => {
	it('the setup is the real starting position, and White moves first', () => {
		withGame(v, undefined, (game) => {
			expect(game.fen()).toBe(example('setup').fen);
			expect(game.turn()).toBe('white');
		});
	});

	it.each([
		['king', 'e2'],
		['guard', 'd3'],
		['rook', 'c4'],
		['horse', 'e4'],
		['horseBlocked', 'e4'],
		['elephant', 'e4'],
		['elephantBlocked', 'e4'],
		['cannon', 'c1'],
		['cannonLimits', 'g2'],
		['soldier', 'e4'],
		['soldierPalace', 'd8'],
		['facingKings', 'e9'],
		['endlessChecks', 'e10']
	])('the dots and rings are exactly where the piece can go: %s', (id, from) => {
		const { marks } = example(id);
		expect(targets(v, example(id).fen, from)).toEqual([...(marks.dots ?? []), ...(marks.rings ?? [])].sort());
	});

	it('the palace diagonals only touch the corners and the centre', () => {
		expect(targets(v, '4k4/9/9/9/9/9/P8/9/3K5/9 w - - 0 1', 'd2')).toEqual(['d1', 'd3', 'e2']);
	});

	it('rooks and cannons use the diagonals inside a palace, and only there', () => {
		const { fen } = example('rookPalace');
		expect(targets(v, fen, 'd8')).toEqual(expect.arrayContaining(['e9', 'f10']));
		expect(targets(v, fen, 'd8')).not.toContain('c7');
		// A cannon still has to jump something on the way.
		expect(targets(v, '4k4/4p4/3C5/9/9/9/9/9/9/3K5 w - - 0 1', 'd8')).toContain('f10');
	});

	it('a soldier never moves back', () => {
		expect(targets(v, example('soldier').fen, 'e4')).not.toContain('e3');
		expect(targets(v, '3k5/9/9/9/9/P8/9/9/9/5K3 w - - 0 1', 'a5')).toEqual(['a6', 'b5']);
	});

	it('you may pass unless you are in check, and two passes in a row end the game', () => {
		const { fen } = example('pass');
		expect(movesIn(v, fen)).toContain('e2e2');
		expect(statusOf(v, fen, 'e2e2')).toMatchObject({ over: false, turn: 'black' });
		expect(statusOf(v, fen, 'e2e2 d9d9')).toMatchObject({ over: true, winner: 'black', reason: 'both-passed' });
		const { fen: checked } = example('endlessChecks');
		expect(movesIn(v, checked)).not.toContain('e10e10');
	});

	it('when the kings face, you must break it or pass, and a pass ends the game', () => {
		const { fen } = example('facingKings');
		// Every legal move is the king stepping away, or the pass.
		expect(movesIn(v, fen).every((move) => move.startsWith('e9'))).toBe(true);
		expect(movesIn(v, fen)).toContain('e9e9');
		expect(statusOf(v, fen, 'e9e9')).toMatchObject({ winner: 'white', reason: 'facing-kings' });
		expect(statusOf(v, fen, 'e9d9')).toMatchObject({ over: false });
	});

	it('the points shown are the ones we count', () => {
		const { fen, marks } = example('points');
		const pieces = piecesIn(fen);
		expect(marks.labels).toHaveLength(6);
		for (const [square, value] of marks.labels!) {
			const letter = pieces.get(`c${square.slice(1)}`)!;
			expect(janggiValues[letter.toLowerCase()]).toBe(Number(value));
		}
	});

	it('checkmate wins', () => {
		expect(statusOf(v, example('checkmate').fen)).toMatchObject({ winner: 'white', reason: 'checkmate' });
	});

	it('is never a draw: repeats and move limits go to points, and only a capture restarts the count', () => {
		withGame(v, example('noDraws').fen, (game) => {
			expect(repeatUntilOver(game, 'i1i2 a10a9 i2i1 a9a10')).toBe(8);
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
		const after = (halfMoves: number) => example('noDraws').fen.replace('0 1', `${halfMoves} 80`);
		expect(statusOf(v, after(98), 'i1i2')).toMatchObject({ over: false });
		expect(statusOf(v, after(99), 'i1i2')).toMatchObject({ winner: 'black', reason: 'move-limit' });
		expect(statusOf(v, '3k5/9/9/9/9/9/P8/9/9/5K3 w - - 99 80', 'a4a5')).toMatchObject({ winner: 'white', reason: 'move-limit' });
	});

	it('checking for ever loses, even when ahead on points', () => {
		withGame(v, example('endlessChecks').fen, (game) => {
			repeatUntilOver(game, 'e10e9 i10i9 e9e10 i9i10');
			expect(game.points()).toEqual({ white: 13, black: 1.5 });
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
		withGame(v, example('checkmate').fen, (game) => expect(() => playAll(game, 'e10e10')).toThrow());
	});
});
