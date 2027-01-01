import { readFileSync } from 'node:fs';
import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { overflowing } from './layout.ts';

const games = {
	chess: 'e2e4 e7e5 f1c4 b8c6 g1f3 g8f6 e1g1 f6e4 d2d4 e5d4 f3d4 c6d4 d1d4 e4f6 d4e5',
	antichess: 'e2e3 b7b5 f1b5 c8a6 b5d7 d8d7 d1g4 d7d2 c1d2 a6f1 g4g7 f8g7 e1f1 g7b2',
	atomic: 'g1f3 a7a6 f3g5 a6a5 g5f7',
	chaturanga: 'g1h3 h7h6 h3f4 c8e6 f4e6 g8f6 e6g7',
	xiangqi: 'h3h5 h8h1 b3e3 b8b7 e3e7 a10a9 h5e5',
	janggi: 'e2e2 e9e10 i1i2 d10d9 i2f2 e10d10 a4a5',
	shogi: 'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 B@b4 h6h5 b4e7+'
};
const names = { chess: 'Western chess', antichess: 'Antichess', atomic: 'Atomic', chaturanga: 'Chaturanga', xiangqi: 'Xiangqi', janggi: 'Janggi', shogi: 'Shogi' };

const board = (page: Page) => page.getByRole('main').getByRole('grid');
const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: typeof name === 'string' });

async function open(page: Page, path = '/analysis') {
	await page.goto(path);
	await expect(page.locator('cg-board piece').first()).toBeVisible();
}

async function paste(page: Page, text: string) {
	await page.getByLabel('Or paste a game').fill(text);
	await button(page, 'Open').tap();
}

/** What is on every square, as a screen reader hears it. Marks on the last move are left out. */
const squares = (page: Page) =>
	board(page).locator('[data-square]').evaluateAll((all) => all.map((each) => each.getAttribute('aria-label')!.replace(/, (moved from here|just moved|in check)/g, '')));

