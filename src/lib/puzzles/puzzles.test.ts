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
	// A day can be missing only if the list once ran out. scripts/puzzles/days.test.ts checks that none are skipped otherwise.
	it('has at most one puzzle a day, in order', () => {
		for (let n = 1; n < puzzles.length; n++) expect(puzzles[n].date > puzzles[n - 1].date, puzzles[n].date).toBe(true);
	});

	it('goes round the variants once it has more than chess', () => {
		const from = puzzles.findIndex(({ variant }) => variant !== 'chess');
		for (let n = from; n < puzzles.length; n++) expect(puzzles[n].variant, puzzles[n].date).not.toBe(puzzles[n - 1].variant);
		expect(new Set(puzzles.slice(from, from + 7).map(({ variant }) => variant)).size).toBe(7);
	});
});

describe('the puzzle of the day', () => {
	const on = (date: string, list?: Puzzle[]) => puzzleFor(new Date(`${date}T12:00`), list);

	it('is the one with that date in the file', () => {
		for (const puzzle of puzzles) expect(on(puzzle.date)).toBe(puzzle);
	});

	it('changes at midnight and not before', () => {
		expect(puzzleFor(new Date(2027, 0, 5, 0, 0))).toBe(on('2027-01-05'));
		expect(puzzleFor(new Date(2027, 0, 5, 23, 59))).toBe(on('2027-01-05'));
		expect(puzzleFor(new Date(2027, 0, 6, 0, 0))).toBe(on('2027-01-06'));
	});

	describe('when a day has no puzzle', () => {
		const list = ['2027-01-01', '2027-01-02', '2027-01-03', '2027-01-10'].map((date) => ({ ...puzzles[0], id: date, date }));

		it('goes round the older ones, and never shows a later one', () => {
			const shown = ['04', '05', '06', '07', '08', '09', '10', '11'].map((day) => on(`2027-01-${day}`, list).date.slice(-2));
			expect(shown).toEqual(['01', '02', '03', '01', '02', '03', '10', '01']);
		});

		it('shows the same one after more are added', () => {
			expect(on('2027-01-05', list.slice(0, 3))).toBe(list[1]);
			expect(on('2027-01-05', list)).toBe(list[1]);
		});

		it('still has one years after the last, and before the first', () => {
			expect(puzzles).toContain(on('2039-07-01'));
			expect(on('2020-01-01')).toBe(puzzles[0]);
		});
	});
});
