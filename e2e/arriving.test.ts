import { expect, test, type Page } from '@playwright/test';

/** What the browser asks for, most wanted first. */
const asksFor = (page: Page, ...languages: string[]) =>
	page.addInitScript((list) => Object.defineProperty(navigator, 'languages', { get: () => list }), languages);

const cases: [wanted: string[], address: string, tag: string][] = [
	[['ja-JP', 'en'], '/ja', 'ja'],
	[['ko-KR', 'en'], '/ko', 'ko'],
	[['vi-VN'], '/vi', 'vi'],
	[['zh-CN'], '/zh-hans', 'zh-Hans'],
	[['zh-TW'], '/zh-hant', 'zh-Hant'],
	[['zh-HK'], '/zh-hant', 'zh-Hant'],
	[['en-NZ', 'ja'], '/', 'en'],
	[['en-IN'], '/', 'en'],
	[['fr-FR', 'de'], '/', 'en'],
	[['fr-FR', 'ko'], '/ko', 'ko']
];
for (const [wanted, address, tag] of cases) {
	test(`a browser that asks for ${wanted.join(', then ')} opens ${address}`, async ({ page }) => {
		await asksFor(page, ...wanted);
		await page.goto('/');
		await expect(page).toHaveURL(address);
		await expect(page.locator('html')).toHaveAttribute('lang', tag);
		await expect(page.locator('h1')).toBeVisible();
	});
}

test('a link to one page never moves anyone', async ({ page }) => {
	await asksFor(page, 'ja');
	for (const address of ['/puzzle', '/shogi', '/play/atomic', '/ko']) {
		await page.goto(address);
		await expect(page.locator('h1')).toBeVisible();
		await expect(page).toHaveURL(address);
	}
	// They are reading English by now, so the logo stays in English, even after a full load.
	await page.goto('/play/atomic');
	await page.getByRole('banner').getByRole('link').first().tap();
	await expect(page.locator('html')).toHaveAttribute('lang', 'en');
	await expect(page).toHaveURL('/');
});

test('the way back to English is at the top, and is remembered', async ({ page }) => {
	await asksFor(page, 'ja');
	await page.goto('/');
	await expect(page).toHaveURL('/ja');
	await page.getByRole('banner').getByRole('button', { name: 'メニュー' }).tap();
	await page.getByRole('banner').getByRole('link', { name: 'English' }).tap();
	await expect(page).toHaveURL('/');
	await page.goto('about:blank');
	await page.goto('/');
	await expect(page.locator('h1')).toBeVisible();
	await expect(page).toHaveURL('/');
});

test('a language picked in the footer wins over the browser', async ({ page }) => {
	await asksFor(page, 'ja');
	await page.goto('/puzzle');
	await page.getByRole('contentinfo').getByRole('link', { name: '한국어' }).tap();
	await expect(page).toHaveURL('/ko/puzzle');
	await page.goto('about:blank');
	await page.goto('/?from=test');
	await expect(page).toHaveURL('/ko?from=test');
});

test('the Back button leaves the site, and no English shows first', async ({ page }) => {
	await asksFor(page, 'ja');
	// A slow Japanese page, so any English would have time to show.
	await page.route('**/ja', async (route) => {
		await new Promise((done) => setTimeout(done, 800));
		await route.continue();
	});
	await page.goto('data:text/html,<title>before</title>');
	await page.evaluate((url) => void (location.href = url), test.info().project.use.baseURL + '/');
	await page.waitForTimeout(500);
	expect(await page.evaluate(() => document.body?.checkVisibility() && document.body.innerText.trim() !== '').catch(() => false)).toBeFalsy();
	await expect(page).toHaveURL('/ja');
	await page.goBack();
	await expect(page).toHaveTitle('before');
});

test('only the English home page has the script', async ({ request }) => {
	const has = async (path: string) => (await (await request.get(path)).text()).includes('/language.js');
	expect(await has('/')).toBe(true);
	for (const path of ['/ja', '/puzzle', '/no-such-page']) expect(await has(path), path).toBe(false);
});
