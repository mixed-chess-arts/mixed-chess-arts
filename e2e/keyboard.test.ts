import { expect, test, type Page } from '@playwright/test';

/** Played with keys alone, as someone who can't use a mouse or can't see the board would. */
test.use({ viewport: { width: 1360, height: 800 }, isMobile: false, hasTouch: false });

const status = (page: Page) => page.getByRole('status');
const spoken = (page: Page) => page.locator('.squares ~ [aria-live]');
const focused = (page: Page) => page.locator(':focus');

async function open(page: Page, path: string) {
	await page.goto(path);
	await expect(page.locator('cg-board piece').first()).toBeVisible();
}

async function tabTo(page: Page, selector: string) {
	for (let i = 0; i < 40; i++) {
		if (await page.evaluate((s) => !!document.activeElement?.matches(s), selector)) return;
		await page.keyboard.press('Tab');
	}
	throw new Error(`The Tab key never reached ${selector}`);
}

/** Uses only the arrow keys, from whichever square has the focus. */
async function arrowTo(page: Page, square: string) {
	const from = (await focused(page).getAttribute('data-square'))!;
	const across = square.charCodeAt(0) - from.charCodeAt(0);
	const up = Number(square.slice(1)) - Number(from.slice(1));
	for (let i = 0; i < Math.abs(across); i++) await page.keyboard.press(across > 0 ? 'ArrowRight' : 'ArrowLeft');
	for (let i = 0; i < Math.abs(up); i++) await page.keyboard.press(up > 0 ? 'ArrowUp' : 'ArrowDown');
	await expect(focused(page)).toHaveAttribute('data-square', square);
}

async function play(page: Page, uci: string) {
	const [from, to] = uci.match(/[a-i]\d+/g)!;
	await arrowTo(page, from);
	await page.keyboard.press('Enter');
	await expect(spoken(page)).toContainText('Holding the');
	const before = await status(page).textContent();
	await arrowTo(page, to);
	await page.keyboard.press('Enter');
	// Either the move is said, or a window asks about promotion.
	await expect.poll(async () => (await status(page).textContent()) !== before || (await page.getByRole('dialog').isVisible())).toBe(true);
}

test('a whole atomic game with keys alone, and every move is said', async ({ page }) => {
	await open(page, '/play/atomic/friend');
	await tabTo(page, '[data-square]');
	await expect(page.getByText('Arrow keys move around the board.')).toBeVisible();

	await arrowTo(page, 'g1');
	await page.keyboard.press('Enter');
	await expect(spoken(page)).toHaveText('Holding the knight on g1. It can go to f3, h3.');
	await page.keyboard.press('Escape');
	await expect(spoken(page)).toHaveText('Put down.');
	await arrowTo(page, 'e4');
	await page.keyboard.press('Enter');
	await expect(spoken(page)).toHaveText('There is no piece here.');
	await arrowTo(page, 'e7');
	await page.keyboard.press('Enter');
	await expect(spoken(page)).toHaveText('That piece can’t move now.');

	await play(page, 'g1f3');
	await expect(status(page)).toHaveText(/White knight, g1 to f3\.\s+Black to move\./);
	await expect(focused(page)).toHaveAccessibleName('f3, white knight, just moved');
	await play(page, 'a7a6');
	await expect(status(page)).toHaveText(/Black pawn, a7 to a6\.\s+White to move\./);
	await play(page, 'f3e5');
	await play(page, 'a6a5');
	await play(page, 'e5f7');
	await expect(status(page)).toContainText('White knight on e5 takes pawn on f7. They explode, and so do');
	await expect(status(page)).toContainText('black king on e8');
	await expect(status(page)).toContainText('White wins. The black king exploded.');
	await expect(focused(page)).toHaveAttribute('data-square', 'f7');
});

test('the computer’s move is said, and buttons keep the focus', async ({ page }) => {
	await open(page, '/play/atomic');
	await tabTo(page, '[data-square]');
	await play(page, 'e2e4');
	await expect(status(page)).toHaveText(/Black \w+( on|,) .+\.\s+Your move\./, { timeout: 10_000 });

	const undo = page.getByRole('button', { name: 'Undo' });
	await undo.focus();
	await page.keyboard.press('Enter');
	await expect(status(page)).toHaveText(/Move taken back\.\s+Your move\./);
	await expect(undo).toBeFocused();
	await expect(undo).toBeDisabled();

	await page.locator('[data-square=d2]').focus();
	await play(page, 'd2d4');
	await expect(status(page)).toContainText('Your move.', { timeout: 10_000 });
	page.on('dialog', (dialog) => dialog.accept());
	const again = page.getByRole('button', { name: 'New game' });
	await again.focus();
	await page.keyboard.press('Enter');
	await expect(status(page)).toHaveText(/New game\.\s+Your move\./);
	await expect(again).toBeFocused();
});

test('check is said', async ({ page }) => {
	await open(page, '/play/chess/friend');
	await tabTo(page, '[data-square]');
	for (const uci of ['e2e4', 'f7f6', 'd1h5']) await play(page, uci);
	await expect(status(page)).toHaveText(/White queen, d1 to h5\.\s+Black to move\.\s+Check\./);
	await expect(page.locator('[data-square=e8]')).toHaveAccessibleName('e8, black king, in check');
});

test('shogi: captured pieces, drops and promotion are said', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	await tabTo(page, '[data-square]');
	for (const uci of ['c3c4', 'g7g6', 'b2h8']) await play(page, uci);
	await expect(focused(page)).toHaveText('Promote');
	await page.keyboard.press('Escape');
	await expect(focused(page)).toHaveAttribute('data-square', 'h8');
	await play(page, 'b2h8');
	await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('White bishop on b2 takes bishop on h8. It becomes a dragon horse.');
	await expect(focused(page)).toHaveAttribute('data-square', 'h8');
	await play(page, 'g9h8');
	await page.locator('[data-hand=b]:enabled').focus();
	await page.keyboard.press('Enter');
	await expect(spoken(page)).toHaveText(/^Holding the captured bishop\. It can go to \d+ places\.$/);
	await arrowTo(page, 'e5');
	await expect(focused(page)).toHaveAccessibleName('e5, empty, can move here');
	await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('White drops a bishop on e5.');
});

test('the puzzle buttons keep the focus, and the answer is said', async ({ page }) => {
	await open(page, '/puzzle');
	const hint = page.getByRole('button', { name: 'Hint' });
	await expect(hint).toBeEnabled({ timeout: 5000 });
	await hint.focus();
	await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('Move the');
	await expect(hint).toBeFocused();
	const answer = page.getByRole('button', { name: 'Show the answer' });
	await answer.focus();
	await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('That was the answer.', { timeout: 10_000 });
	await expect(status(page)).toHaveText(/^(White|Black) .+\. Checkmate\./);
	await expect(answer).toBeFocused();
	const again = page.getByRole('button', { name: 'Try again' });
	await again.focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('button', { name: 'Hint' })).toBeFocused();
});
