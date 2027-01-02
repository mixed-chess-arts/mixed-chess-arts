import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { overflowing } from './layout.ts';

/** Update this when a language goes live. */
const languages = [
	{ prefix: '/zh-hans', tag: 'zh-Hans', isNew: '这份翻译是新的。' },
	{ prefix: '/zh-hant', tag: 'zh-Hant', isNew: '這份翻譯是新的。' },
	{ prefix: '/ja', tag: 'ja', isNew: 'この翻訳は新しいものです。' },
	{ prefix: '/ko', tag: 'ko', isNew: '새로 만든 번역입니다.' },
	{ prefix: '/vi', tag: 'vi', isNew: 'Bản dịch này còn mới.' }
];

const variants = ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'];
const paths = ['', '/variants', '/puzzle', '/licences', '/privacy', '/terms', '/survival', '/analysis', '/g/new', '/g/some-id', '/you', '/passport', '/no-such-page', ...variants.flatMap((id) => [`/${id}`, `/play/${id}`, `/play/${id}/friend`])];

test.beforeEach(({ context }) =>
	context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '' }))
);

async function open(page: Page, path: string, hasBoard: boolean) {
	await page.goto(path);
	if (hasBoard) await expect(page.locator('cg-board piece').first()).toBeVisible();
}

/**
 * English words on screen or for screen readers, apart from names that stay in English. Vietnamese uses
 * our letters, so there it finds words that no Vietnamese syllable could spell, such as "and" or "play".
 */
const english = (page: Page) =>
	page.evaluate(() => {
		const same = 'script, style, [translate=no], [lang]:not(html)';
		const texts: (string | null)[] = [document.title];
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (walker.nextNode()) if (!walker.currentNode.parentElement!.closest(same)) texts.push(walker.currentNode.textContent);
		for (const name of ['aria-label', 'alt', 'title']) {
			for (const each of document.querySelectorAll(`[${name}]`)) if (!each.closest(same)) texts.push(each.getAttribute(name));
		}
		for (const each of document.querySelectorAll('meta[name=description], meta[property^="og:"]:is([property$=title], [property$=description], [property$=alt])')) {
			texts.push(each.getAttribute('content'));
		}
		const names = /Mixed Chess Arts|Google API Services User Data Policy|YouTube API Services|Limited Use|Do Not Track|Global Privacy Control|finished:atomic|reached:2|[\w.-]+\.workers\.dev|[\w.-]+@proton\.me|Proton|YouTube|TikTok|GitHub|Google|Cloudflare|Buffer|Cookie|Issue|Discord|Lichess|PyChess|GNU Affero|SIL Open Font License|GPL|MIT|CC0|Esc|Enter|Home|End/g;
		if (document.documentElement.lang !== 'vi') return texts.filter((text) => /[a-z]{3}/i.test((text ?? '').replace(names, '')));
		const borrowed = /Saturanga|email|cookie|web|Janggi|Shogi|bikjang|Video|Menu/gi;
		const syllable = /^(ngh?|[cgknpt]h|gi|qu|tr|[bcdghklmnprstvx])?[aeiouy]{1,3}(ch|n[gh]|[cmnpt])?$/;
		const plain = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/gi, 'd').toLowerCase();
		return texts.filter((text) => {
			const words = plain((text ?? '').replace(names, '').replace(borrowed, '')).match(/[a-z]{3,}/g) ?? [];
			return words.some((word) => !syllable.test(word));
		});
	});

for (const { prefix, tag, isNew } of languages) {
	for (const path of paths) {
		test(`${prefix}${path} has no English, fits a phone, and says it is new`, async ({ page }) => {
			await open(page, prefix + path, path === '' || path === '/puzzle' || path.startsWith('/play'));
			await expect(page.locator('html')).toHaveAttribute('lang', tag);
			await expect(page.getByRole('contentinfo').getByText(isNew)).toBeVisible();
			expect(await english(page)).toEqual([]);
			expect(await overflowing(page)).toEqual([]);
			const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
			expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
		});
	}
}