async function press(page: Page, list: string) {
	for (const square of list.split(' ')) {
		await page.locator(`[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(100);
	}
}

for (const [variant, moves] of Object.entries(games)) {
	test(`${variant}: steps back to the start and forward again, on screen`, async ({ page }) => {
		await open(page);
		await button(page, names[variant as keyof typeof names]).tap();
		const start = await squares(page);
		await paste(page, moves);
		const count = moves.split(' ').length;
		await expect(page.locator('[aria-current=step]')).toHaveCount(1);
		const seen = [await squares(page)];
		for (let n = 1; n <= count; n++) {
			await button(page, 'Back').tap();
			seen.unshift(await squares(page));
		}
		expect(seen[0]).toEqual(start);
		await expect(button(page, 'Back')).toHaveAttribute('aria-disabled', 'true');
		for (let n = 1; n <= count; n++) {
			await button(page, 'Forward').tap();
			expect(await squares(page)).toEqual(seen[n]);
		}
		await expect(button(page, 'Forward')).toHaveAttribute('aria-disabled', 'true');
		expect(await overflowing(page)).toEqual([]);
	});
}

test('the arrow keys step, Home and End jump, and the board keeps its own arrow keys', async ({ page }) => {
	await open(page);
	await paste(page, `[Variant "Standard"]\n\n${games.chess}`);
	const now = page.locator('[aria-current=step]');
	await expect(now).toHaveText('Qe5+');
	await page.keyboard.press('ArrowLeft');
	await expect(now).toHaveText('Nf6');
	await page.keyboard.press('Home');
	await expect(now).toHaveCount(0);
	await page.keyboard.press('ArrowRight');
	await expect(now).toHaveText('e4');
	await page.keyboard.press('End');
	await expect(now).toHaveText('Qe5+');
	await page.locator('[data-square=e4]').focus();
	await page.keyboard.press('ArrowLeft');
	await expect(page.locator('[data-square=d4]')).toBeFocused();
	await expect(now).toHaveText('Qe5+');
	await page.getByLabel('Or paste a game').focus();
	await page.keyboard.press('Home');
	await expect(now).toHaveText('Qe5+');
});

test('another move keeps the game safe, and there is a way back to it', async ({ page }) => {
	await open(page);
	await paste(page, '1. e4 e5 2. Nf3 Nc6');
	await button(page, 'e4').tap();
	await press(page, 'c7 c5');
	await expect(page.locator('[aria-current=step]')).toHaveText('c5');
	await expect(page.getByText('Your line')).toBeVisible();
	await button(page, 'Back to the game').tap();
	await expect(page.locator('[aria-current=step]')).toHaveText('e4');
	await expect(button(page, 'Nc6')).toBeVisible();
	await expect(page.getByRole('status')).toBeFocused();
});

test('a finished game opens with one tap, and its link opens again after a reload', async ({ page }) => {
	await page.goto('/play/atomic/friend');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await expect(page.getByRole('link', { name: 'Look through this game' })).toHaveCount(0);
	await press(page, 'g1 f3 a7 a6 f3 e5 a6 a5 e5 f7');
	await page.getByRole('link', { name: 'Look through this game' }).tap();
	await expect(page).toHaveURL(/\/analysis#/);
	expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
	await expect(page.getByRole('status')).toContainText('The black king exploded.');
	await page.reload();
	await expect(page.locator('[aria-current=step]')).toHaveText('Nxf7');
});

test('a game still being played against someone elsewhere does not open', async ({ page }) => {
	const link = (result: object | null) => {
		const record = { version: 1, variant: 'chess', moves: 'e2e4 e7e5', result, players: { white: { kind: 'person' }, black: { kind: 'person' } }, from: 'challenge' };
		return `/analysis#${Buffer.from(JSON.stringify(record)).toString('base64url')}`;
	};
	await open(page, link(null));
	await expect(page.getByRole('alert').first()).toHaveText('This game is still being played. You can look through it once it is over.');
	await expect(page.getByText('No moves yet.')).toBeVisible();
	// The same page, with another game in its address.
	await page.evaluate((hash) => (location.hash = hash), link({ winner: 'white', reason: 'resigned' }).split('#')[1]);
	await expect(page.getByText('How the game ended: Black resigned. White wins.')).toBeVisible();
});

test('says what is wrong with something pasted, and keeps the game on the board', async ({ page }) => {
	await open(page);
	await paste(page, '[Variant "Standard"]\n\n1. e4 e5 2. Nf3 Nf3');
	const alert = page.getByRole('alert');
	await expect(alert).toHaveText('Move 2 for Black went wrong: “Nf3” is not possible there.');
	await paste(page, '[Variant "Crazyhouse"]\n\n1. e4');
	await expect(alert).toHaveText('We don’t have this variant: Crazyhouse.');
	await paste(page, '4k3/8/8/8/8/8/8/4K3/9 w - - 0 1');
	await expect(alert).toContainText('not a position we can read in Atomic');
	expect(await overflowing(page)).toEqual([]);
	await paste(page, '1. e4');
	await expect(alert).toHaveText('');
	await expect(page.locator('[aria-current=step]')).toHaveText('e4');
});

