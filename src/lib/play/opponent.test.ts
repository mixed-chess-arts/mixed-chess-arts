import { describe, expect, it } from 'vitest';
import type { Game } from '#lib/rules/index.ts';
import { playAll, withGame } from '#lib/rules/testing.ts';
import { chooseMove } from './opponent.ts';

/** Repeatable random numbers. */
function seeded(seed: number): () => number {
	return () => {
		seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
		return seed / 2 ** 32;
	};
}

describe('the simple opponent', () => {
	it('wins when it can', () => {
		// Black's knight on g4 can take f2, e3 or h2. Only f2 is beside the king.
		withGame('atomic', 'rnbqkb1r/pppppppp/8/8/6n1/4P3/PPPP1PPP/RNBQKBNR b KQkq - 0 1', (game) => {
			for (let seed = 0; seed < 20; seed++) expect(chooseMove(game, seeded(seed))).toBe('g4f2');
		});
	});

	it('usually, but not always, stops you winning next move', () => {
		withGame('atomic', undefined, (game) => {
			playAll(game, 'g1f3 a7a6 f3g5'); // White threatens to take f7. Only f6 and f5 stop it.
			let survived = 0;
			for (let seed = 0; seed < 200; seed++) {
				game.play(chooseMove(game, seeded(seed * 7919)));
				if (!canWin(game, 'g5f7')) survived++;
				game.undo();
			}
			expect(survived).toBeGreaterThan(130);
			expect(survived).toBeLessThan(200);
		});
	});

	it('plays whole games with legal moves, and leaves the game as it was', () => {
		for (let seed = 1; seed <= 5; seed++) {
			withGame('atomic', undefined, (game) => {
				const random = seeded(seed);
				while (!game.status().over && game.history().length < 150) {
					const before = [game.fen(), game.history().length];
					const move = chooseMove(game, random);
					expect([game.fen(), game.history().length]).toEqual(before);
					expect(game.play(move)).toBe(true);
				}
			});
		}
	});
});

function canWin(game: Game, uci: string): boolean {
	if (!game.play(uci)) return false;
	const won = game.status().over;
	game.undo();
	return won;
}
