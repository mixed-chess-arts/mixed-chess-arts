/**
 * Opens the live site and solves today's puzzle, or the one for DATE. Run by GitHub: see .github/workflows/.
 *   npx playwright test -c live
 */
import { expect, test } from '@playwright/test';
import { open, solve } from '../e2e/solve.ts';
import { puzzleFor } from '../src/lib/puzzles/index.ts';

const date = process.env.DATE;

// The first and last places to reach each day, so this covers every visitor's date.
for (const timezoneId of date ? ['UTC'] : ['Pacific/Kiritimati', 'Pacific/Pago_Pago']) {
	test.describe(timezoneId, () => {
		test.use({ timezoneId });
		test(date ? `the puzzle for ${date} can be solved` : 'today’s puzzle can be solved', async ({ page }) => {
			// Swedish dates are written 2027-01-31.
			const today = date ?? new Date().toLocaleDateString('sv-SE', { timeZone: timezoneId });
			const puzzle = puzzleFor(new Date(`${today}T12:00`));
			console.log(`${timezoneId}, ${today}: ${puzzle.id}, ${puzzle.variant}`);
			if (date) expect(puzzle.date).toBe(date);
			await open(page, date ? new Date(`${date}T12:00Z`) : undefined);
			await solve(page, puzzle);
		});
	});
}
