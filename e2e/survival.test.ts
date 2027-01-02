import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { variantAt } from '../src/lib/survival/order.ts';
import { finishedIn } from './finished.ts';
import { overflowing } from './layout.ts';

const names = { chess: 'Western chess', antichess: 'Antichess', atomic: 'Atomic', chaturanga: 'Chaturanga', xiangqi: 'Xiangqi', janggi: 'Janggi', shogi: 'Shogi' };
const all = Object.keys(names) as (keyof typeof names)[];

const status = (page: Page) => page.getByRole('status');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const heading = (page: Page) => page.getByRole('heading', { level: 1 });
const square = (page: Page, name: string) => page.locator(`[data-square=${name}]`);
const clock = (page: Page) => page.getByRole('timer').locator('strong');
const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('survival-run')!));

interface Playing {
	variant: string;
	side?: 'white' | 'black';
	start?: string;
	moves?: string;
	level?: number;
	/** Milliseconds you have left, with your clock running. Leave out for no clock. */
	left?: number;
}

/** A saved run, in the middle of a game unless `playing` is left out. */
function run(playing?: Playing, more: object = {}): string {
	const { variant = '', side = 'white', start, moves = '', level = 1, left } = playing ?? {};
	const computer = { kind: 'computer', level };
	const person = { kind: 'person' };
	const players = side === 'white' ? { white: person, black: computer } : { white: computer, black: person };
	const clock = left === undefined ? null : { bonus: 3000, left: { white: left, black: left }, moved: { white: true, black: true }, running: side, since: null };
	return JSON.stringify({
		version: 1, accepted: all, timed: left !== undefined, seed: 'test', today: false, bouts: [], best: 0, ended: false, lost: null,
		playing: playing ? { side, clock, record: JSON.stringify({ version: 1, variant, start, moves, result: null, players, from: 'survival' }) } : null,
		...more
	});
}

/** Opens the page as someone who left in the middle of this run. */
async function open(page: Page, text?: string, path = '/survival') {
	if (text) {
		await page.goto('/privacy'); // the same site, so it shares storage
		await page.evaluate((value) => localStorage.setItem('survival-run', value), text);
	}
	await page.goto(path);
}

async function press(page: Page, squares: string) {
	for (const name of squares.split(' ')) {
		await square(page, name).focus();
		await page.keyboard.press('Enter');
	}
}

const problems: string[] = [];
test.beforeEach(({ page }) => {
	problems.length = 0;
	page.on('pageerror', (error) => problems.push(String(error)));
	page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
	page.on('dialog', (dialog) => dialog.accept());
});
test.afterEach(() => expect(problems).toEqual([]));

/** Atomic, where White's knight can blow up the king at once. */
const winning = { variant: 'atomic', moves: 'g1f3 a7a6 f3e5 b7b6' };
/** White's queen can only move to f7 by leaving Black with no legal move. */
const drawing = { variant: 'chess', start: '7k/8/6K1/8/8/8/8/5Q2 w - - 0 1' };
/** White has one legal move, and then Black's rook mates. */
const losing = { variant: 'chess', start: '6k1/8/8/8/8/1r6/r7/7K w - - 0 1', level: 13 };

test('you choose at least two variants, and each choice has its own best', async ({ page }) => {
	await page.goto('/privacy');
	await page.evaluate(() => localStorage.setItem('survival-bests', '{"7-timed":4,"3-relaxed":2}'));
	await page.goto('/survival');
	await expect(button(page, 'Start')).toBeEnabled();
	await expect(page.getByText('Your best: 4')).toBeVisible();
	for (const name of ['Atomic', 'Antichess', 'Western chess', 'Chaturanga']) await page.getByRole('checkbox', { name }).uncheck();
	await expect(page.getByText('3 variants')).toBeVisible();
	await expect(page.getByText('No best yet')).toBeVisible();
	await page.getByRole('radio', { name: /Relaxed/ }).check();
	await expect(page.getByText('Your best: 2')).toBeVisible();
	await page.getByRole('checkbox', { name: 'Xiangqi' }).uncheck();
	await page.getByRole('checkbox', { name: 'Janggi' }).uncheck();
	await expect(page.getByText('Choose at least two.')).toBeVisible();
	await expect(button(page, 'Start')).toBeDisabled();
	await page.getByRole('checkbox', { name: 'Janggi' }).check();
	await button(page, 'Start').tap();
	await expect(heading(page)).toHaveText('Round 1');
	await expect(page.getByRole('heading', { level: 2, name: /Janggi|Shogi/ })).toBeVisible();
	expect(await saved(page)).toMatchObject({ accepted: ['janggi', 'shogi'], timed: false });
});

