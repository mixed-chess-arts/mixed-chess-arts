import { expect, test } from '@playwright/test';

// The pages waiting for challenge games, survival and analysis. Each feature then gets tests of its own.
const pages = [['/g/some-id', 'This game is gone'], ['/survival', 'Survival'], ['/analysis', 'Analysis board'], ['/ja/g/some-id', 'この対局はもうありません']];

for (const [path, name] of pages) {
	test(`${path} opens, and search engines leave it alone`, async ({ page }) => {
		const problems: string[] = [];
		page.on('pageerror', (error) => problems.push(String(error)));
		page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
		expect((await page.goto(path))!.status()).toBe(200);
		await expect(page).toHaveURL(path);
		await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
		await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', 'noindex');
		await expect(page.locator('link[rel=canonical]')).toHaveCount(0);
		// Another language keeps the real address, not the one the page was built for.
		await expect(page.getByRole('contentinfo').getByRole('link', { name: '한국어' })).toHaveAttribute('href', path.replace(/^(\/ja)?/, '/ko'));
		expect(problems).toEqual([]);
	});
}

test('only the two that use the engine are cut off from other sites, and leaving them ends that', async ({ page }) => {
	const isolated = () => page.evaluate(() => crossOriginIsolated);
	await page.goto('/g/some-id');
	expect(await isolated()).toBe(false);
	for (const path of ['/survival', '/analysis']) {
		await page.goto(path);
		expect(await isolated()).toBe(true);
		await page.getByRole('contentinfo').getByRole('link', { name: 'Privacy' }).tap();
		await expect(page).toHaveURL('/privacy');
		expect(await isolated()).toBe(false);
	}
});

test('nothing links to them yet', async ({ page, request }) => {
	expect(await (await request.get('/sitemap.xml')).text()).not.toMatch(/survival|analysis|\/g\//);
	for (const path of ['/', '/variants', '/atomic', '/play/atomic']) {
		await page.goto(path);
		await expect(page.locator('a:is([href*="/survival"], [href*="/analysis"], [href*="/g/"])')).toHaveCount(0);
	}
});
