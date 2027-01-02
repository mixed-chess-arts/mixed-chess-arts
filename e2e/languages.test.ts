import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { overflowing } from './layout.ts';

// The browser tests build one extra, made-up language with longer words. The live site does not have it.
test.skip(!process.env.TEST_LANGUAGE, 'needs a build with TEST_LANGUAGE');

const variants = ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'];
const paths = ['/', '/variants', '/puzzle', '/licences', '/privacy', '/terms', ...variants.flatMap((id) => [`/${id}`, `/play/${id}`, `/play/${id}/friend`])];
/** Not in search engines, so they don't name their other versions. */
const hidden = ['/survival', '/analysis', '/g/some-id', '/night', '/night/some-id', '/night/some-id/host'];
const fake = (path: string) => `/en-xa${path === '/' ? '' : path}`;

test.beforeEach(({ context }) =>
	context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '' }))
);

async function open(page: Page, path: string) {
	await page.goto(fake(path));
	if (path === '/' || path === '/puzzle' || path.startsWith('/play')) await expect(page.locator('cg-board piece').first()).toBeVisible();
}

/**
 * Text that is not in the made-up language, on screen or for screen readers. All of that language is in
 * brackets. Names that stay the same everywhere have `translate="no"`, or their own `lang`.
 */
const leftovers = (page: Page) =>
	page.evaluate(() => {
		const found: string[] = [];
		const look = (text: string | null) => {
			let plain = text ?? '';
			for (let before = ''; before !== plain; ) [before, plain] = [plain, plain.replace(/\[[^[\]]*\]/g, '')];
			plain = plain.replace('Mixed Chess Arts', '').replace(/\b[a-i]\d+\b/g, '');
			if (/\p{L}{2}/u.test(plain)) found.push(plain.trim());
		};
		const same = 'script, style, [translate=no], [lang]:not(html)';
		const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
		while (walker.nextNode()) if (!walker.currentNode.parentElement!.closest(same)) look(walker.currentNode.textContent);
		for (const name of ['aria-label', 'aria-description', 'aria-roledescription', 'alt', 'title', 'placeholder']) {
			for (const each of document.querySelectorAll(`[${name}]`)) if (!each.closest(same)) look(each.getAttribute(name));
		}
		look(document.title);
		for (const name of ['description', 'og:title', 'og:description', 'og:image:alt']) {
			look(document.querySelector(`meta[name="${name}"], meta[property="${name}"]`)?.getAttribute('content') ?? 'missing');
		}
		return found;
	});

for (const path of [...paths, ...hidden]) {
	test(`${path} in the made-up language has no English left, and fits a 360 px screen`, async ({ page }) => {
		await open(page, path);
		await expect(page.locator('html')).toHaveAttribute('lang', 'en-XA');
		expect(await leftovers(page)).toEqual([]);
		expect(await overflowing(page)).toEqual([]);
	});
}