test('a win adds one, and the next game waits for a tap', async ({ page }) => {
	await open(page, run(winning));
	await expect(heading(page)).toHaveText('Atomic');
	await press(page, 'e5 f7');
	await expect(status(page)).toContainText('You win. The black king exploded.');
	expect(await page.evaluate(() => localStorage.getItem('survival-bests'))).toBe('{"7-relaxed":1}');
	await button(page, 'Next challenger').tap();
	await expect(heading(page)).toHaveText('Round 2');
	await expect(heading(page)).toBeFocused();
	await expect(page.getByText('You have beaten 1.')).toBeVisible();
	await expect(page.getByText('The Guesser')).toBeVisible();
	await page.waitForTimeout(1500);
	expect((await saved(page)).playing).toBe(null);
});

test('a draw keeps the throne and adds nothing', async ({ page }) => {
	await open(page, run(drawing));
	await press(page, 'f1 f7');
	await expect(status(page)).toContainText('Draw. You keep the throne.');
	await button(page, 'Next challenger').tap();
	await expect(heading(page)).toHaveText('Round 2');
	await expect(page.getByText('You have not beaten anyone yet.')).toBeVisible();
	await expect(page.getByText('The Newcomer')).toBeVisible();
	expect(await page.evaluate(() => localStorage.getItem('survival-bests'))).toBe(null);
});

test('a loss ends the run, even if you reload, and the result can be shared', async ({ page, context }) => {
	await context.grantPermissions(['clipboard-read', 'clipboard-write']);
	await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
	const bouts = [{ variant: 'atomic', step: 1, outcome: 'won' }, { variant: 'shogi', step: 2, outcome: 'drawn' }, { variant: 'janggi', step: 2, outcome: 'won' }];
	await open(page, run(losing, { bouts, best: 1 }));
	await press(page, 'h1 g1');
	await expect(status(page)).toContainText('You lose. Your run is over. Checkmate.', { timeout: 15_000 });
	expect(await saved(page)).toMatchObject({ ended: true, playing: null });
	await page.reload();
	await expect(heading(page)).toHaveText('2 challengers beaten');
	await expect(page.getByText('That is a new best.')).toBeVisible();
	await expect(page.getByRole('listitem').filter({ hasText: 'The Newcomer' })).toContainText('Atomic');
	await expect(page.getByText('Draws: 1')).toBeVisible();
	await expect(page.getByText('The Machine')).toBeVisible();
	await button(page, 'Share').tap();
	await expect(status(page)).toHaveText('Copied.');
	expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/^I lasted 2 in MCA survival\. All seven variants\. https:.+\/survival$/);
	await button(page, 'New run').tap();
	await expect(heading(page)).toHaveText('Survival');
	await expect(page.getByRole('radio', { name: /Relaxed/ })).toBeChecked();
});

test('each game is counted once, and not again after a reload', async ({ page }) => {
	const finished = await finishedIn(page);
	await open(page, run(winning));
	await press(page, 'e5 f7');
	const won = { variant: 'atomic', result: { winner: 'white', reason: 'king-exploded' }, you: 'white', from: 'survival' };
	await expect.poll(() => finished).toEqual([won]);
	await page.reload();
	await expect(heading(page)).toBeVisible();
	await page.waitForTimeout(500);
	expect(finished).toEqual([won]);
});

test('says so when the result can’t be copied', async ({ page }) => {
	await page.addInitScript(() => {
		Object.defineProperty(navigator, 'share', { value: undefined });
		Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new DOMException('No', 'NotAllowedError')) } });
	});
	await open(page, run(undefined, { ended: true }));
	await button(page, 'Share').tap();
	await expect(status(page)).toHaveText('Your browser did not allow copying.');
});

test('the rules open beside the game, which waits', async ({ page, context }) => {
	await open(page, run({ variant: 'chess', moves: 'e2e4 e7e5', left: 200_000 }));
	await expect(heading(page)).toHaveText('Western chess');
	const opened = context.waitForEvent('page');
	await page.getByRole('link', { name: 'How Western chess works' }).tap();
	await expect((await opened).getByRole('heading', { level: 1 })).toHaveText('Western chess');
	await expect(page).toHaveURL('/survival');
	await press(page, 'g1 f3');
	await expect(square(page, 'f3')).toHaveAccessibleName(/white knight/);
});

test('the game that beat you opens on the analysis board, and the result is still there afterwards', async ({ page }) => {
	await open(page, run(losing));
	await press(page, 'h1 g1');
	await expect(status(page)).toContainText('Your run is over.', { timeout: 15_000 });
	await button(page, 'See how you did').tap();
	await page.getByRole('link', { name: 'Look at the game that beat you' }).tap();
	await expect(page).toHaveURL(/\/analysis#/);
	await expect(heading(page)).toHaveText('Analysis board');
	await expect(status(page).first()).toContainText('Checkmate.');
	await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0);
	await page.goBack();
	await expect(heading(page)).toHaveText('0 challengers beaten');
});

