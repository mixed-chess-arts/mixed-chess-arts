import { describe, expect, it } from 'vitest';
import type { Game } from '#lib/rules/index.ts';
import { withGame } from '#lib/rules/testing.ts';
import { openings } from './openings.ts';

const won = (game: Game) => {
	const status = game.status();
	return status.over && status.winner === 'white' && (status.reason === 'checkmate' || status.reason === 'king-exploded');
};

/** Does `uci` win within `moves`, whatever Black replies? */
function wins(game: Game, uci: string, moves: number): boolean {
	game.play(uci);
	try {
		if (won(game)) return true;
		if (moves === 1 || game.status().over) return false;
		return game.legalMoves().every((reply) => {
			game.play(reply.uci);
			const answer = game.legalMoves().some((next) => wins(game, next.uci, moves - 1));
			game.undo();
			return answer;
		});
	} finally {
		game.undo();
	}
}
const winners = (game: Game, moves: number) => game.legalMoves().map((move) => move.uci).filter((uci) => wins(game, uci, moves));

describe.each(Object.entries(openings))('the %s opening', (name, { variant, position, solution }) => {
	const moves = (solution.length + 1) / 2;

	it('is White’s turn, with a win in one or two', () => {
		expect(variant).toBe(name);
		expect(position.split(' ')[1]).toBe('w');
		expect([1, 2]).toContain(moves);
	});

	it('has exactly one right move each time', () => {
		withGame(variant, position, (game) => {
			expect(winners(game, moves)).toEqual([solution[0]]);
			if (moves === 2) {
				expect(winners(game, 1)).toEqual([]);
				expect(game.play(solution[0])).toBe(true);
				expect(game.play(solution[1])).toBe(true);
				expect(winners(game, 1)).toEqual([solution[2]]);
			}
		});
	}, 20_000);

	it('ends in a win', () => {
		withGame(variant, position, (game) => {
			for (const uci of solution) {
				expect(won(game)).toBe(false);
				expect(game.play(uci), uci).toBe(true);
			}
			expect(won(game)).toBe(true);
		});
	});
});
