import { describe, expect, it } from 'vitest';
import type { Game } from '#lib/rules/index.ts';
import { withGame } from '#lib/rules/testing.ts';
import { mateIn, puzzleFor, puzzles } from './index.ts';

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
		expect(new Set(puzzles.map((puzzle) => puzzle.id)).size).toBe(60);
		for (const length of [1, 2, 3]) expect(puzzles.filter((puzzle) => mateIn(puzzle) === length)).toHaveLength(20);
	});

	it.each(puzzles)('$id is legal and ends in checkmate', ({ variant, position, solution }) => {
		withGame(variant, position, (game) => {
			for (const uci of solution) {
				expect(isMate(game)).toBe(false);
				expect(game.play(uci), uci).toBe(true);
			}
			expect(isMate(game)).toBe(true);
		});
	});

	// Checkmate in three takes too long to check this way on every run. It was done once, when they were picked.
	it.each(puzzles.filter((puzzle) => mateIn(puzzle) === 2))('$id has only one first move', ({ variant, position, solution }) => {
		withGame(variant, position, (game) => {
			expect(game.legalMoves().map((move) => move.uci).filter((uci) => forces(game, uci, 2))).toEqual([solution[0]]);
		});
	}, 20_000);
});

describe('puzzles.json', () => {
	it('has exactly the fields its README promises', () => {
		for (const puzzle of puzzles) {
			expect(Object.keys(puzzle)).toEqual(['id', 'variant', 'date', 'position', 'solution', 'source', 'setup']);
			expect(puzzle.source).toMatch(/^https:\/\//);
		}
	});

	it('has one puzzle for every day, in order', () => {
		const start = Date.parse(puzzles[0].date);
		puzzles.forEach(({ date }, n) => expect(date).toBe(new Date(start + n * 86_400_000).toISOString().slice(0, 10)));
	});

	it.each(puzzles)('$id: the set-up move leads to the starting position', ({ variant, position, setup }) => {
		withGame(variant, setup!.position, (game) => {
			expect(game.play(setup!.move)).toBe(true);
			expect(game.fen()).toBe(position);
		});
	});
});

describe('the puzzle for a day', () => {
	const day = (n: number, hour = 12) => puzzleFor(new Date(2026, 11, 31 + n, hour));

	it('is different on each of 60 days, then starts again', () => {
		expect(new Set(Array.from({ length: 60 }, (_, n) => day(n).id)).size).toBe(60);
		expect(day(60)).toBe(day(0));
	});

	it('is the one with that date in the file', () => {
		for (const puzzle of puzzles) expect(puzzleFor(new Date(`${puzzle.date}T12:00`))).toBe(puzzle);
	});

	it('still works before the first date', () => {
		expect(day(-1)).toBe(day(59));
	});

	it('changes at midnight and not before', () => {
		expect(day(0, 0)).toBe(day(0, 23));
		expect(day(1, 0)).not.toBe(day(0, 23));
	});

	it('is a different length from the day before', () => {
		for (let n = 0; n < 60; n++) expect(mateIn(day(n))).not.toBe(mateIn(day(n + 1)));
	});
});
