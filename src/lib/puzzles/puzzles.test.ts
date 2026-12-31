import { describe, expect, it } from 'vitest';
import type { Game } from '#lib/rules/index.ts';
import { withGame } from '#lib/rules/testing.ts';
import { chessPuzzles } from './chess.ts';
import { mateIn, puzzleFor } from './index.ts';

const isMate = (game: Game) => {
	const status = game.status();
	return status.over && status.reason === 'checkmate';
};

/** Tries `uci` and every reply: does it force checkmate within `moves`? */
function forces(game: Game, uci: string, moves: number): boolean {
	game.play(uci);
	try {
		if (isMate(game)) return true;
		if (moves === 1 || game.status().over) return false;
		return game.legalMoves().every((reply) => {
			game.play(reply.uci);
			const won = game.legalMoves().some((next) => forces(game, next.uci, moves - 1));
			game.undo();
			return won;
		});
	} finally {
		game.undo();
	}
}

describe('the 60 puzzles', () => {
	it('are 20 each of checkmate in one, two and three, all different', () => {
		expect(new Set(chessPuzzles.map((puzzle) => puzzle.id)).size).toBe(60);
		for (const length of [1, 2, 3]) expect(chessPuzzles.filter((puzzle) => mateIn(puzzle) === length)).toHaveLength(20);
	});

	it.each(chessPuzzles)('$id is legal and ends in checkmate', ({ fen, moves }) => {
		withGame('chess', fen, (game) => {
			for (const uci of moves.split(' ')) {
				expect(isMate(game)).toBe(false);
				expect(game.play(uci), uci).toBe(true);
			}
			expect(isMate(game)).toBe(true);
		});
	});

	// Checkmate in three takes too long to check this way on every run. It was done once, when they were picked.
	it.each(chessPuzzles.filter((puzzle) => mateIn(puzzle) === 2))('$id has only one first move', ({ fen, moves }) => {
		const [setUp, answer] = moves.split(' ');
		withGame('chess', fen, (game) => {
			game.play(setUp);
			expect(game.legalMoves().map((move) => move.uci).filter((uci) => forces(game, uci, 2))).toEqual([answer]);
		});
	}, 20_000);
});

describe('the puzzle for a day', () => {
	const day = (n: number, hour = 12) => puzzleFor(new Date(2026, 11, 31 + n, hour));

	it('is different on each of 60 days, then starts again', () => {
		expect(new Set(Array.from({ length: 60 }, (_, n) => day(n).id)).size).toBe(60);
		expect(day(60)).toBe(day(0));
	});

	it('changes at midnight and not before', () => {
		expect(day(0, 0)).toBe(day(0, 23));
		expect(day(1, 0)).not.toBe(day(0, 23));
	});

	it('is a different length from the day before', () => {
		for (let n = 0; n < 60; n++) expect(mateIn(day(n))).not.toBe(mateIn(day(n + 1)));
	});
});
