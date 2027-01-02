import { expect, test, type Page } from '@playwright/test';

const status = (page: Page) => page.getByRole('status');
const pieces = (page: Page) => page.locator('cg-board piece:not(.fading)');
const square = (page: Page, name: string) => page.locator(`[data-square=${name}]`);

async function tap(page: Page, name: string) {
	const box = (await page.locator('cg-board').boundingBox())!;
	const size = box.width / 8;
	await page.touchscreen.tap(box.x + ('abcdefgh'.indexOf(name[0]) + 0.5) * size, box.y + (8.5 - Number(name[1])) * size);
}

async function move(page: Page, uci: string) {
	await tap(page, uci.slice(0, 2));
	await expect(page.locator('cg-board square.selected')).toHaveCount(1);
	await tap(page, uci.slice(2));
}

test.beforeEach(({ page }) => {
	page.on('pageerror', (error) => {
		throw error;
	});
});

// The tests should not depend on YouTube being up.
test.beforeEach(({ context }) =>
	context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'video' }))
);

test('the home page board can be played straight away by touch', async ({ page }) => {
	await page.goto('/');
	await expect(pieces(page)).toHaveCount(32);
	await expect(status(page)).toContainText('Tap a white piece');
	await move(page, 'c4f7');
	await expect(status(page)).toContainText('You win.');
	await expect(page.locator('svg.blast')).toBeVisible();
});

test('the rules page shows seven pictures and leads to both boards', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'How atomic works' }).tap();
	await expect(page).toHaveURL('/atomic');
	await expect(page.getByRole('img', { name: /./ }).filter({ has: page.locator('svg') })).toHaveCount(7);
	await page.getByRole('button', { name: 'Menu' }).tap();
	await expect(page.getByRole('link', { name: 'Variants', exact: true })).toHaveAttribute('aria-current', 'true');
	await page.keyboard.press('Escape');

	await page.getByRole('link', { name: 'Play a friend on one screen' }).first().tap();
	await expect(status(page)).toContainText('White to move.');
	await page.goBack();
	await page.getByRole('link', { name: 'Play the computer' }).first().tap();
	await expect(page).toHaveURL('/play/atomic');
	await expect(status(page)).toContainText('Your move.');
});

test('a wrong address says so and leads back to the board', async ({ page }) => {
	const response = await page.goto('/play/no-such-page');
	expect(response!.status()).toBe(404);
	await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
	await page.getByRole('link', { name: 'Play atomic' }).tap();
	await expect(status(page)).toContainText('Tap a white piece');
});

