/** Opens the puzzle page and solves a puzzle. Used on the built site here, and on the live site by live/puzzle.test.ts. */
import { expect, type Page } from '@playwright/test';
import type { Puzzle } from '../src/lib/puzzles/index.ts';
import { en } from '../src/lib/text/en.ts';

export const status = (page: Page) => page.getByRole('status');
export const square = (page: Page, name: string) => page.locator(`[data-square=${name}]`);

/** With a date, the page believes it is then. Without one, it uses the real clock. */
export async function open(page: Page, date?: Date) {
	if (date) await page.clock.setFixedTime(date);
	await page.goto('/puzzle');
	await expect(status(page)).toContainText('then tap where it goes.');
	await page.waitForTimeout(300); // for the first move to finish sliding
}

/** Plays any move by keyboard: drops, rank 10 and promotion too. */
async function press(page: Page, uci: string) {
	const [, drop, from, to, promotion] = /^(?:([A-Z])@|([a-i]\d+))([a-i]\d+)([a-z+]?)$/.exec(uci)!;
	for (const target of [drop ? page.locator(`.hand button[data-hand=${drop.toLowerCase()}]:enabled`) : square(page, from), square(page, to)]) {
		await target.focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(150);
	}
	const choice = page.getByRole('dialog');
	if (!(await choice.isVisible())) return;
	const { yes, no } = en.board.promoteOr;
	await choice.getByRole('button', { name: promotion === '+' ? yes : promotion ? en.pieces.chess[promotion as 'q'] : no, exact: true }).click();
}

/** Plays the whole answer. Only the right puzzle can end in "Solved first try". */
export async function solve(page: Page, puzzle: Puzzle) {
	await expect(page.locator('.goal strong')).toHaveText(en.variants[puzzle.variant]);
	for (let i = 0; i < puzzle.solution.length; i += 2) {
		await press(page, puzzle.solution[i]);
		if (i < puzzle.solution.length - 2) await expect(status(page), puzzle.id).toContainText('What now?');
	}
	await expect(status(page), puzzle.id).toContainText('Solved first try.');
}