test('a page that does not exist is in its language too', async ({ page }) => {
	await page.goto('/en-xa/no-such-page');
	await expect(page.locator('h1')).toHaveText(/^\[/);
	await expect(page.locator('html')).toHaveAttribute('lang', 'en-XA');
	await expect(page.getByRole('main').getByRole('link').first()).toHaveAttribute('href', '/en-xa');
	expect(await overflowing(page)).toEqual([]);
});

test('a whole fight night is translated, for the host, the players and the big screen', async ({ page: host, browser }) => {
	test.setTimeout(60_000);
	const check = async (page: Page) => {
		await page.evaluate(() => document.querySelectorAll('details').forEach((each) => (each.open = true)));
		expect(await leftovers(page)).toEqual([]);
		expect(await overflowing(page)).toEqual([]);
	};
	const main = (page: Page) => page.locator('main button.main').first();
	await host.goto('/en-xa/night');
	await host.locator('main a[href$="/night/host"]').click();
	// Only for the game server on this computer: see server/wrangler.jsonc.
	await host.locator('input[type=password]').fill('local-host-key-never-use-it-on-the-internet');
	await main(host).click();
	await host.locator('main input[type=text]').first().fill('2027');
	await check(host);
	await main(host).click();
	await expect(host).toHaveURL(/\/en-xa\/night\/[\w-]{22}\/host$/);
	const link = host.url().replace(/\/host$/, '');

	// Names are only digits, so that they don't look like English.
	const players: Page[] = [];
	for (const name of ['11', '22', '33']) {
		const page = await (await browser.newContext()).newPage();
		await page.goto(link);
		await page.locator('main input[type=text]').fill(name);
		await check(page);
		await main(page).click();
		await expect(page.locator('main input[type=checkbox]')).toBeVisible();
		players.push(page);
	}
	const [champion, challenger, next] = players;
	await expect(host.locator('main ol .name')).toHaveCount(3);
	await check(host);
	await check(next);
	await main(host).click();
	await expect(challenger.locator('input[name=variant]')).toHaveCount(7);
	for (const page of [host, champion, challenger]) await check(page);
	await main(challenger).click();
	const sides = champion.locator('.box.now .actions button');
	await expect(sides).toHaveCount(2);
	for (const page of [host, champion, challenger]) await check(page);

	const screen = await (await browser.newContext({ viewport: { width: 1920, height: 1080 }, isMobile: false })).newPage();
	await screen.goto(`${link}/screen`);
	await expect(screen.locator('aside li')).toHaveCount(1);
	expect(await leftovers(screen)).toEqual([]);

	// The host enters a result by hand, and ends the night.
	await host.locator('.box.now details button').first().click();
	await expect(host.locator('.box.now')).toHaveCount(0);
	await check(host);
	await host.locator('.columns > div > button.action').last().click();
	await expect(next.getByRole('table')).toBeVisible();
	await check(host);
	await check(next);
	expect(await leftovers(screen)).toEqual([]);
	await host.goto('/en-xa/night');
	await expect(host.locator('main li a').first()).toBeVisible();
	await check(host);
});

async function press(page: Page, squares: string) {
	for (const square of squares.split(' ')) {
		await page.locator(`[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(150);
		expect(await leftovers(page)).toEqual([]);
	}
}

test('everything said during play is translated', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	await press(page, 'c3 c4 g7 g6 b2 h8');
	await expect(page.getByRole('dialog')).toBeVisible();
	expect(await overflowing(page)).toEqual([]);
	await page.keyboard.press('Enter');
	await press(page, 'g9 h8');

	await open(page, '/play/atomic/friend');
	await press(page, 'e4 g1 f3 a7 a6 f3 e5 a6 a5 e5 f7');
	await expect(page.getByRole('status')).toContainText('éxplödéd');

	await open(page, '/play/janggi/friend');
	const pass = page.getByRole('button', { name: '[Páss' });
	await pass.click();
	await expect(page.getByRole('status')).toContainText('pásséd');
	expect(await leftovers(page)).toEqual([]);
	await pass.click();
	await expect(page.getByRole('status')).toContainText('Böth sîdés pásséd');
	expect(await leftovers(page)).toEqual([]);
	expect(await overflowing(page)).toEqual([]);
});

test('the computer and the puzzle speak the language', async ({ page }) => {
	await open(page, '/play/atomic');
	await press(page, 'e2 e4');
	await expect(page.getByRole('status')).toContainText('Ýöûr mövé', { timeout: 10_000 });
	expect(await leftovers(page)).toEqual([]);

	await open(page, '/puzzle');
	const hint = page.getByRole('button', { name: '[Hîñt' });
	await expect(hint).toBeEnabled();
	await expect(page.getByRole('status')).toContainText('Táp', { timeout: 10_000 });
	await hint.click();
	expect(await leftovers(page)).toEqual([]);
	await page.getByRole('button', { name: '[Shöw' }).click();
	await expect(page.getByRole('status')).toContainText('Thát wás thé áñswér', { timeout: 10_000 });
	expect(await leftovers(page)).toEqual([]);
	expect(await overflowing(page)).toEqual([]);
});

test('the language links keep you on the same page, and work back again', async ({ page }) => {
	await page.goto('/play/shogi/friend');
	await page.getByRole('navigation', { name: 'Languages' }).getByRole('link', { name: '[Fáké]' }).tap();
	await expect(page).toHaveURL('/en-xa/play/shogi/friend');
	const languages = page.getByRole('contentinfo').getByRole('navigation');
	await expect(languages.locator('[aria-current]')).toHaveText('[Fáké]');
	await page.getByRole('main').getByRole('link').first().tap();
	await expect(page).toHaveURL('/en-xa/shogi');
	const english = languages.getByRole('link', { name: 'English' });
	await english.scrollIntoViewIfNeeded();
	await page.waitForTimeout(300); // Chrome can send a tap in the same instant as a long scroll to the video
	await english.tap();
	await expect(page).toHaveURL('/shogi');
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});

test('every page names its other versions', async ({ request }) => {
	const site = 'https://mixed-chess-arts.mca-federation.workers.dev';
	for (const path of paths) {
		for (const address of [path, fake(path)]) {
			const html = await (await request.get(address)).text();
			expect(html).toContain(`<link rel="canonical" href="${site}${address}"`);
			expect(html).toContain(`hreflang="en" href="${site}${path}"`);
			expect(html).toContain(`hreflang="en-XA" href="${site}${fake(path)}"`);
			expect(html).toContain(`hreflang="x-default" href="${site}${path}"`);
		}
	}
	expect((await request.get(fake('/play/atomic'))).headers()['cross-origin-embedder-policy']).toBe('require-corp');
});

test('axe finds nothing wrong in the made-up language', async ({ page }) => {
	for (const path of ['/', '/shogi', '/play/janggi']) {
		await open(page, path);
		const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
		expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
	}
});
