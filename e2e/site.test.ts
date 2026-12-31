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

test('the home page board can be played straight away, and the computer replies', async ({ page }) => {
	await page.goto('/');
	await expect(pieces(page)).toHaveCount(32);
	await expect(status(page)).toContainText('Your move.');

	await move(page, 'e2e4');
	await expect(status(page)).toContainText('Black is thinking.');
	await expect(status(page)).toContainText('Your move.');
	await expect(square(page, 'e4')).toHaveAccessibleName('e4, white pawn');

	// Undo goes back to your own last turn, not the computer's.
	await page.getByRole('button', { name: 'Undo' }).tap();
	await expect(status(page)).toContainText('Your move.');
	await expect(square(page, 'e2')).toHaveAccessibleName('e2, white pawn');
	await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('undo while the computer is thinking cancels its reply', async ({ page }) => {
	await page.goto('/');
	await expect(pieces(page)).toHaveCount(32);
	await move(page, 'e2e4');
	await page.getByRole('button', { name: 'Undo' }).tap();
	await page.waitForTimeout(1000);
	await expect(status(page)).toContainText('Your move.');
	await expect(page.getByRole('button', { name: 'Undo' })).toBeDisabled();
});

test('the home page game can be won', async ({ page }) => {
	// The same "random" numbers every time, so the computer plays the same game.
	await page.addInitScript(() => (Math.random = () => 0));
	await page.goto('/');
	await expect(pieces(page)).toHaveCount(32);
	for (const uci of ['g1f3', 'f3e5']) {
		await move(page, uci);
		await expect(status(page)).toContainText('Black is thinking.');
		await expect(status(page)).toContainText('Your move.');
		await page.waitForTimeout(300);
	}
	await move(page, 'e5f7');
	await expect(status(page)).toContainText('You win.');
	await expect(status(page)).toContainText('The black king exploded.');
});

test('the rules page shows seven pictures and leads to both boards', async ({ page }) => {
	await page.goto('/');
	await page.getByRole('link', { name: 'How atomic works' }).tap();
	await expect(page).toHaveURL('/atomic');
	await expect(page.getByRole('img', { name: /./ }).filter({ has: page.locator('svg') })).toHaveCount(7);
	await expect(page.getByRole('link', { name: 'Variants', exact: true })).toHaveAttribute('aria-current', 'true');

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
	await expect(status(page)).toContainText('Your move.');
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
	const video = page.getByTitle('Video: atomic chess rules in 1 minute');
	await expect(video).toHaveAttribute('src', /\/embed\/q-BrlAWd2ZA/);
	for (const [width, height] of [[320, 568], [360, 640], [640, 360], [768, 1024], [1360, 860]]) {
		await page.setViewportSize({ width, height });
		const box = (await video.boundingBox())!;
		expect(box.width / box.height, `shape at ${width} px`).toBeCloseTo(16 / 9, 1);
		expect(box.x + box.width, `width at ${width} px`).toBeLessThanOrEqual(width);
		expect(box.height, `height at ${width} px`).toBeLessThanOrEqual(height);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
	}
});

for (const path of ['/', '/variants', '/atomic', '/puzzle', '/play/atomic', '/play/atomic/friend']) {
	test(`${path} fits 360 px, uses Archivo and links to the Discord and the source`, async ({ page }) => {
		await page.goto(path);
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
		await page.evaluate(() => document.fonts.ready);
		expect(await page.evaluate(() => [...document.fonts].some((font) => font.family.includes('Archivo') && font.status === 'loaded'))).toBe(true);
		for (const link of await page.locator('header a, a.action').all()) {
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
	await expect(page.getByRole('link', { name: 'Variants', exact: true })).toHaveAttribute('aria-current', 'page');
	const names = ['Atomic', 'Antichess', 'Western chess', 'Chaturanga', 'Xiangqi', 'Janggi', 'Shogi'];
	await expect(page.getByRole('main').getByRole('heading', { level: 2 })).toHaveText(names);

	await page.getByRole('link', { name: 'Play chaturanga' }).tap();
	await expect(status(page)).toContainText('Your move.');
	expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
	await page.getByRole('link', { name: 'Variants', exact: true }).tap();
	await expect(page).toHaveURL('/variants');

	// One rules page straight to another, without a full load in between.
	await page.getByRole('link', { name: 'How antichess works' }).tap();
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Antichess');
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
		await expect(status(page)).toContainText('Your move.');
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
