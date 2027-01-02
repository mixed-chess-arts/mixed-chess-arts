import { expect, test, type Page } from '@playwright/test';
import { finishedIn } from './finished.ts';

/** Every square as it is read out, without where a chosen piece can go. */
const names = (squares: Element[]) => squares.map((square) => square.getAttribute('aria-label')!.replace(/, (can|selected).*/, '')).join();

async function press(page: Page, moves: string) {
	for (const move of moves.split(' ')) {
		const before = await page.locator('[data-square]').evaluateAll(names);
		for (const square of [move.slice(0, 2), move.slice(2)]) {
			await page.locator(`[data-square=${square}]`).focus();
			await page.keyboard.press('Enter');
		}
		// The board shows each move before the next one begins.
		await expect.poll(() => page.locator('[data-square]').evaluateAll(names)).not.toBe(before);
	}
}

test('a game on one screen is counted once, even if the last move is taken back', async ({ page }) => {
	const finished = await finishedIn(page);
	page.on('dialog', (dialog) => dialog.accept());
	await page.goto('/play/atomic/friend');
	// Without this, the first move would be compared with a page that has no board yet.
	await expect(page.locator('[data-square]')).toHaveCount(64);
	const knight = { variant: 'atomic', result: { winner: 'white', reason: 'king-exploded' }, you: null, from: 'friend' };
	await press(page, 'g1f3 a7a6 f3g5 a6a5');
	await page.waitForTimeout(200);
	expect(finished).toEqual([]);
	await press(page, 'g5f7');
	await expect.poll(() => finished).toEqual([knight]);
	await page.getByRole('button', { name: 'Undo', exact: true }).tap();
	await press(page, 'g5f7');
	await expect(page.getByRole('status')).toContainText('White wins');
	await page.getByRole('button', { name: 'New game', exact: true }).tap();
	await expect(page.getByRole('status')).toContainText('White to move.');
	await press(page, 'g1f3 a7a6 f3g5 a6a5 g5f7');
	await expect.poll(() => finished).toEqual([knight, knight]);
});
