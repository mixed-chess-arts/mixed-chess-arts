import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { endsInMate, mateIn, puzzleFor, puzzles, type Puzzle } from '../src/lib/puzzles/index.ts';
import { en } from '../src/lib/text/en.ts';
import { open, solve, square, status } from './solve.ts';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const solver = (puzzle: Puzzle) => (puzzle.position.split(' ')[1] === 'w' ? 'white' : 'black');

/** The first day from 1 January 2027 whose puzzle fits, on a board of eight by eight. */
function dayWith(fits: (puzzle: Puzzle) => boolean): { date: Date; puzzle: Puzzle; moves: string[] } {
	for (let n = 1; n < puzzles.length; n++) {
		const date = new Date(2027, 0, n, 12);
		const puzzle = puzzleFor(date);
		if (['xiangqi', 'janggi', 'shogi'].includes(puzzle.variant)) continue;
		if (fits(puzzle) && puzzle.solution.every((uci) => uci.length === 4)) return { date, puzzle, moves: puzzle.solution };
	}
	throw new Error('No puzzle fits');
}

async function move(page: Page, uci: string, side: string) {
	const board = page.locator('cg-board');
	await board.evaluate((element) => element.scrollIntoView({ block: 'center' }));
	const box = (await board.boundingBox())!;
	const tap = (name: string) => {
		let [x, y] = ['abcdefgh'.indexOf(name[0]), 8 - Number(name[1])];
		if (side === 'black') [x, y] = [7 - x, 7 - y];
		return page.touchscreen.tap(box.x + ((x + 0.5) * box.width) / 8, box.y + ((y + 0.5) * box.width) / 8);
	};
	await tap(uci.slice(0, 2));
	await expect(page.locator('cg-board square.selected')).toHaveCount(1);
	await tap(uci.slice(2, 4));
}

const position = (page: Page) =>
	page.locator('[data-square]').evaluateAll((all) => all.map((each) => each.getAttribute('aria-label')).sort().join());

test.beforeEach(({ page }) => {
	page.on('pageerror', (error) => {
		throw error;
	});
});

for (const [length, side] of [[1, 'white'], [2, 'white'], [2, 'black'], [3, 'white'], [3, 'black']] as const) {
	test(`solves a win in ${length} as ${side}`, async ({ page }) => {
		const { date, puzzle, moves } = dayWith((each) => mateIn(each) === length && solver(each) === side);
		await open(page, date);
		const words = ['', 'one', 'two', 'three'][length];
		const goal = endsInMate(puzzle) ? 'Checkmate' : 'Win';
		await expect(page.getByText(`${side === 'white' ? 'White' : 'Black'} to move. ${goal} in ${words}.`)).toBeVisible();
		for (let i = 0; i < moves.length; i += 2) {
			await move(page, moves[i], side);
			if (i < moves.length - 1) await expect(status(page)).toContainText('Yes. Keep going.');
			if (i < moves.length - 2) {
				await expect(status(page)).toContainText('What now?');
				await page.waitForTimeout(300);
			}
		}
		await expect(status(page)).toContainText('Solved first try.');
		await expect(button(page, 'Hint')).toHaveCount(0);
	});
}

// The ones that have passed were solved here before they went in, and can't change. Skipping them keeps this from growing for ever.
for (const puzzle of puzzles.filter(({ date }) => date >= process.env.TODAY!)) {
	test(`${puzzle.date}: ${puzzle.id} can be solved, and fits a phone`, async ({ page }) => {
		await open(page, new Date(`${puzzle.date}T12:00`));
		expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360);
		await expect(page.getByText('Not every move here is a check.')).toHaveCount(puzzle.quiet ? 1 : 0);
		await expect(page.getByText('From a game the computer played against itself')).toHaveCount(puzzle.source === 'self-play' ? 1 : 0);
		await solve(page, puzzle);
	});
}

for (const days of [1, 2, 1000]) {
	test(`${days} days after the last puzzle, it shows an older one that can be solved`, async ({ page }) => {
		const date = new Date(Date.parse(`${puzzles.at(-1)!.date}T12:00`) + days * 86_400_000);
		const puzzle = puzzles[(days - 1) % puzzles.length];
		await open(page, date);
		await solve(page, puzzle);
	});
}

// At this moment it is already 11 January in Kiribati, and still 9 January in American Samoa.
for (const [timezoneId, date] of [['Pacific/Kiritimati', '2027-01-11'], ['Pacific/Pago_Pago', '2027-01-09']]) {
	test.describe(timezoneId, () => {
		test.use({ timezoneId });
		test('a visitor gets the puzzle for their own date', async ({ page }) => {
			await open(page, new Date('2027-01-10T10:30:00Z'));
			await solve(page, puzzles.find((puzzle) => puzzle.date === date)!);
		});
	});
}

for (const [lang, variant, goal] of [
	['ja', 'shogi', '3手詰め'],
	['ko', 'janggi', '2수 외통'],
	['zh-hans', 'xiangqi', '两步杀']
]) {
	test(`${lang} has its own words for checkmate in ${variant}`, async ({ page }) => {
		const puzzle = puzzles.find((each) => each.variant === variant && mateIn(each) === 2)!;
		await page.clock.setFixedTime(new Date(`${puzzle.date}T12:00`));
		await page.goto(`/${lang}/puzzle`);
		await expect(page.locator('.goal')).toContainText(goal);
	});
}

