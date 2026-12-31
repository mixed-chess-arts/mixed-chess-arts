import { describe, expect, it } from 'vitest';
import { loadRules, variantIds, type VariantId } from './index.ts';
import { rules, withGame } from './testing.ts';

const startingMoves: Record<VariantId, number> = {
	chess: 20,
	antichess: 20,
	atomic: 20,
	chaturanga: 16,
	xiangqi: 44,
	janggi: 32,
	shogi: 30
};

describe.each(variantIds)('%s', (variant) => {
	it('has the right number of legal moves at the start', () => {
		withGame(variant, undefined, (game) => {
			expect(game.legalMoves()).toHaveLength(startingMoves[variant]);
			expect(game.status()).toEqual({ over: false, turn: 'white', check: false });
		});
	});

	it('refuses an illegal move and changes nothing', () => {
		withGame(variant, undefined, (game) => {
			const before = game.fen();
			expect(game.play('a1a9')).toBe(false);
			expect(game.play('nonsense')).toBe(false);
			expect(game.fen()).toBe(before);
			expect(game.history()).toEqual([]);
		});
	});

	it('accepts every move it offers, and takes each one back', () => {
		withGame(variant, undefined, (game) => {
			for (let ply = 0; ply < 60 && !game.status().over; ply++) {
				const before = game.fen();
				const moves = game.legalMoves();
				for (const move of moves) {
					expect(game.play(move.uci)).toBe(true);
					expect(game.undo()).toBe(true);
				}
				expect(game.fen()).toBe(before);
				game.play(moves[(ply * 7 + 3) % moves.length].uci);
			}
		});
	});

	it('refuses a position that is not valid', () => {
		expect(() => rules.newGame(variant, 'nonsense')).toThrow('Not a valid');
	});
});

describe('a game', () => {
	it('has nothing to take back at the start', () => {
		withGame('chess', undefined, (game) => expect(game.undo()).toBe(false));
	});

	it('can be played on after taking back the final move', () => {
		withGame('chess', undefined, (game) => {
			for (const move of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) game.play(move);
			expect(game.status()).toMatchObject({ over: true, winner: 'black', reason: 'checkmate' });
			expect(game.legalMoves()).toEqual([]);
			expect(game.play('a2a3')).toBe(false);
			game.undo();
			expect(game.status()).toEqual({ over: false, turn: 'black', check: false });
		});
	});

	it('cannot be used once disposed, and can be disposed twice', () => {
		const game = rules.newGame('chess');
		game.dispose();
		game.dispose();
		expect(() => game.fen()).toThrow('disposed');
		expect(() => game.play('e2e4')).toThrow('disposed');
	});

	it('is separate from other games', () => {
		withGame('chess', undefined, (first) =>
			withGame('atomic', undefined, (second) => {
				first.play('e2e4');
				expect(second.history()).toEqual([]);
				expect(second.turn()).toBe('white');
			})
		);
	});
});

it('loads ffish only once', () => {
	expect(loadRules()).toBe(loadRules());
});