for (const [path, name] of [['/atomic', 'Atomic'], ['/play/atomic', 'Atomic'], ['/play/atomic/friend', 'Atomic for two']]) {
	test(`the atomic symbol sits to the left of the heading on ${path}`, async ({ page }) => {
		await page.goto(path);
		const heading = page.getByRole('heading', { level: 1, name, exact: true });
		const symbol = heading.locator('img');
		await expect(symbol).toBeVisible();
		await expect.poll(() => symbol.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
		const box = (await symbol.boundingBox())!;
		const text = await heading.evaluate((h1) => {
			const range = document.createRange();
			range.selectNodeContents(h1.lastChild!);
			return range.getBoundingClientRect().left;
		});
		expect(box.x + box.width).toBeLessThan(text);
	});
}

test('the rules video keeps its shape and fits every screen', async ({ page }) => {
	await page.goto('/atomic');
	const title = 'Video: atomic chess rules in 1 minute';
	const picture = page.getByRole('link', { name: title }).locator('img');
	const player = page.getByTitle(title);
	for (const video of [picture, player]) {
		if (video === player) await picture.tap();
		for (const [width, height] of [[320, 568], [360, 640], [640, 360], [768, 1024], [1360, 860]]) {
			await page.setViewportSize({ width, height });
			const box = (await video.boundingBox())!;
			expect(box.width / box.height, `shape at ${width} px`).toBeCloseTo(16 / 9, 1);
			expect(box.x + box.width, `width at ${width} px`).toBeLessThanOrEqual(width);
			expect(box.height, `height at ${width} px`).toBeLessThanOrEqual(height);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
		}
	}
});

test('YouTube hears nothing until someone plays the video, with a tap or the keyboard', async ({ page }) => {
	const outside: string[] = [];
	const ours = new URL(test.info().project.use.baseURL!).origin;
	page.on('request', (request) => /^http/.test(request.url()) && new URL(request.url()).origin !== ours && outside.push(request.url()));
	await page.goto('/xiangqi');
	const video = page.getByRole('link', { name: 'Video: xiangqi rules in 2 minutes' });
	await video.scrollIntoViewIfNeeded();
	await expect.poll(() => video.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBe(800);
	await page.waitForLoadState('networkidle');
	expect(outside).toEqual([]);
	await video.focus();
	await page.keyboard.press('Enter');
	await expect(page.locator('iframe')).toBeFocused();
	expect(outside).toEqual(['https://www.youtube-nocookie.com/embed/qcFH-f9Llu4?autoplay=1&rel=0']);
});

for (const [lang, id, name] of [['zh-hans', 'UgG0JylhZC8', /^视频/], ['zh-hant', 'UgG0JylhZC8', /簡體中文/], ['ja', 'eRP8hnxZQag', /^動画/], ['ko', 'KBQlbqDzUWs', /^영상/], ['vi', '7mYEHJnfLCQ', /^Video: luật cờ tướng/]] as const) {
	test(`the xiangqi video suits /${lang}`, async ({ page }) => {
		await page.goto(`/${lang}/xiangqi`);
		await expect(page.getByRole('link', { name })).toHaveAttribute('href', `https://www.youtube.com/watch?v=${id}`);
	});
}

const vietnamese = { xiangqi: '7mYEHJnfLCQ', shogi: 'EBSbWt-5Qvk', janggi: 'THiWBTcbDIc', chess: 'eOXCWn9aGFE', antichess: 'HbuRqTZ4Bew', atomic: 'nHh8VglrzT8', chaturanga: '5kPFCv0u7kI' };
test('each Vietnamese rules page has its own video and picture', async ({ page }) => {
	for (const [variant, id] of Object.entries(vietnamese)) {
		await page.goto(`/vi/${variant}`);
		const video = page.getByRole('link', { name: /^Video: luật/ });
		await expect(video).toHaveAttribute('href', `https://www.youtube.com/watch?v=${id}`);
		await expect(video.locator('img')).toHaveAttribute('src', new RegExp(`/${variant}\\.vi\\.`));
		await video.scrollIntoViewIfNeeded();
		await expect.poll(() => video.locator('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth)).toBe(800);
	}
});

for (const path of ['/', '/variants', '/atomic', '/puzzle', '/play/atomic', '/play/atomic/friend']) {
	test(`${path} fits 360 px, uses Archivo and links to the Discord and the source`, async ({ page }) => {
		await page.goto(path);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
		await page.evaluate(() => document.fonts.ready);
		expect(await page.evaluate(() => [...document.fonts].some((font) => font.family.includes('Archivo') && font.status === 'loaded'))).toBe(true);
		for (const link of await page.locator('header a, header button, a.action').filter({ visible: true }).all()) {
			expect((await link.boundingBox())!.height).toBeGreaterThanOrEqual(44);
		}
		await expect(page.getByRole('link', { name: 'Open Discord' })).toHaveAttribute('href', 'https://discord.gg/7dsdcS5m85');
		await expect(page.getByRole('link', { name: 'Source code' })).toHaveAttribute('href', 'https://github.com/mixed-chess-arts/mixed-chess-arts');
	});
}

test('from the home page to any variant through the Variants page', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'See the variants' }).tap();
	await expect(page).toHaveURL('/variants');
	await page.getByRole('button', { name: 'Menu' }).tap();
	await expect(page.getByRole('link', { name: 'Variants', exact: true })).toHaveAttribute('aria-current', 'page');
	await page.keyboard.press('Escape');
	const names = ['Atomic', 'Antichess', 'Western chess', 'Chaturanga', 'Xiangqi', 'Janggi', 'Shogi'];
	await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(names);

	await page.getByRole('link', { name: 'Play chaturanga' }).tap();
	await expect(status(page)).toContainText('Your move.');
	expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
	await page.getByRole('button', { name: 'Menu' }).tap();
	await page.getByRole('link', { name: 'Variants', exact: true }).tap();
	await expect(page).toHaveURL('/variants');

	// One rules page straight to another, without a full load in between.
	await page.getByRole('link', { name: 'How antichess works' }).tap();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Antichess');
	await page.getByRole('button', { name: 'Menu' }).tap();
	await page.getByRole('link', { name: 'Variants', exact: true }).tap();
	await page.getByRole('link', { name: 'How Western chess works' }).tap();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Western chess');
	await expect(page.getByRole('heading', { level: 2, name: 'Special moves' })).toBeVisible();
});

for (const path of ['/variants', '/chess', '/play/chess']) {
	test(`the logo on ${path} leads home, and is big enough to tap`, async ({ page }) => {
		await page.goto(path);
		const logo = page.getByRole('banner').getByRole('link', { name: 'Mixed Chess Arts' });
		for (const width of [320, 360, 390, 1360]) {
			await page.setViewportSize({ width, height: 640 });
			const box = (await logo.boundingBox())!;
			expect(Math.min(box.width, box.height), `size at ${width} px`).toBeGreaterThanOrEqual(44);
			expect((await logo.locator('img').boundingBox())!.x, `logo at ${width} px`).toBe(width < 600 ? 16 : 40);
			expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
		}
		await page.setViewportSize({ width: 360, height: 640 });
		await logo.tap();
		await expect(page).toHaveURL('/');
		await expect(status(page)).toContainText('Tap a white piece');
	});
}

test('the Variants menu opens on hover only, and leads to each variant', async ({ page }) => {
	await page.setViewportSize({ width: 1360, height: 800 });
	await page.goto('/');
	await expect(pieces(page)).toHaveCount(32);
	const nav = page.getByRole('navigation');
	const variants = nav.getByRole('link', { name: 'Variants', exact: true });
	const items = nav.getByRole('listitem');
	/** Chrome reads the mouse once per frame, so moves with no pause between them can be missed. */
	const moveTo = async (x: number, y: number) => {
		await page.waitForTimeout(100);
		await page.mouse.move(x, y);
		await page.waitForTimeout(100);
	};
	await expect(items).toHaveCount(0);

	for (const [name, path] of [['Atomic', '/atomic'], ['Antichess', '/antichess'], ['Western chess', '/chess'], ['Chaturanga', '/chaturanga'], ['Xiangqi', '/xiangqi'], ['Janggi', '/janggi'], ['Shogi', '/shogi']]) {
		await variants.hover();
		await expect(items).toHaveText(['Atomic', 'Antichess', 'Western chess', 'Chaturanga', 'Xiangqi', 'Janggi', 'Shogi']);
		await nav.getByRole('link', { name, exact: true }).click();
		await expect(page).toHaveURL(path);
		await expect(items).toHaveCount(0);
		// Not onto the video: Chrome can lose a test's mouse move while a frame is loading.
		await moveTo(600, 110);
	}

	await variants.hover();
	await expect(items).toHaveCount(7);
	await page.keyboard.press('Escape');
	await expect(items).toHaveCount(0);
	await moveTo(400, 700); // onto the video
	await variants.hover();
	await expect(items).toHaveCount(7);
	await moveTo(400, 700);
	await expect(items).toHaveCount(0);

	// Straight onto a video, with no movement in between.
	await page.goto('/chess');
	await page.getByRole('link', { name: /^Video: / }).click();
	await expect(page.frameLocator('iframe').getByText('video')).toBeVisible();
	await variants.hover();
	await expect(items).toHaveCount(7);
	await moveTo(400, 700);
	await expect(items).toHaveCount(0);

	await variants.click();
	await expect(page).toHaveURL('/variants');
	await page.goto('/');
	await expect(pieces(page)).toHaveCount(32);
	await variants.tap();
	await expect(page).toHaveURL('/variants');
	await expect(items).toHaveCount(0);
});
