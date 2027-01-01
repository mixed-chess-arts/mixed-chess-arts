import { expect, test, type Page } from '@playwright/test';

const games: [prefix: string, variant: string][] = [
	['/ja', 'shogi'], ['/ko', 'janggi'], ['/zh-hans', 'xiangqi'], ['/zh-hant', 'xiangqi'], ['/vi', 'xiangqi']
];
const style = (page: Page, value: 'symbols' | 'traditional') => page.locator(`input[name=pieces][value=${value}]`);

/** The picture of White's king, as the page draws it. */
const king = (page: Page) =>
	page.evaluate(() => {
		for (const each of document.querySelectorAll('[style*="--piece-K"]')) return getComputedStyle(each).getPropertyValue('--piece-K');
	});

for (const [prefix, own] of games) {
	test(`${prefix} has characters on its own ${own} pieces, and symbols on the others`, async ({ page }) => {
		for (const variant of ['xiangqi', 'janggi', 'shogi']) {
			await page.goto(`${prefix}/play/${variant}/friend`);
			await expect(page.locator('cg-board piece').first()).toBeVisible();
			await expect(style(page, variant === own ? 'traditional' : 'symbols')).toBeChecked();
		}
	});
}

test('English starts with symbols, and a switch is remembered for that variant only', async ({ page }) => {
	await page.goto('/shogi');
	await expect(style(page, 'symbols')).toBeChecked();
	const symbol = await king(page);
	await style(page, 'traditional').tap();
	await expect.poll(() => king(page)).not.toBe(symbol);
	const character = await king(page);

	await page.goto('/play/shogi/friend');
	await expect(style(page, 'traditional')).toBeChecked();
	await expect.poll(() => king(page)).toBe(character);
	await page.goto('/xiangqi');
	await expect(style(page, 'symbols')).toBeChecked();

	await page.goto('/shogi');
	await expect(style(page, 'traditional')).toBeChecked();
	await style(page, 'symbols').tap();
	await expect.poll(() => king(page)).toBe(symbol);
	await page.reload();
	await expect(style(page, 'symbols')).toBeChecked();
});

test('a promoted piece and the choice to promote use characters too', async ({ page }) => {
	await page.goto('/ja/play/shogi/friend');
	for (const square of 'c3 c4 g7 g6 b2 h8'.split(' ')) {
		await page.locator(`[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(150);
	}
	const pictures = await page.getByRole('dialog').locator('.piece').evaluateAll((all) => all.map((each) => getComputedStyle(each).backgroundImage));
	expect(pictures).toHaveLength(2);
	// Symbols are drawn with a detail line on top of the picture. Characters have none.
	for (const picture of pictures) expect(decodeURIComponent(picture)).not.toContain('stroke-width="2.4"');
});

test('boards without characters have no switch', async ({ page }) => {
	for (const variant of ['chess', 'chaturanga']) {
		await page.goto(`/play/${variant}/friend`);
		await expect(page.locator('cg-board piece').first()).toBeVisible();
		await expect(page.locator('input[name=pieces]')).toHaveCount(0);
	}
});
