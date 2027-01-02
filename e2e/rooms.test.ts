import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

// How you get to challenge games, survival and analysis, and who else may. Each has tests of its own.
const button = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'Menu' });
const link = (page: Page, name: string) => page.getByRole('banner').getByRole('link', { name, exact: true });
const features = [['Survival', '/survival'], ['Challenge a friend', '/g/new'], ['Analysis board', '/analysis']];

const problems: string[] = [];
test.beforeEach(({ page }) => {
	problems.length = 0;
	page.on('pageerror', (error) => problems.push(String(error)));
	page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
});
test.afterEach(() => expect(problems).toEqual([]));

for (const [path, name] of [['/g/some-id', 'This game is gone'], ['/ja/g/some-id', 'この対局はもうありません']]) {
	test(`${path} opens, and search engines leave it alone`, async ({ page }) => {
		expect((await page.goto(path))!.status()).toBe(200);
		await expect(page).toHaveURL(path);
		await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
		await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
		await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
		// Another language keeps the real address, not the one the page was built for.
		await expect(page.getByRole('contentinfo').getByRole('link', { name: '한국어' })).toHaveAttribute('href', path.replace(/^(\/ja)?/, '/ko'));
	});
}

for (const path of ['/survival', '/g/new', '/analysis', '/ja/g/new']) {
	test(`search engines may list ${path}, under its own address`, async ({ request }) => {
		const html = await (await request.get(path)).text();
		expect(html).not.toContain('noindex');
		expect(/<link rel="canonical" href="([^"]+)"/.exec(html)![1]).toMatch(new RegExp(`\\.dev${path}$`));
	});
}

test('only the two that use the engine are cut off from other sites, and links between all three work', async ({ page }) => {
	const isolated = () => page.evaluate(() => crossOriginIsolated);
	for (const [name, path] of [...features, ...features.toReversed()]) {
		await page.goto(path);
		expect(await isolated(), path).toBe(path !== '/g/new');
		for (const [otherName, other] of features.filter(([each]) => each !== name)) {
			await button(page).tap();
			await link(page, otherName).tap();
			await expect(page).toHaveURL(other);
			await expect(page.getByRole('heading', { level: 1, name: otherName })).toBeVisible();
			expect(await isolated(), `${path} to ${other}`).toBe(other !== '/g/new');
			await page.goto(path);
		}
	}
});

test('each one is a tap away on the home page', async ({ page }) => {
	for (const [go, path] of [['Start a run', '/survival'], ['Make a link', '/g/new'], ['Open the board', '/analysis']]) {
		await page.goto('/');
		await page.getByRole('main').getByRole('link', { name: go }).tap();
		await expect(page).toHaveURL(path);
		expect(await page.evaluate(() => crossOriginIsolated)).toBe(path !== '/g/new');
	}
});

const all = ['Variants', 'Puzzle', 'Survival', 'Challenge a friend', 'Analysis board', 'Discord'];

test('on a phone, the menu button holds every link, and closes again', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	for (const name of all) await expect(link(page, name)).toBeHidden();
	const { width, height } = (await button(page).boundingBox())!;
	expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
	await button(page).tap();
	for (const name of all) {
		const box = (await link(page, name).boundingBox())!;
		expect(box.height).toBeGreaterThanOrEqual(44);
		expect(box.x).toBeGreaterThanOrEqual(0);
		expect(box.x + box.width).toBeLessThanOrEqual(360);
	}
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
	await button(page).tap();
	await expect(link(page, 'Survival')).toBeHidden();
	// On the heading, and on the board, which keeps touches to itself.
	for (const y of [75, 300]) {
		await button(page).tap();
		await expect(link(page, 'Survival')).toBeVisible();
		await page.touchscreen.tap(20, y);
		await expect(link(page, 'Survival')).toBeHidden();
	}

	// With keys alone.
	await button(page).focus();
	await page.keyboard.press('Enter');
	await page.keyboard.press('Tab');
	await expect(link(page, 'Variants')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(link(page, 'Variants')).toBeHidden();
	await expect(button(page)).toBeFocused();
	await page.keyboard.press('Enter');
	for (let n = 0; n < all.length; n++) await page.keyboard.press('Tab');
	await expect(link(page, 'Discord')).toBeFocused();
	await page.keyboard.press('Tab');
	await expect(link(page, 'Discord')).toBeHidden();

	await button(page).tap();
	await link(page, 'Challenge a friend').tap();
	await expect(page).toHaveURL('/g/new');
	await expect(link(page, 'Survival')).toBeHidden();
});

test('on a small screen, Variants has no list of its own, even for a mouse', async ({ page }) => {
	await page.setViewportSize({ width: 800, height: 700 });
	await page.goto('/puzzle');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await button(page).click();
	await link(page, 'Variants').hover();
	await page.waitForTimeout(200);
	await expect(page.getByRole('banner').getByRole('listitem')).toHaveCount(0);
	await link(page, 'Variants').click();
	await expect(page).toHaveURL('/variants');
	await expect(link(page, 'Puzzle')).toBeHidden();
});

test('the menu works before the page’s code has loaded', async ({ browser }) => {
	const context = await browser.newContext({ javaScriptEnabled: false });
	const page = await context.newPage();
	await page.goto('/variants');
	await button(page).tap();
	await link(page, 'Puzzle').tap();
	await expect(page).toHaveURL('/puzzle');
	await context.close();
});

// The longest words are in the made-up language.
for (const lang of ['', '/en-xa', '/zh-hans', '/zh-hant', '/ja', '/ko', '/vi']) {
	test(`the menu is one row on a wide screen and fits every width in ${lang || 'English'}`, async ({ page }) => {
		await page.goto(`${lang}/variants`);
		const folded = page.locator('header nav button');
		const menu = page.locator('#menu');
		const width = () => page.evaluate(() => document.documentElement.scrollWidth);
		for (const size of [1000, 1360]) {
			await page.setViewportSize({ width: size, height: 800 });
			await expect(folded).toBeHidden();
			const tops = await menu.locator('a').evaluateAll((links) => links.map((each) => each.getBoundingClientRect().top));
			expect(tops.length).toBeGreaterThanOrEqual(6);
			if (lang !== '/en-xa') expect(new Set(tops).size, `rows at ${size} px`).toBe(1);
			expect(await width()).toBe(size);
		}
		for (const size of [320, 360, 599, 600, 999]) {
			await page.setViewportSize({ width: size, height: 800 });
			await expect(folded).toBeVisible();
			if (!(await menu.isVisible())) await folded.click();
			await expect(menu).toBeVisible();
			expect(await width(), `width at ${size} px`).toBe(size);
			const box = (await menu.boundingBox())!;
			expect(box.x, `list at ${size} px`).toBeGreaterThanOrEqual(0);
			expect(box.x + box.width, `list at ${size} px`).toBeLessThanOrEqual(size);
			const header = (await page.locator('header').boundingBox())!;
			expect(header.height, `header at ${size} px`).toBeLessThan(size < 600 ? 60 : 84);
			expect(Math.abs(box.y - header.height), `gap at ${size} px`).toBeLessThanOrEqual(1);
		}
		// Left open, it goes back into the row.
		await page.setViewportSize({ width: 1360, height: 800 });
		await expect(folded).toBeHidden();
		await expect.poll(async () => (await menu.boundingBox())!.height).toBeLessThan(100);
	});
}
