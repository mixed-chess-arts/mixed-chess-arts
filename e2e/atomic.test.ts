import { expect, test, type Page } from '@playwright/test';

const status = (page: Page) => page.getByRole('status');
const pieces = (page: Page) => page.locator('cg-board piece:not(.fading)');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

async function open(page: Page) {
	await page.goto('/play/atomic/friend');
	await expect(pieces(page)).toHaveCount(32);
}

/** The middle of a square on screen. */
async function at(page: Page, square: string, flipped = false) {
	const box = (await page.locator('cg-board').boundingBox())!;
	const size = box.width / 8;
	let x = 'abcdefgh'.indexOf(square[0]);
	let y = 8 - Number(square[1]);
	if (flipped) [x, y] = [7 - x, 7 - y];
	return { x: box.x + (x + 0.5) * size, y: box.y + (y + 0.5) * size };
}

async function tap(page: Page, square: string, flipped = false) {
	const { x, y } = await at(page, square, flipped);
	await page.touchscreen.tap(x, y);
}

/** Taps out moves such as `g1f3`, checking that the turn passes after each one. */
async function play(page: Page, moves: string, first: 'White' | 'Black' = 'White') {
	let mover = first;
	for (const move of moves.split(' ')) {
		await expect(status(page)).toContainText(`${mover} to move.`);
		await tap(page, move.slice(0, 2));
		await expect(page.locator('cg-board square.selected')).toHaveCount(1);
		await tap(page, move.slice(2, 4));
		await expect(status(page)).not.toContainText(`${mover} to move.`);
		mover = mover === 'White' ? 'Black' : 'White';
		await settled(page);
	}
}

/** Waits for pieces to stop sliding and blasts to clear the board. */
async function settled(page: Page) {
	await page.waitForTimeout(250);
	await expect(page.locator('cg-board piece.anim, cg-board piece.fading')).toHaveCount(0);
}

test.beforeEach(({ page }) => {
	page.on('pageerror', (error) => {
		throw error;
	});
});

test('a full game by touch, won by exploding the king', async ({ page }) => {
	await open(page);
	await play(page, 'g1f3 d7d5 f3e5 a7a6 e5f7');

	await expect(status(page)).toContainText('White wins.');
	await expect(status(page)).toContainText('The black king exploded.');
	// Gone: the knight, the f7 pawn, and the king, bishop and knight beside it.
	await expect(pieces(page)).toHaveCount(27);
	await expect(page.locator('svg.blast')).toBeVisible();

	await tap(page, 'e2');
	await expect(page.locator('cg-board square.selected')).toHaveCount(0);

	await button(page, 'New game').tap();
	await expect(status(page)).toContainText('White to move.');
	await expect(pieces(page)).toHaveCount(32);
	await expect(page.locator('svg.blast')).toHaveCount(0);
});