async function press(page: Page, squares: string) {
	for (const square of squares.split(' ')) {
		await page.locator(`[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(150);
	}
}

test('Chinese games are spoken in Chinese, with each side’s own names', async ({ page }) => {
	const status = page.getByRole('status');
	await open(page, '/zh-hans/play/xiangqi/friend', true);
	await expect(page.locator('[data-square=e1]')).toHaveAccessibleName('e1，白方帅');
	await expect(page.locator('[data-square=e10]')).toHaveAccessibleName('e10，黑方将');
	await press(page, 'e4 e5 e7 e6');
	await expect(status).toHaveText(/黑方卒，e7 到 e6。\s*轮到白方走。/);
	await press(page, 'e5 e6');
	await expect(status).toContainText('白方兵从 e5 吃 e6 的卒。');

	await open(page, '/zh-hans/play/atomic/friend', true);
	await press(page, 'g1 f3 a7 a6 f3 e5 a6 a5 e5 f7');
	await expect(status).toContainText('它们爆炸了，一起炸掉的还有');
	await expect(status).toContainText('白方获胜。');
	await expect(status).toContainText('黑方的王被炸掉了。');

	await open(page, '/zh-hans/play/shogi/friend', true);
	await press(page, 'c3 c4 g7 g6 b2 h8');
	await expect(page.getByRole('dialog')).toHaveAccessibleName('要升变吗？');
	await page.keyboard.press('Enter');
	await expect(status).toContainText('变成龙马。');
	expect(await english(page)).toEqual([]);
});

test('Traditional Chinese games use Taiwan’s own names', async ({ page }) => {
	const status = page.getByRole('status');
	await open(page, '/zh-hant/play/xiangqi/friend', true);
	await expect(page.locator('[data-square=e1]')).toHaveAccessibleName('e1，白方帥');
	await expect(page.locator('[data-square=a1]')).toHaveAccessibleName('a1，白方俥');
	await press(page, 'e4 e5 e7 e6 e5 e6');
	await expect(status).toContainText('白方兵從 e5 吃 e6 的卒。');

	await open(page, '/zh-hant/play/atomic/friend', true);
	await press(page, 'g1 f3 a7 a6 f3 e5 a6 a5 e5 f7');
	await expect(status).toContainText('黑方的國王被炸掉了。');
	expect(await english(page)).toEqual([]);
});

test('Japanese games are spoken in Japanese, with shogi’s own word for check', async ({ page }) => {
	const status = page.getByRole('status');
	await open(page, '/ja/play/shogi/friend', true);
	await press(page, 'c3 c4 g7 g6 b2 h8');
	await expect(page.getByRole('dialog')).toHaveAccessibleName('成りますか？');
	await page.keyboard.press('Enter');
	await expect(status).toContainText('馬になりました。');

	await open(page, '/ja/play/chess/friend', true);
	await press(page, 'f2 f3 e7 e5 g2 g4 d8 h4');
	await expect(status).toContainText('チェックメイトです。');
	await expect(status).toContainText('黒の勝ちです。');
	expect(await english(page)).toEqual([]);
});

test('Korean games use the right particles, and janggi’s own words', async ({ page }) => {
	const status = page.getByRole('status');
	await open(page, '/ko/play/janggi/friend', true);
	await expect(page.locator('[data-square=e2]')).toHaveAccessibleName('e2, 백 초 왕');
	await page.getByRole('button', { name: '한수쉼' }).tap();
	await expect(status).toContainText('백이 한 수 쉬었습니다.');

	await open(page, '/ko/play/atomic/friend', true);
	await press(page, 'g1 f3 a7 a6 f3 e5 a6 a5 e5 f7');
	await expect(status).toContainText('e5의 백 나이트가 f7의 폰을 잡았습니다.');
	await expect(status).toContainText('흑 킹이 폭발했습니다.');
	expect(await english(page)).toEqual([]);
});

test('Vietnamese games are spoken in Vietnamese', async ({ page }) => {
	const status = page.getByRole('status');
	await open(page, '/vi/play/xiangqi/friend', true);
	await expect(page.locator('[data-square=e1]')).toHaveAccessibleName('e1, Tướng trắng');
	await press(page, 'e4 e5 e7 e6 e5 e6');
	await expect(status).toContainText('Tốt trắng ở e5 ăn Tốt ở e6.');

	await open(page, '/vi/play/atomic/friend', true);
	await press(page, 'g1 f3 a7 a6 f3 e5 a6 a5 e5 f7');
	await expect(status).toContainText('Vua đen đã nổ.');
	expect(await english(page)).toEqual([]);
});

test('the Vietnamese check notices English', async ({ page }) => {
	await open(page, '/vi/play/atomic/friend', true); // the board shows that Svelte has started, so it won't undo the change below
	expect(await english(page)).toEqual([]);
	await page.evaluate(() => document.querySelector('main')!.append('Play the computer'));
	expect(await english(page)).toEqual(['Play the computer']);
});

test('only Vietnamese pages fetch the Vietnamese letters', async ({ page }) => {
	const fonts: string[] = [];
	page.on('request', (request) => request.url().includes('vietnamese') && fonts.push(request.url()));
	for (const path of ['/variants', '/ja/variants']) {
		await page.goto(path);
		await page.evaluate(() => document.fonts.ready);
	}
	expect(fonts).toEqual([]);
	await page.goto('/vi/variants');
	await expect.poll(() => fonts.length).toBe(1);
});
