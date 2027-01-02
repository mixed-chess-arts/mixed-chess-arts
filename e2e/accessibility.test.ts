import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const variants = ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'];
const pages = ['/', '/variants', '/puzzle', '/licences', '/privacy', '/terms', '/survival', '/analysis', '/g/new', '/g/some-id', '/night', '/night/host', '/night/some-id', '/night/some-id/host', '/no-such-page', ...variants.flatMap((id) => [`/${id}`, `/play/${id}`, `/play/${id}/friend`])];

test.beforeEach(({ context }) =>
	context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'video' }))
);

/** axe finds only some problems. e2e/keyboard.test.ts plays with keys alone, and people have to check the rest. */
async function check(page: Page) {
	const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
	expect(violations.map(({ id, help, nodes }) => `${id}: ${help}. ${nodes[0].html}`)).toEqual([]);
}

async function open(page: Page, path: string) {
	await page.goto(path);
	if (path === '/' || path === '/puzzle' || path.startsWith('/play')) await expect(page.locator('cg-board piece').first()).toBeVisible();
}

async function press(page: Page, squares: string) {
	for (const square of squares.split(' ')) {
		await page.locator(`[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(100);
	}
}

for (const path of pages) {
	test(`axe finds nothing wrong on ${path}, on a phone and a wide screen`, async ({ page }) => {
		await open(page, path);
		await expect(page.locator('h1')).toHaveCount(1);
		await check(page);
		await page.setViewportSize({ width: 1360, height: 800 });
		await check(page);
	});
}

test('axe finds nothing wrong during play', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	await press(page, 'c3 c4 g7 g6 b2');
	await check(page); // holding a piece
	await press(page, 'h8');
	await expect(page.getByRole('dialog')).toBeVisible();
	await check(page);
	await page.keyboard.press('Enter');
	await check(page); // with a captured piece
	await open(page, '/play/atomic/friend');
	await press(page, 'g1 f3 a7 a6 f3 e5 a6 a5 e5 f7');
	await expect(page.getByRole('status')).toContainText('White wins.');
	await check(page);
});

test('the first Tab reaches a link that skips the menu', async ({ page }) => {
	await open(page, '/play/atomic');
	await page.keyboard.press('Tab');
	const skip = page.getByRole('link', { name: 'Skip to the main part' });
	await expect(skip).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('main')).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(page.locator('[data-square]:focus')).toHaveCount(1);
});

test('the board fits on screen at 200% zoom on a laptop', async ({ page }) => {
	await page.setViewportSize({ width: 680, height: 400 });
	for (const path of ['/play/atomic', '/play/xiangqi', '/puzzle']) {
		await open(page, path);
		expect((await page.locator('cg-board').boundingBox())!.height).toBeLessThanOrEqual(400);
	}
});

test('high contrast mode still shows the symbol and the chosen level', async ({ page }) => {
	await page.emulateMedia({ forcedColors: 'active', colorScheme: 'dark' });
	await open(page, '/play/xiangqi');
	const background = (selector: string) => page.locator(selector).first().evaluate((each) => getComputedStyle(each).backgroundColor);
	expect(await background('h1 img')).toBe('rgb(255, 255, 255)');
	expect(await background('input:checked + span')).not.toBe(await background('input:not(:checked) + span'));
});