test('the engine is off until asked, draws its best move, and its lines can be played through', async ({ page }) => {
	const loaded: string[] = [];
	// The dev server also asks for small files that only hold addresses. Those have `url` in theirs.
	page.on('request', (request) => /stockfish(?!.*[?&]url)/.test(request.url()) && loaded.push(request.url()));
	await open(page);
	await paste(page, 'g1f3 a7a6 f3e5 b7b6');
	await page.waitForTimeout(500);
	expect(loaded).toEqual([]);
	await expect(page.locator('[data-arrow]')).toHaveCount(0);

	await button(page, 'Turn on the engine').tap();
	await expect(page.getByText('White wins in 1.').first()).toBeVisible({ timeout: 15_000 });
	await expect(page.locator('[data-arrow]')).toHaveAttribute('data-arrow', /^e5[df]7$/);
	expect(loaded.length).toBeGreaterThan(0);
	expect(await overflowing(page)).toEqual([]);
	const { violations } = await new AxeBuilder({ page }).analyze();
	expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);

	await button(page, /^White wins in 1\. Nx/).first().tap();
	await expect(page.getByRole('status')).toContainText('White wins.');
	await expect(page.getByText('The game is over, so there is nothing to work out.')).toBeVisible();
	await button(page, 'Back to the game').tap();
	await expect(page.getByText('White wins in 1.').first()).toBeVisible();
	await button(page, 'Turn off the engine').tap();
	await expect(page.locator('[data-arrow]')).toHaveCount(0);
});

test('the engine stops when the tab is hidden, and when the position changes', async ({ page }) => {
	// Counts what the engine is told.
	await page.addInitScript(() => {
		const told: string[] = ((window as unknown as { told: string[] }).told = []);
		let real: ((options: object) => Promise<{ postMessage: (command: string) => void }>) | undefined;
		Object.defineProperty(window, 'Stockfish', {
			configurable: true,
			get: () => real && (async (options: object) => {
				const engine = await real!(options);
				const send = engine.postMessage.bind(engine);
				engine.postMessage = (command) => (told.push(command), send(command));
				return engine;
			}),
			set: (value) => (real = value)
		});
	});
	const told = (start: string) => page.evaluate((start) => (window as unknown as { told: string[] }).told.filter((each) => each.startsWith(start)).length, start);
	const hide = (hidden: boolean) => page.evaluate((hidden) => {
		Object.defineProperty(document, 'hidden', { configurable: true, value: hidden });
		document.dispatchEvent(new Event('visibilitychange'));
	}, hidden);
	await open(page);
	await button(page, 'Turn on the engine').tap();
	await expect.poll(() => told('go'), { timeout: 15_000 }).toBe(1);
	await hide(true);
	await page.waitForTimeout(500);
	const stops = await told('stop');
	expect(stops).toBeGreaterThan(1);
	expect(await told('go')).toBe(1);
	await hide(false);
	await expect.poll(() => told('go')).toBe(2);
	await press(page, 'e2 e4');
	await expect.poll(() => told('go')).toBe(3);
	expect(await told('stop')).toBeGreaterThan(stops);
});

test('finds turning points, shows how far it has got, and can be cancelled', async ({ page }) => {
	await open(page);
	await paste(page, `[Variant "Standard"]\n\n1. f3 e5 2. g4 Qh4#`);
	await button(page, 'Find turning points').tap();
	await expect(page.getByRole('progressbar')).toBeVisible();
	await button(page, 'Cancel').tap();
	await expect(page.getByRole('progressbar')).toHaveCount(0);
	await button(page, 'Find turning points').tap();
	const point = button(page, /^2\. g4 White’s chance went from \d+% to 0%\./);
	await expect(point).toBeVisible({ timeout: 20_000 });
	await point.tap();
	await expect(page.locator('[aria-current=step]')).toContainText('g4');
	await expect(page.locator('[aria-current=step]')).toContainText('turning point');
});

test('copies a link, a position, and moves for a puzzle video', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	const copied = () => page.evaluate(() => navigator.clipboard.readText());
	await open(page);
	await paste(page, games.atomic);
	await button(page, 'Copy link').tap();
	await expect(page.getByText('Copied.')).toBeVisible();
	const link = await copied();
	await button(page, 'First position').tap();
	await button(page, 'Forward').tap();
	await button(page, 'Copy position').tap();
	await expect.poll(copied).toMatch(/^rnbqkbnr\/pppppppp\/8\/8\/8\/5N2\/PPPPPPPP\/RNBQKB1R b /);
	await button(page, 'Copy for a puzzle video').tap();
	await expect.poll(copied).toContain('"solution"');
	expect(JSON.parse(await copied())).toMatchObject({ variant: 'atomic', solution: games.atomic.split(' ').slice(1) });
	await page.goto('/');
	await open(page, link);
	await expect(page.locator('[aria-current=step]')).toHaveText('Nxf7');
});