test('fits a 360 px phone, with big enough touch targets', async ({ page }) => {
	await open(page);
	const box = (await page.locator('cg-board').boundingBox())!;
	expect(box.width / 8).toBeGreaterThanOrEqual(44);
	for (const each of await page.locator('.buttons button').all()) {
		expect((await each.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	}
	await tap(page, 'h2'); // its ring pokes past the edge
	expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
});

test('an illegal move does nothing', async ({ page }) => {
	await open(page);
	await tap(page, 'e2');
	await tap(page, 'e5');
	await expect(status(page)).toContainText('White to move.');
	await expect(button(page, 'Undo')).toBeDisabled();
});

test('promotion asks which piece, and can be cancelled', async ({ page }) => {
	await open(page);
	await play(page, 'b1c3 h7h6 c3b5 h6h5 b5a7 h5h4 a2a4 g7g6 a4a5 g6g5 a5a6 g5g4 a6a7 f7f6');

	await tap(page, 'a7');
	await tap(page, 'a8');
	await expect(page.getByRole('dialog')).toBeVisible();
	await expect(button(page, 'queen')).toBeFocused();
	const tops = await page.locator('.choices button').evaluateAll((all) => all.map((each) => each.getBoundingClientRect().top));
	expect(new Set(tops).size, 'all four fit on one row').toBe(1);
	await button(page, 'Cancel').tap();
	await settled(page);
	await expect(status(page)).toContainText('White to move.');
	await expect(page.locator('[data-square=a7]')).toHaveAccessibleName('a7, white pawn');

	await tap(page, 'a7');
	await tap(page, 'a8');
	await button(page, 'knight').tap();
	await expect(status(page)).toContainText('Black to move.');
	await expect(page.locator('[data-square=a8]')).toHaveAccessibleName('a8, white knight, just moved');
	await expect(page.locator('cg-board piece.white.n-piece')).toHaveCount(2);
});

test('undo brings back everything that exploded', async ({ page }) => {
	await open(page);
	await play(page, 'b1c3 h7h6 c3b5 h6h5 b5a7');
	await expect(pieces(page)).toHaveCount(28);
	await button(page, 'Undo').tap();
	await settled(page);
	await expect(pieces(page)).toHaveCount(32);
	await expect(status(page)).toContainText('White to move.');
	await expect(page.locator('svg.blast')).toHaveCount(0);
});

test('a flipped board still plays the right squares', async ({ page }) => {
	await open(page);
	await button(page, 'Flip board').tap();
	await tap(page, 'e2', true);
	await tap(page, 'e4', true);
	await expect(status(page)).toContainText('Black to move.');
	await expect(page.locator('[data-square=e4]')).toHaveAccessibleName('e4, white pawn, just moved');
});

test('new game asks first when a game is under way', async ({ page }) => {
	await open(page);
	await play(page, 'e2e4');
	page.once('dialog', (dialog) => dialog.dismiss());
	await button(page, 'New game').tap();
	await expect(status(page)).toContainText('Black to move.');
	page.once('dialog', (dialog) => dialog.accept());
	await button(page, 'New game').tap();
	await expect(status(page)).toContainText('White to move.');
});

test('the same position three times is a draw', async ({ page }) => {
	await open(page);
	await play(page, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');
	await expect(status(page)).toContainText('Draw.');
	await expect(status(page)).toContainText('three times');
});

test('works with only a keyboard', async ({ page }) => {
	await open(page);
	// Past the skip link, the logo and the menu button.
	for (let i = 0; i < 4; i++) await page.keyboard.press('Tab');
	await expect(page.locator('[data-square=e2]')).toBeFocused();
	await page.keyboard.press('Enter');
	await expect(page.locator('[data-square=e4]')).toHaveAccessibleName('e4, empty, can move here');
	await page.keyboard.press('Escape');
	await expect(page.locator('[data-square=e4]')).toHaveAccessibleName('e4, empty');
	await page.keyboard.press('Enter');
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('ArrowUp');
	await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('Black to move.');
	await expect(page.locator('[data-square=e4]')).toBeFocused();
	await expect(page.locator('[data-square=e4]')).toHaveAccessibleName('e4, white pawn, just moved');
});

test('pieces can be dragged', async ({ page }) => {
	await open(page);
	const from = await at(page, 'e2');
	const to = await at(page, 'e4');
	await page.mouse.move(from.x, from.y);
	await page.mouse.down();
	await page.mouse.move(to.x, to.y, { steps: 5 });
	await page.mouse.up();
	await expect(status(page)).toContainText('Black to move.');
});

test('explosions still work with animations turned off', async ({ page }) => {
	await page.emulateMedia({ reducedMotion: 'reduce' });
	await open(page);
	await play(page, 'g1f3 d7d5 f3e5 a7a6 e5f7');
	await expect(status(page)).toContainText('White wins.');
	await expect(pieces(page)).toHaveCount(27);
});

test('says so when the rules cannot load, and can try again', async ({ page }) => {
	await page.route('**/*.wasm', (route) => route.abort());
	await page.goto('/play/atomic/friend');
	await expect(status(page)).toContainText('The board did not load.');
	await page.unroute('**/*.wasm');
	await button(page, 'Try again').tap();
	await expect(pieces(page)).toHaveCount(32);
});