test('closing the page in a game stops the clock, and brings back the same position', async ({ page }) => {
	await open(page, run({ variant: 'chess', moves: 'e2e4 e7e5', left: 200_000 }));
	await press(page, 'g1 f3');
	await expect(status(page)).toContainText('Your move.', { timeout: 15_000 });
	await page.waitForTimeout(1200);
	const board = () => page.locator('[data-square]').evaluateAll((squares) => squares.map((each) => each.getAttribute('aria-label')));
	const before = await board();
	await page.goto('/privacy');
	const { clock: stopped } = (await saved(page)).playing;
	expect(stopped.since).toBe(null);
	expect(stopped.left.white).toBeLessThan(203_000);
	await page.waitForTimeout(2500);
	await page.goto('/survival');
	await expect(status(page)).toContainText('Your move.');
	expect(await board()).toEqual(before);
	const [minutes, seconds] = (await clock(page).innerText()).split(':').map(Number);
	expect(stopped.left.white - (minutes * 60 + seconds) * 1000).toBeLessThan(2000);
	const shown = await clock(page).innerText();
	await expect(clock(page)).not.toHaveText(shown); // and it goes on from there
});

test('reloading while the challenger thinks does not skip its turn', async ({ page }) => {
	await open(page, run({ variant: 'chess', moves: 'e2e4' }));
	await expect(status(page)).toContainText('Your move.', { timeout: 15_000 });
	expect(JSON.parse((await saved(page)).playing.record).moves.split(' ')).toHaveLength(2);
});

test('running out of time loses, and the last half minute is announced', async ({ page }) => {
	await open(page, run({ variant: 'chess', moves: 'e2e4 e7e5', left: 31_000 }));
	await expect(page.getByText('30 seconds left.')).toBeAttached();
	await open(page, run({ variant: 'chess', moves: 'e2e4 e7e5', left: 1500 }));
	await expect(status(page)).toContainText('You lose. Your run is over. White ran out of time.');
	await button(page, 'See how you did').tap();
	await expect(heading(page)).toHaveText('0 challengers beaten');
});

test('today’s run has the same order everywhere', async ({ browser }) => {
	const today = new Date().toISOString().slice(0, 10);
	for (const timezoneId of ['Pacific/Kiritimati', 'Pacific/Honolulu']) {
		const context = await browser.newContext({ timezoneId });
		const page = await context.newPage();
		await page.goto('/survival');
		await expect(page.getByText('Same order for everyone today.')).toBeVisible();
		await button(page, 'Today’s run').click();
		await expect(page.getByRole('heading', { level: 2 }).first()).toHaveText(names[variantAt(today, all, 0)]);
		expect(await saved(page)).toMatchObject({ today: true, seed: today, accepted: all });
		await context.close();
	}
});

test('janggi: your own swap is where you see it, and you can pass', async ({ page }) => {
	// A seed whose first variant is janggi.
	const seed = Array.from({ length: 99 }, (_, n) => `${n}`).find((each) => variantAt(each, all, 0) === 'janggi')!;
	await open(page, run(undefined, { seed }));
	await button(page, 'Left').tap();
	await expect(button(page, 'Left')).toHaveAttribute('aria-pressed', 'true');
	await button(page, 'Play Black').tap();
	// Black sees the board from the other end, so the left is file i.
	await expect(square(page, 'h10')).toHaveAccessibleName(/black elephant/);
	await expect(square(page, 'g10')).toHaveAccessibleName(/black horse/);
	await expect(square(page, 'b10')).toHaveAccessibleName(/black horse/);
	await expect(square(page, 'b1')).toHaveAccessibleName(/white horse/);
	await expect(status(page)).toContainText('Your move.', { timeout: 15_000 });
	await button(page, 'Pass').tap();
	await expect(status(page)).toContainText('Black passes.');
});

test('a second tab takes over, and the first can take it back', async ({ page, context }) => {
	await open(page, run(winning));
	await expect(status(page)).toContainText('Your move.');
	const second = await context.newPage();
	await second.goto('/survival');
	await expect(page.getByText('Survival is open in another tab.')).toBeVisible();
	await expect(status(second)).toContainText('Your move.');
	await press(second, 'e5 f7');
	await expect(status(second)).toContainText('You win.');
	await page.bringToFront();
	await button(page, 'Carry on here').tap();
	await expect(page.getByText('You have beaten 1.')).toBeVisible();
	await expect(second.getByText('Survival is open in another tab.')).toBeVisible();
});

