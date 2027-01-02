import { expect, test, type Page } from '@playwright/test';

// How you get to challenge games, survival and analysis, and who else may. Each has tests of its own.
const button = (page: Page) => page.getByRole('banner').getByRole('button', { name: 'More' });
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

test('on a phone, More opens the rest of the menu, and closes again', async ({ page }) => {
	await page.goto('/');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await expect(link(page, 'Survival')).toBeHidden();
	await button(page).tap();
	await expect(button(page)).toHaveAttribute('aria-expanded', 'true');
	for (const name of ['Survival', 'Challenge a friend', 'Analysis board', 'Discord']) {
		const box = (await link(page, name).boundingBox())!;
		expect(box.height).toBeGreaterThanOrEqual(44);
		expect(box.x).toBeGreaterThanOrEqual(0);
		expect(box.x + box.width).toBeLessThanOrEqual(360);
	}
	await page.touchscreen.tap(20, 300);
	await expect(link(page, 'Survival')).toBeHidden();

	// With keys alone.
	await button(page).focus();
	await page.keyboard.press('Enter');
	await page.keyboard.press('Tab');
	await expect(link(page, 'Survival')).toBeFocused();
	await page.keyboard.press('Escape');
	await expect(link(page, 'Survival')).toBeHidden();
	await expect(button(page)).toBeFocused();
	await page.keyboard.press('Enter');
	for (let n = 0; n < 5; n++) await page.keyboard.press('Tab');
	await expect(link(page, 'Survival')).toBeHidden();

	await button(page).tap();
	await link(page, 'Challenge a friend').tap();
	await expect(page).toHaveURL('/g/new');
	await expect(link(page, 'Survival')).toBeHidden();
});

// The longest words are in the made-up language.
for (const lang of ['', '/en-xa', '/zh-hans', '/zh-hant', '/ja', '/ko', '/vi']) {
	test(`the menu is one row on a wide screen and fits every width in ${lang || 'English'}`, async ({ page }) => {
		await page.goto(`${lang}/variants`);
		const more = page.locator('header .more button');
		const width = () => page.evaluate(() => document.documentElement.scrollWidth);
		for (const size of [1000, 1360]) {
			await page.setViewportSize({ width: size, height: 800 });
			await expect(more).toBeHidden();
			const tops = await page.locator('header nav a').evaluateAll((links) => links.map((each) => each.getBoundingClientRect().top));
			expect(tops.length).toBeGreaterThanOrEqual(6);
			if (lang !== '/en-xa') expect(new Set(tops).size, `rows at ${size} px`).toBe(1);
			expect(await width()).toBe(size);
		}
		for (const size of [320, 360, 999]) {
			await page.setViewportSize({ width: size, height: 800 });
			if ((await more.getAttribute('aria-expanded')) === 'false') await more.click();
			await expect(page.locator('#more a').first()).toBeVisible();
			expect(await width(), `width at ${size} px`).toBe(size);
			const box = (await page.locator('#more').boundingBox())!;
			expect(box.x, `list at ${size} px`).toBeGreaterThanOrEqual(0);
		}
		if (lang !== '/en-xa') {
			await page.setViewportSize({ width: 360, height: 640 });
			expect((await page.locator('header').boundingBox())!.height).toBeLessThan(70);
		}
	});
}