test('a wrong move is taken back, and a hint names the piece', async ({ page }) => {
	const { date, puzzle, moves } = dayWith((each) => each.variant === 'chess' && mateIn(each) === 2);
	await open(page, date);
	const before = await position(page);

	// Any other move of the right piece is wrong, because there is only one answer.
	const from = square(page, moves[0].slice(0, 2));
	await from.focus();
	await page.keyboard.press('Enter');
	const targets = await page.locator('[data-square][aria-label$="can move here"]').evaluateAll((all) => all.map((each) => (each as HTMLElement).dataset.square!));
	await page.keyboard.press('Escape');
	const wrong = targets.find((each) => each !== moves[0].slice(2, 4))!;
	await move(page, moves[0].slice(0, 2) + wrong, solver(puzzle));
	await expect(status(page)).toContainText('Not that one. Look for checkmate in two.');
	await expect(button(page, 'Hint')).toBeEnabled();
	expect(await position(page)).toBe(before);

	await page.waitForTimeout(300);
	await button(page, 'Hint').tap();
	await expect(status(page)).toContainText(`on ${moves[0].slice(0, 2)}.`);
	await expect(page.locator('svg.ring')).toBeVisible();
	await move(page, moves[0], solver(puzzle));
	await expect(page.locator('svg.ring')).toHaveCount(0);
	await expect(status(page)).toContainText('What now?');
	await page.waitForTimeout(300);
	await move(page, moves[2], solver(puzzle));
	await expect(status(page)).toContainText('Solved after 1 wrong move.');
});

test('shows the symbol of the puzzle’s variant beside its name', async ({ page }) => {
	const { date, puzzle } = dayWith(() => true);
	await open(page, date);
	const name = page.locator('.goal strong');
	await expect(name).toHaveText(en.variants[puzzle.variant]);
	const symbol = name.locator('img');
	await expect.poll(() => symbol.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
	// Small files are built into the page, so compare the drawing itself and not the address.
	// Fetched from here, because the content policy stops the page from fetching it.
	const drawn = await (await fetch(await symbol.evaluate((img: HTMLImageElement) => img.src))).text();
	const shape = (svg: string) => [...svg.matchAll(/ d=["']([^"']+)["']/g)].map((match) => match[1]);
	const expected = shape(readFileSync(`design/symbols/${puzzle.variant}.svg`, 'utf8'));
	expect(expected.length).toBeGreaterThan(0);
	expect(shape(drawn)).toEqual(expected);
});

test('shows the answer, and can start again', async ({ page }) => {
	const { date } = dayWith((puzzle) => mateIn(puzzle) === 3);
	await open(page, date);
	const before = await position(page);
	await button(page, 'Show the answer').tap();
	await expect(status(page)).toContainText('That was the answer.', { timeout: 10_000 });
	await button(page, 'Try again').tap();
	await expect(status(page)).toContainText('then tap where it goes.');
	expect(await position(page)).toBe(before);
});

test('works with only a keyboard', async ({ page }) => {
	const { date, moves } = dayWith((puzzle) => mateIn(puzzle) === 1);
	await open(page, date);
	await square(page, moves[0].slice(0, 2)).focus();
	await page.keyboard.press('Enter');
	await square(page, moves[0].slice(2, 4)).focus();
	await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('Solved first try.');
});

test('tomorrow has a different puzzle, even in a tab left open', async ({ page }) => {
	await open(page, new Date(2027, 0, 1, 23, 59));
	const today = await position(page);
	await page.clock.setFixedTime(new Date(2027, 0, 2, 0, 1));
	await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
	await expect(status(page)).toContainText('Watch');
	await expect(status(page)).toContainText('then tap where it goes.');
	expect(await position(page)).not.toBe(today);
});

test('is linked from the home page and the header, and never loads the engine', async ({ page }) => {
	const engine: string[] = [];
	page.on('request', (request) => /stockfish/.test(request.url()) && engine.push(request.url()));
	await page.goto('/');
	await page.getByRole('link', { name: 'Solve today’s puzzle' }).tap();
	await expect(page).toHaveURL('/puzzle');
	await page.getByRole('button', { name: 'Menu' }).tap();
	await expect(page.getByRole('link', { name: 'Puzzle', exact: true })).toHaveAttribute('aria-current', 'page');
	await page.keyboard.press('Escape');
	await expect(status(page)).toContainText('then tap where it goes.');
	expect(engine).toEqual([]);
});

test('the header fits on every phone', async ({ page }) => {
	await page.goto('/puzzle');
	await page.evaluate(() => document.fonts.ready);
	for (const width of [320, 360, 389, 390, 412, 599, 600]) {
		await page.setViewportSize({ width, height: 700 });
		expect(await page.evaluate(() => document.documentElement.scrollWidth), `at ${width} px`).toBe(width);
		const last = (await page.locator('header nav').locator('a, button').filter({ visible: true }).last().boundingBox())!;
		expect(last.x + last.width).toBeLessThanOrEqual(width);
		await expect(page.getByRole('link', { name: 'Mixed Chess Arts' })).toHaveCount(1);
	}
});

test('the puzzle page names no other site, and neither does its data', async ({ page }) => {
	const code: Promise<string>[] = [];
	page.on('response', (response) => /\.js$/.test(response.url()) && code.push(response.text()));
	await page.goto('/puzzle');
	await expect(page.getByText(/^From a (real )?game/)).toBeVisible();
	await page.waitForLoadState('networkidle');
	expect(code.length).toBeGreaterThan(10);
	// The content policy is the same on every page, and names Lichess for the passport. It says nothing about the puzzle.
	const html = (await page.content()).replace(/<meta http-equiv="content-security-policy"[^>]*>/, '');
	expect([html, ...(await Promise.all(code))].filter((text) => /lichess|chess\.com|pychess/i.test(text))).toEqual([]);
});
