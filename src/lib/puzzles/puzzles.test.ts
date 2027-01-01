import { describe, expect, it } from 'vitest';
import approved from '../../../puzzles/approved.json' with { type: 'json' };
import { withGame } from '#lib/rules/testing.ts';
import { endsInMate, mateIn, puzzleFor, puzzles, type Puzzle } from './index.ts';

const spare = approved as unknown as Puzzle[];
const all = [...puzzles, ...spare];

describe('every puzzle', () => {
	it('is there once', () => expect(new Set(all.map(({ id }) => id)).size).toBe(all.length));

	it.each(all)('$id is legal, and the solver wins at the very end', (puzzle) => {
		const { variant, position, solution } = puzzle;
		const solver = position.split(' ')[1] === 'w' ? 'white' : 'black';
		withGame(variant, position, (game) => {
			for (const uci of solution) {
				expect(game.status().over).toBe(false);
				expect(game.play(uci), uci).toBe(true);
			}
			const status = game.status();
			expect(status).toMatchObject({ over: true, winner: solver });
			if (endsInMate(puzzle)) expect(status).toMatchObject({ reason: 'checkmate' });
		});
		expect([1, 2, 3]).toContain(mateIn(puzzle));
	});

	it.each(all)('$id: the set-up move leads to the starting position', ({ variant, position, setup }) => {
		withGame(variant, setup!.position, (game) => {
			expect(game.play(setup!.move)).toBe(true);
			expect(game.fen()).toBe(position);
		});
	});

	it('has exactly the fields its README promises', () => {
		for (const puzzle of all) {
			const optional = ['difficulty', 'quiet'].filter((field) => field in puzzle);
			const date = puzzles.includes(puzzle) ? ['date'] : [];
			expect(Object.keys(puzzle)).toEqual(['id', 'variant', ...date, 'position', 'solution', ...optional, 'source', 'setup']);
			expect(puzzle.source).toMatch(/^(https:\/\/|self-play$)/);
		}
	});

	it('says so when a shogi answer has a move that is not check', () => {
		for (const { variant, position, solution, quiet } of all.filter((puzzle) => puzzle.variant === 'shogi')) {
			withGame(variant, position, (game) => {
				const checks = solution.map((uci) => (game.play(uci), game.status().check)).filter((_, n) => n % 2 === 0);
				expect(quiet ?? false).toBe(checks.includes(false));
			});
		}
	});
});

describe('the schedule', () => {
	it('has one puzzle for every day, in order', () => {
		const start = Date.parse(puzzles[0].date);
		puzzles.forEach(({ date }, n) => expect(date).toBe(new Date(start + n * 86_400_000).toISOString().slice(0, 10)));
	});

	it('goes round the variants once it has more than chess', () => {
		const from = puzzles.findIndex(({ variant }) => variant !== 'chess');
		for (let n = from; n < puzzles.length; n++) expect(puzzles[n].variant, puzzles[n].date).not.toBe(puzzles[n - 1].variant);
		expect(new Set(puzzles.slice(from, from + 7).map(({ variant }) => variant)).size).toBe(7);
	});
});

describe('the puzzle for a day', () => {
	const count = puzzles.length;
	const day = (n: number, hour = 12) => puzzleFor(new Date(2026, 11, 31 + n, hour));

	it('is different every day, then starts again', () => {
		expect(new Set(Array.from({ length: count }, (_, n) => day(n).id)).size).toBe(count);
		expect(day(count)).toBe(day(0));
	});

	it('is the one with that date in the file', () => {
		for (const puzzle of puzzles) expect(puzzleFor(new Date(`${puzzle.date}T12:00`))).toBe(puzzle);
	});

	it('still works before the first date', () => {
		expect(day(-1)).toBe(day(count - 1));
	});

	it('changes at midnight and not before', () => {
		expect(day(0, 0)).toBe(day(0, 23));
		expect(day(1, 0)).not.toBe(day(0, 23));
	});
});
