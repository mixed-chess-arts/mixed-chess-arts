import { expect, test, type APIRequestContext } from '@playwright/test';

/** Update this when a language goes live. */
const languages = ['', '/zh-hans', '/zh-hant', '/ja', '/ko', '/vi'];
const site = 'https://mixed-chess-arts.mca-federation.workers.dev';

/** The language an address is in, as its prefix. */
const prefixOf = (path: string) => languages.findLast((prefix) => `${path}/`.startsWith(`${prefix}/`))!;

async function sitemap(request: APIRequestContext): Promise<string[]> {
	const map = await (await request.get('/sitemap.xml')).text();
	return [...map.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address.replace(site, ''));
}

test('the sitemap lists every page in every language', async ({ request }) => {
	expect(await (await request.get('/robots.txt')).text()).toContain(`Sitemap: ${site}/sitemap.xml`);
	expect(await sitemap(request)).toHaveLength(27 * languages.length);
});

// One test for each language, because fetching every page in one test takes too long on the live site.
for (const prefix of languages) {
	test(`every page in ${prefix || 'English'} has its own title, description and share picture`, async ({ request }) => {
		const paths = (await sitemap(request)).filter((path) => prefixOf(path) === prefix);
		expect(paths).toHaveLength(27);

		const titles = new Set<string>();
		const descriptions = new Set<string>();
		for (const path of paths) {
			const page = await request.get(path);
			expect(page.status(), path).toBe(200);
			const html = await page.text();
			const content = (name: string) => new RegExp(`(?:name|property)="${name}" content="([^"]+)"`).exec(html)?.[1] ?? '';
			titles.add(/<title>(.+?)<\/title>/.exec(html)![1]);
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
}

test('the footer leads to the licences', async ({ page }) => {
	await page.goto('/variants');
	await page.getByRole('contentinfo').getByRole('link', { name: 'Licences' }).tap();
	await expect(page).toHaveURL('/licences');
	for (const name of ['ffish', 'chessgroundx', 'Fairy-Stockfish', 'Lichess puzzle database']) {
		await expect(page.getByRole('main').getByRole('link', { name, exact: true })).toBeVisible();
	}
});

test('the footer leads to the privacy policy and the terms', async ({ page }) => {
	for (const [name, path, link] of [['Privacy policy', '/privacy', 'Google Privacy Policy'], ['Terms of use', '/terms', 'YouTube Terms of Service']]) {
		await page.goto('/');
		await page.getByRole('contentinfo').getByRole('link', { name }).tap();
		await expect(page).toHaveURL(path);
		await expect(page.getByRole('heading', { level: 1, name })).toBeVisible();
		await expect(page.getByRole('main').getByRole('link', { name: link }).first()).toBeVisible();
	}
});