test('saves pictures of exactly the right size, in black, white and grey', async ({ page }) => {
	await open(page);
	await paste(page, `[Variant "Shogi"]\n\n${games.shogi}`);
	for (const [width, height] of [[1920, 1080], [1080, 1920]]) {
		const waiting = page.waitForEvent('download');
		await button(page, new RegExp(`${width} × ${height}`)).tap();
		const download = await waiting;
		expect(download.suggestedFilename()).toBe(`shogi-9-${width}x${height}.png`);
		const png = readFileSync(await download.path());
		expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height]);
		const seen = await page.evaluate(async (data) => {
			const image = new Image();
			image.src = `data:image/png;base64,${data}`;
			await image.decode();
			const canvas = Object.assign(document.createElement('canvas'), { width: image.width, height: image.height });
			const pen = canvas.getContext('2d')!;
			pen.drawImage(image, 0, 0);
			const { data: pixels } = pen.getImageData(0, 0, image.width, image.height);
			let dark = 0;
			let coloured = 0;
			for (let n = 0; n < pixels.length; n += 4) {
				if (pixels[n] < 60) dark++;
				if (Math.max(pixels[n], pixels[n + 1], pixels[n + 2]) - Math.min(pixels[n], pixels[n + 1], pixels[n + 2]) > 8) coloured++;
			}
			return { dark: dark / (pixels.length / 4), coloured };
		}, png.toString('base64'));
		expect(seen.coloured).toBe(0);
		expect(seen.dark).toBeGreaterThan(0.04);
	}
});

test('the clean view shows only the board, steps with the keys, and closes with Escape', async ({ page }) => {
	await open(page);
	await paste(page, games.atomic);
	await button(page, 'Only the board').tap();
	const dialog = page.getByRole('dialog', { name: 'Only the board' });
	await expect(dialog.locator('cg-board piece').first()).toBeVisible();
	const controls = dialog.locator('.controls');
	await expect(controls).toHaveCSS('opacity', '0', { timeout: 5000 });
	await page.keyboard.press('ArrowLeft');
	await expect(dialog.locator('[data-square=g5]')).toHaveAccessibleName(/white knight/);
	await expect(controls).toHaveCSS('opacity', '0');
	const box = (await dialog.locator('cg-board').boundingBox())!;
	expect(box.width).toBeGreaterThan(350);
	await page.keyboard.press('Escape');
	await expect(dialog).toHaveCount(0);
	await expect(page.locator('[aria-current=step]')).toHaveText('a5');
});

test('nothing is left in English with a game, the engine and its lines on show', async ({ page }) => {
	await page.goto('/ja/analysis');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await page.locator('textarea').fill('a3a4 g7g6 g3g4 h8c3+ b2c3');
	await button(page, '開く').tap();
	await button(page, 'エンジンを使う').tap();
	await expect(page.getByText('最善の手順')).toBeVisible();
	await expect(page.locator('[data-arrow]')).toHaveCount(1, { timeout: 15_000 });
	const left = await page.locator('main').evaluate((main) => {
		const walker = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
		const found: string[] = [];
		while (walker.nextNode()) if (!walker.currentNode.parentElement!.closest('[translate=no], script, style')) found.push(walker.currentNode.textContent!);
		return found.filter((text) => /[a-z]{3}/i.test(text.replace(/Lichess|PyChess|Home|End|Enter|Esc/g, '')));
	});
	expect(left).toEqual([]);
	expect(await overflowing(page)).toEqual([]);
});
