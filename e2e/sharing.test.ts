import { expect, test } from '@playwright/test';

/** Update this when a language goes live. */
const languages = ['', '/zh-hans', '/zh-hant', '/ja', '/ko', '/vi'];
const site = 'https://mixed-chess-arts.mca-federation.workers.dev';

test('every page in the sitemap has its own title, description and share picture', async ({ request }) => {
	expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${site}/sitemap.xml`);
	const map = await (await request.get('/sitemap.xml')).text();
	const paths = [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address.replace(site, ''));
	expect(paths).toHaveLength(25 * languages.length);

	const titles = new Set<string>();
	const descriptions = new Set<string>();
	for (const path of paths) {
		const page = await request.get(path);
		expect(page.status(), path).toBe(200);
		const html = await page.text();
		const content = (name: string) => new RegExp(`(?:name|property)="${name}" content="([^"]+)"`).exec(html)?.[1] ?? '';
		// Some titles are the same in every language, such as the site's name.
		const language = languages.findLast((prefix) => `${path}/`.startsWith(`${prefix}/`));
		titles.add(language + /<title>(.+?)<\/title>/.exec(html)![1]);
		descriptions.add(content('description'));
		expect(html).toContain(`<link rel="canonical" href="${site}${path}"`);
		expect(content('og:url')).toBe(site + path);
		const picture = await request.get(content('og:image').replace(site, ''));
		expect(picture.headers()['content-type'], path).toBe('image/png');
	}
	expect(titles.size).toBe(paths.length);
	expect(descriptions.size).toBe(paths.length);
	expect(descriptions.has('')).toBe(false);
});

test('the footer leads to the licences', async ({ page }) => {
	await page.goto('/variants');
	await page.getByRole('contentinfo').getByRole('link', { name: 'Licences' }).tap();
	await expect(page).toHaveURL('/licences');
	for (const name of ['ffish', 'chessgroundx', 'Fairy-Stockfish', 'Lichess puzzle database']) {
		await expect(page.getByRole('main').getByRole('link', { name, exact: true })).toBeVisible();
	}
});