test('says so when the browser will not save', async ({ page }) => {
	await page.addInitScript(() => (Storage.prototype.setItem = () => { throw new DOMException('No room', 'QuotaExceededError'); }));
	await page.goto('/survival');
	await button(page, 'Start').tap();
	await expect(page.getByText('This browser is not letting the site save.')).toBeVisible();
});

test('the engine loads only once a game starts, and can fail and try again', async ({ page }) => {
	/** The engine itself. The dev server has small modules beside it that only hold its address. */
	const engine = /stockfish[^/]*\.wasm(?!.*[?&]url)/;
	const seen: string[] = [];
	page.on('request', (request) => engine.test(request.url()) && seen.push(request.url()));
	await page.route(engine, (route) => route.abort());
	await open(page, run(undefined));
	await expect(button(page, 'Play Black')).toBeVisible();
	expect(seen).toEqual([]);
	await button(page, 'Play Black').tap();
	await expect(status(page)).toContainText('The computer could not reply.', { timeout: 20_000 });
	expect(problems.length).toBeGreaterThan(0);
	problems.length = 0;
	await page.unroute(engine);
	await button(page, 'Try again').tap();
	await expect(status(page)).toContainText('Your move.', { timeout: 20_000 });
});

test('a whole round with the keyboard alone', async ({ page }) => {
	await open(page);
	await expect(button(page, 'Start')).toBeEnabled();
	const tabTo = async (name: string) => {
		for (let n = 0; n < 60; n++) {
			await page.keyboard.press('Tab');
			if ((await page.locator(':focus').textContent())?.trim() === name) return;
		}
		throw new Error(`The Tab key never reached ${name}`);
	};
	await tabTo('Start');
	await page.keyboard.press('Enter');
	await expect(heading(page)).toBeFocused();
	await tabTo('Play White');
	await page.keyboard.press('Enter');
	await expect(heading(page)).toBeFocused();
	await expect(status(page)).toContainText('Your move.');
	await tabTo('Resign');
	await page.keyboard.press('Enter');
	await expect(status(page)).toBeFocused();
	await tabTo('See how you did');
	await page.keyboard.press('Enter');
	await expect(heading(page)).toBeFocused();
	await tabTo('New run');
	await page.keyboard.press('Enter');
	await expect(heading(page)).toHaveText('Survival');
});

/** Words outside the made-up language's brackets. languages.test.ts explains it, and checks the lobby. */
const leftovers = (page: Page) =>
	page.evaluate(() => {
		const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
		const found: string[] = [];
		while (walker.nextNode()) {
			let text = walker.currentNode.textContent!;
			for (let before = ''; before !== text; ) [before, text] = [text, text.replace(/\[[^[\]]*\]/g, '')];
			if (!walker.currentNode.parentElement!.closest('script, style, [translate=no]') && /\p{L}{2}/u.test(text)) found.push(text.trim());
		}
		return found;
	});

const bouts = all.map((variant, n) => ({ variant, step: n + 1, outcome: 'won' }));
const lost = JSON.parse(JSON.parse(run({ variant: 'shogi', level: 8 })).playing.record);
const screens = {
	next: run(undefined, { bouts, seed: '2' }),
	game: run({ variant: 'janggi', left: 250_000 }, { bouts }),
	ending: run(undefined, { bouts, ended: true, lost: JSON.stringify({ ...lost, result: { winner: 'black', reason: 'resigned' } }) })
};

for (const prefix of ['', '/en-xa', '/zh-hans', '/zh-hant', '/ja', '/ko', '/vi']) {
	test(`every screen fits a phone and passes axe in ${prefix || 'English'}`, async ({ page }) => {
		for (const [name, text] of Object.entries(screens)) {
			await open(page, text, `${prefix}/survival`);
			await expect(name === 'game' ? page.locator('cg-board piece').first() : name === 'next' ? page.locator('main .stop') : page.locator('main .number')).toBeVisible();
			expect(await overflowing(page), name).toEqual([]);
			if (prefix === '/en-xa') expect(await leftovers(page), name).toEqual([]);
			const small = await page.locator('main :is(button, .action, a):visible').evaluateAll((each) => each.filter((one) => one.getBoundingClientRect().height < 43.5 && !one.closest('.squares, cg-board')).map((one) => one.outerHTML.slice(0, 120)));
			expect(small, name).toEqual([]);
			const { violations } = await new AxeBuilder({ page }).analyze();
			expect(violations.map(({ id, nodes }) => `${name}: ${id}: ${nodes[0].html}`)).toEqual([]);
		}
	});
}
