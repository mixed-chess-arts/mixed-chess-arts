import { expect, test, type Page } from '@playwright/test';

const status = (page: Page) => page.getByRole('status');
const pieces = (page: Page) => page.locator('cg-board piece:not(.fading)');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const square = (page: Page, name: string) => page.locator(`[data-square=${name}]`);

async function tap(page: Page, name: string, flipped = false) {
	const board = page.locator('cg-board');
	await board.evaluate((element) => element.scrollIntoView({ block: 'center' }));
	const box = (await board.boundingBox())!;
	let [x, y] = ['abcdefgh'.indexOf(name[0]), 8 - Number(name[1])];
	if (flipped) [x, y] = [7 - x, 7 - y];
	await page.touchscreen.tap(box.x + ((x + 0.5) * box.width) / 8, box.y + ((y + 0.5) * box.width) / 8);
}

async function move(page: Page, uci: string, flipped = false) {
	await tap(page, uci.slice(0, 2), flipped);
	await expect(page.locator('cg-board square.selected')).toHaveCount(1);
	await tap(page, uci.slice(2), flipped);
}

/** Waits for the computer's turn to begin and end. */
async function reply(page: Page, result = /Your move\./) {
	await expect(status(page)).toContainText(/is thinking|Getting the computer ready/);
	await expect(status(page)).toContainText(result, { timeout: 10_000 });
	await page.waitForTimeout(300); // for the pieces to stop sliding
}

async function open(page: Page) {
	await page.goto('/play/atomic');
	await expect(pieces(page)).toHaveCount(32);
	await expect(status(page)).toContainText('Your move.');
}

function engineRequests(page: Page): string[] {
	const seen: string[] = [];
	page.on('request', (request) => /stockfish/.test(request.url()) && seen.push(request.url()));
	return seen;
}

test.beforeEach(async ({ page, context }) => {
	page.on('pageerror', (error) => {
		throw error;
	});
	await context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'video' }));
});

test('starts on level 1, and loads the engine only once you move', async ({ page }) => {
	const seen = engineRequests(page);
	await open(page);
	await expect(page.getByRole('radio', { name: '1' })).toBeChecked();
	expect(seen).toEqual([]);
	await move(page, 'e2e4');
	await reply(page);
	expect(seen.length).toBeGreaterThan(0);
	await expect(button(page, 'Undo')).toBeEnabled();
});

test('level 1 can be beaten', async ({ page }) => {
	await page.addInitScript(() => (Math.random = () => 0)); // it plays the same game every time
	await open(page);
	for (const uci of ['g1f3', 'f3e5']) {
		await move(page, uci);
		await reply(page);
	}
	await move(page, 'e5f7');
	await expect(status(page)).toContainText('You win.');
});

test('level 5 punishes a mistake', async ({ page }) => {
	await open(page);
	await page.getByRole('radio', { name: '5' }).check();
	await expect(page.getByText('Very hard to beat.')).toBeVisible();
	await button(page, 'Play Black').tap();
	await reply(page);
	// Shuffle the rook's pawn and do nothing useful. Full strength wins quickly.
	for (const uci of ['a7a6', 'a6a5', 'a5a4', 'h7h6', 'h6h5', 'h5h4']) {
		if (/You lose/.test(await status(page).innerText())) break;
		await move(page, uci, true);
		await reply(page, /Your move\.|You lose\./);
	}
	await expect(status(page)).toContainText('You lose.');
});

test('playing Black turns the board and lets the computer start', async ({ page }) => {
	await open(page);
	await button(page, 'Play Black').tap();
	await reply(page);
	await expect(button(page, 'Undo')).toBeDisabled(); // you have not moved yet
	await move(page, 'a7a6', true);
	await expect(square(page, 'a6')).toHaveAccessibleName('a6, black pawn, just moved');
	await reply(page);
	await button(page, 'Undo').tap();
	await expect(square(page, 'a7')).toHaveAccessibleName('a7, black pawn');
	await expect(status(page)).toContainText('Your move.');
	await expect(button(page, 'Undo')).toBeDisabled();
	await button(page, 'Play White').tap();
	await expect(status(page)).toContainText('Your move.');
	await expect(pieces(page)).toHaveCount(32);
});

test('undo while it is thinking cancels its reply', async ({ page }) => {
	await open(page);
	await page.getByRole('radio', { name: '5' }).check();
	await move(page, 'e2e4');
	await expect(status(page)).toContainText('Black is thinking.');
	await button(page, 'Undo').tap();
	await page.waitForTimeout(1800);
	await expect(button(page, 'Undo')).toBeDisabled();
	await move(page, 'd2d4');
	await reply(page);
	await expect(square(page, 'd4')).toHaveAccessibleName('d4, white pawn');
	await expect(square(page, 'e2')).toHaveAccessibleName('e2, white pawn');
});

test('says so when the engine cannot load, and can try again', async ({ page }) => {
	await page.route('**/stockfish*.wasm', (route) => route.abort());
	await open(page);
	await move(page, 'e2e4');
	await expect(status(page)).toContainText('The computer could not reply.');
	await page.unroute('**/stockfish*.wasm');
	await button(page, 'Try again').tap();
	await reply(page);
	await expect(square(page, 'e4')).toHaveAccessibleName('e4, white pawn');
});

test('levels work with the keyboard and are big enough to tap', async ({ page }) => {
	await open(page);
	for (const box of await page.locator('.levels label').all()) {
		const { width, height } = (await box.boundingBox())!;
		expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
	}
	await page.getByRole('radio', { name: '1' }).focus();
	await page.keyboard.press('ArrowRight');
	await expect(page.getByRole('radio', { name: '2' })).toBeChecked();
});

test('only play pages get the engine headers, and other pages never load the engine', async ({ page }) => {
	const seen = engineRequests(page);
	const isolated = () => page.evaluate(() => crossOriginIsolated);
	await page.goto('/');
	await expect(pieces(page)).toHaveCount(32);
	expect(await isolated()).toBe(false);
	await page.getByRole('link', { name: 'How atomic works' }).tap();
	await expect(page).toHaveURL('/atomic');
	expect(await isolated()).toBe(false);
	await page.getByRole('link', { name: 'Play the computer' }).first().tap();
	await expect(status(page)).toContainText('Your move.');
	expect(await isolated()).toBe(true);
	await page.getByRole('link', { name: 'How atomic works' }).tap();
	await page.getByRole('link', { name: /^Video: / }).click();
	await expect(page.frameLocator('iframe').getByText('video')).toBeVisible();
	expect(await isolated()).toBe(false);
	expect(seen).toEqual([]);
});
