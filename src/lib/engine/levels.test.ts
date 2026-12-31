import { describe, expect, it } from 'vitest';
import type { Game } from '#lib/rules/index.ts';
import { playAll, withGame, rules } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { levels, pickMove, type Level, type Position } from './levels.ts';
import { startEngine } from './testing.ts';

const engine = await startEngine();
const quick = (level: Level): Level => (level.milliseconds ? { ...level, milliseconds: 100 } : level);
const read = (game: Game): Position => ({
	variant: game.variant,
	history: game.history(),
	legal: game.legalMoves().map((move) => move.uci)
});

/** Someone who takes a win if there is one this move, and otherwise plays anything. */
function beginner(game: Game): string {
	const me = game.turn();
	const { legal } = read(game);
	const win = legal.find((uci) => {
		game.play(uci);
		const status = game.status();
		game.undo();
		return status.over && status.winner === me;
	});
	return win ?? legal[Math.floor(Math.random() * legal.length)];
}

describe('the five levels', () => {
	it('each have a description', () => {
		expect(levels).toHaveLength(5);
		expect(en.play.levels).toHaveLength(5);
	});

	it('never play a move our rules do not allow', async () => {
		const wrong = { bestMove: async () => 'e2e5' };
		const position = { variant: 'atomic' as const, history: [], legal: ['e2e4', 'd2d4'] };
		for (const level of levels) expect(position.legal).toContain(await pickMove(wrong, position, level));
	});

	it('level 1 loses most games to a beginner', async () => {
		let lost = 0;
		for (let n = 0; n < 20; n++) {
			const game = rules.newGame('atomic');
			while (!game.status().over && game.history().length < 200) {
				const beginnersTurn = (game.turn() === 'white') === (n % 2 === 0);
				expect(game.play(beginnersTurn ? beginner(game) : await pickMove(engine, read(game), levels[0]))).toBe(true);
			}
			const status = game.status();
			if (status.over && status.winner === (n % 2 === 0 ? 'white' : 'black')) lost++;
			game.dispose();
		}
		expect(lost).toBeGreaterThan(10);
	}, 30_000);

	it('levels 4 and 5 take a win when there is one', async () => {
		for (const level of [levels[3], quick(levels[4])]) {
			const uci = await withGame('atomic', undefined, (game) => {
				playAll(game, 'g1f3 a7a6 f3e5 b7b6');
				return pickMove(engine, read(game), level);
			});
			expect(['e5f7', 'e5d7']).toContain(uci);
		}
	});

	it('a newer question replaces an older one', async () => {
		const older = engine.bestMove('atomic', [], { skill: 20, milliseconds: 10_000 });
		const newer = engine.bestMove('atomic', ['g1f3', 'a7a6', 'f3e5', 'b7b6'], { skill: 20, milliseconds: 100 });
		expect(await older).toMatch(/^[a-h][1-8]/);
		expect(['e5f7', 'e5d7']).toContain(await newer);
	}, 5000);
});
