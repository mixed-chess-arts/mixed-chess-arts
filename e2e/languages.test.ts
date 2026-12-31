import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// The browser tests build one extra, made-up language with longer words. The live site does not have it.
test.skip(!process.env.TEST_LANGUAGE, 'needs a build with TEST_LANGUAGE');

const variants = ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'];
const paths = ['/', '/variants', '/puzzle', '/licences', ...variants.flatMap((id) => [`/${id}`, `/play/${id}`, `/play/${id}/friend`])];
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

/** Anything wider than the screen, and any button or link whose words do not fit in it. */
const overflowing = (page: Page) =>
	page.evaluate(() => {
		const screen = 360; // not innerWidth, which grows to fit a page that is too wide
		const wide = document.documentElement.scrollWidth > screen ? [`page is ${document.documentElement.scrollWidth}px wide`] : [];
		const boxes = [...document.querySelectorAll<HTMLElement>('h1, h2, h3, p, a, button, legend, label')];
		const out = boxes.filter((each) => {
			if (!each.checkVisibility() || each.closest('.sr-only, .skip, .squares')) return false;
			const { left, right } = each.getBoundingClientRect();
			return left < -1 || right > screen + 1 || each.scrollWidth > each.clientWidth + 1 && getComputedStyle(each).display !== 'inline';
		});
		return [...wide, ...out.map((each) => each.outerHTML.slice(0, 160))];
	});

for (const path of paths) {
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
