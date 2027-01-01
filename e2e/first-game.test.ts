import { expect, test, type Page } from '@playwright/test';

const asksFor = (page: Page, ...languages: string[]) =>
	page.addInitScript((list) => Object.defineProperty(navigator, 'languages', { get: () => list }), languages);
const status = (page: Page) => page.getByRole('status');
const main = (page: Page) => page.getByRole('main');

/** Presses squares in turn. `@b` picks up a captured bishop. */
async function press(page: Page, squares: string) {
	for (const square of squares.split(' ')) {
		await page.locator(square.startsWith('@') ? `.hand button[data-hand=${square[1]}]:enabled` : `[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(150);
	}
}

interface Case {
	home: string;
	hint: string;
	first: string;
	/** After the reply, if the win takes two moves. */
	second?: string;
	reply?: string;
	win: string;
	next: string;
	full: string;
}
const cases: Case[] = [
	{ home: '/', hint: 'This is atomic.', first: 'c4 f7', win: 'You win.', next: 'antichess', full: 'atomic' },
	{ home: '/zh-hans', hint: '这是象棋', first: 'f8 f10', reply: '黑方应了一步', second: 'f5 f10', win: '你赢了', next: 'janggi', full: 'xiangqi' },
	{ home: '/zh-hant', hint: '這是象棋', first: 'f8 f10', reply: '黑方回了一步', second: 'f5 f10', win: '你贏了', next: 'janggi', full: 'xiangqi' },
	{ home: '/ja', hint: '3手詰め', first: '@b e8', reply: '黒が応じました', second: '@g d9', win: 'あなたの勝ちです', next: 'xiangqi', full: 'shogi' },
	{ home: '/ko', hint: '2수 안에 외통으로', first: 'c10 c8', reply: '흑이 응수했습니다', second: 'f6 f8', win: '당신이 이겼습니다', next: 'xiangqi', full: 'janggi' },
	{ home: '/vi', hint: 'Đây là cờ tướng', first: 'f8 f10', reply: 'Đen đã đáp lại', second: 'f5 f10', win: 'Bạn thắng', next: 'janggi', full: 'xiangqi' }
];
for (const { home, hint, first, reply, second, win, next, full } of cases) {
	test(`${home} opens on a win in ${full}, then suggests ${next}`, async ({ page }) => {
		const prefix = home === '/' ? '' : home;
		await page.goto(home);
		await expect(page.locator('cg-board piece').first()).toBeVisible();
		await expect(main(page)).toContainText(hint);
		await expect(main(page).locator(`a[href="${prefix}/play/${full}"]`)).toBeVisible();
		await expect(main(page).locator(`a[href="${prefix}/play/${next}"]`)).toHaveCount(0);

		await press(page, first);
		if (second) {
			await expect(status(page)).toContainText(reply!, { timeout: 4000 });
			await press(page, second);
		}
		await expect(status(page)).toContainText(win);
		await main(page).locator(`a[href="${prefix}/play/${next}"]`).tap();
		await expect(page).toHaveURL(`${prefix}/play/${next}`);
		await expect(page.locator('cg-board piece').first()).toBeVisible();
	});
}

test('someone in India gets chaturanga next', async ({ page }) => {
	await asksFor(page, 'en-IN', 'hi');
	await page.goto('/');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await press(page, 'c4 f7');
	await expect(status(page)).toContainText('You know this one. Now try one you don’t.');
	await expect(page.getByRole('link', { name: 'Play chaturanga' })).toHaveAttribute('href', '/play/chaturanga');
});

test('a wrong move is taken back, the hint points at the piece, and the answer can be shown', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await press(page, 'd2 d4');
	await expect(status(page)).toContainText('Not that one.');
	const button = (name: string) => page.getByRole('button', { name, exact: true });
	await expect(button('Hint')).toBeEnabled({ timeout: 4000 });
	await button('Hint').tap();
	await expect(status(page)).toContainText('Move the bishop on c4.');
	await expect(page.locator('svg.ring')).toBeVisible();
	await button('Show the answer').tap();
	await expect(status(page)).toContainText('That was the answer.');
	await expect(page.locator('svg.blast')).toBeVisible();
	await button('Try again').tap();
	await expect(status(page)).toContainText('Tap a white piece');
	await expect(page.locator('cg-board piece')).toHaveCount(32);
});

test('a hint names a captured piece to drop', async ({ page }) => {
	await page.goto('/ja');
	await page.getByRole('button', { name: 'ヒント' }).tap();
	await expect(status(page)).toContainText('持ち駒の角を打ちましょう。');
});

test('the home page never loads the engine', async ({ page }) => {
	const asked: string[] = [];
	page.on('request', (request) => asked.push(request.url()));
	await page.goto('/');
	await press(page, 'c4 f7');
	await expect(status(page)).toContainText('You win.');
	expect(asked.filter((url) => url.includes('stockfish'))).toEqual([]);
});

test('a full game asks once if you have played before, and sets the level', async ({ page }) => {
	const level = (n: number) => page.locator(`input[name=level][value="${n - 1}"]`);
	const ask = page.getByRole('group', { name: 'New to this, or have you played before?' });
	await page.goto('/play/shogi');
	await expect(level(1)).toBeChecked();
	await ask.getByRole('button', { name: 'Played before' }).tap();
	await expect(level(3)).toBeChecked();
	await expect(ask).toHaveCount(0);
	await page.reload();
	await expect(level(3)).toBeChecked();
	await expect(ask).toHaveCount(0);

	// Each variant asks for itself, and playing on without an answer is fine.
	await page.goto('/play/atomic');
	await expect(ask).toBeVisible();
	await ask.getByRole('button', { name: 'New to this' }).tap();
	await expect(level(1)).toBeChecked();
	await page.goto('/play/chess');
	await expect(ask).toBeVisible();
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await press(page, 'e2 e4');
	await expect(ask).toHaveCount(0);
	await page.goto('/play/chess/friend');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await expect(ask).toHaveCount(0);
});

test('a page that does not exist leads to the same game as the home page', async ({ page }) => {
	await page.goto('/ja/no-such-page');
	await main(page).getByRole('link', { name: '将棋で遊ぶ' }).tap();
	await expect(page).toHaveURL('/ja');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
});
