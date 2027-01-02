import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { overflowing } from './layout.ts';

const games = `http://localhost:${process.env.GAME_PORT ?? '8781'}`;
const fills = (page: Page) => page.locator('main svg [data-side]').evaluateAll((sides) => Object.fromEntries(sides.map((side) => [side.getAttribute('data-side'), side.getAttribute('data-fill')]).filter(([, fill]) => fill !== 'empty')));

/** Everything this page sends to any other address. */
function sentBy(page: Page) {
	const all: { url: string; method: string; body: string | null; headers: Record<string, string> }[] = [];
	const ours = new URL(test.info().project.use.baseURL!).origin;
	page.on('request', (request) => {
		if (/^http/.test(request.url()) && new URL(request.url()).origin !== ours) all.push({ url: request.url(), method: request.method(), body: request.postData(), headers: request.headers() });
	});
	return all;
}

async function press(page: Page, moves: string) {
	for (const square of moves.split(' ')) {
		await page.locator(`[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
		await page.waitForTimeout(150);
	}
}

/** A whole game of atomic on one screen. White wins. */
async function playAtomic(page: Page, prefix = '') {
	await page.goto(`${prefix}/play/atomic/friend`);
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await press(page, 'g1 f3 a7 a6 f3 g5 a6 a5 g5 f7');
}

async function playChess(page: Page) {
	await page.goto('/play/chess/friend');
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	await press(page, 'f2 f3 e7 e5 g2 g4 d8 h4');
}

const saved = (page: Page) => page.evaluate(() => JSON.parse(localStorage.getItem('seven') ?? 'null') as { here: string[]; elsewhere: string[] } | null);

test('a game fills in the badge, and only a new side makes a fuss', async ({ page }) => {
	page.on('dialog', (dialog) => dialog.accept());
	await playAtomic(page);
	const after = page.getByRole('region', { name: 'Your seven' });
	await expect(after).toContainText('Your first side!');
	await expect(after).toContainText('New side: Atomic.');
	await expect(after).toContainText('1 of 7. Next: Antichess.');
	expect(await overflowing(page)).toEqual([]);
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

	await page.getByRole('button', { name: 'New game', exact: true }).tap();
	await expect(after).toHaveCount(0);
	await press(page, 'g1 f3 a7 a6 f3 g5 a6 a5 g5 f7');
	await expect(after).toContainText('1 of 7.');
	await expect(after).not.toContainText('New side');

	await playChess(page);
	await expect(after).toContainText('Double!');
	await after.getByRole('link', { name: 'See your badge' }).tap();
	await expect(page).toHaveURL('/you');
	await expect(page.locator('main')).toContainText('2 of 7. Next: Antichess.');
	expect(await fills(page)).toEqual({ atomic: 'solid', chess: 'solid' });
	await expect(page.getByRole('link', { name: 'Atomic Finished here' })).toBeVisible();

	await page.getByRole('button', { name: 'Clear my badge' }).tap();
	await expect(page.getByText('Your badge is empty again.')).toBeVisible();
	expect(await fills(page)).toEqual({});
	expect(await saved(page)).toBeNull();
});

test('the counts are short names, with nothing about who sent them', async ({ page }) => {
	const sent = sentBy(page);
	await playAtomic(page);
	await expect.poll(() => sent.length).toBe(2);
	await playChess(page);
	await expect.poll(() => sent.length).toBe(5);
	expect(sent.map(({ url, method, body }) => [method, url, body])).toEqual(
		['started:atomic', 'finished:atomic', 'started:chess', 'finished:chess', 'reached:2'].map((name) => ['POST', `${games}/counts`, name])
	);
	for (const { headers } of sent) {
		expect(headers.cookie).toBeUndefined();
		expect(headers.authorization).toBeUndefined();
		expect(headers.referer || undefined).toBeUndefined(); // Chrome may write it as empty
	}
	// What the browser keeps is the list, and nothing else that is new.
	expect(await page.evaluate(() => Object.keys(localStorage).filter((key) => key !== 'lang'))).toEqual(['seven']);
	expect(await saved(page)).toEqual({ version: 1, here: ['atomic', 'chess'], elsewhere: [] });
});

for (const [name, signal] of [['Do Not Track', "Object.defineProperty(Navigator.prototype, 'doNotTrack', { get: () => '1' })"], ['Global Privacy Control', "Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', { get: () => true, configurable: true })"]]) {
	test(`with ${name} on, nothing is sent and the badge still works`, async ({ page }) => {
		const sent = sentBy(page);
		await page.addInitScript(signal);
		await playAtomic(page);
		await expect(page.getByRole('region', { name: 'Your seven' })).toContainText('Your first side!');
		await page.waitForTimeout(300);
		expect(sent).toEqual([]);
	});
}

test('a game against the computer starts at your first move, even if it moves first', async ({ page }) => {
	const sent = sentBy(page);
	await page.goto('/play/atomic');
	await expect(page.getByRole('status')).toContainText('Your move.');
	await page.getByRole('button', { name: 'Play Black' }).tap();
	await expect(page.getByRole('status')).toContainText('Your move.', { timeout: 15_000 });
	expect(sent).toEqual([]);
	await press(page, 'a7 a6');
	await expect.poll(() => sent.map(({ body }) => body)).toEqual(['started:atomic']);
});

test('clearing the browser clears the badge', async ({ page, context }) => {
	await playAtomic(page);
	await page.goto('/you');
	await expect.poll(() => fills(page)).toEqual({ atomic: 'solid' });
	expect(await context.cookies()).toEqual([]);
	await page.evaluate(() => localStorage.clear());
	await page.reload();
	await expect(page.locator('main')).toContainText('0 of 7.');
	expect(await fills(page)).toEqual({});
});

const perf = (games: number, rating = 1500) => ({ games, rating, rd: 60, prog: 0 });
const user = { id: 'someone', username: 'Someone', perfs: { bullet: perf(1000), blitz: perf(2200, 1620), rapid: perf(14), chess960: perf(900), puzzle: perf(900), atomic: perf(40, 1400) } };

/** Stands in for Lichess. The real one is not needed for the tests. */
async function lichess(page: Page, status: number, body: object) {
	await page.unroute('https://lichess.org/**');
	await page.route('https://lichess.org/**', (route) => route.fulfill({ status, json: body, headers: { 'Access-Control-Allow-Origin': '*' } }));
}

async function ask(page: Page, name: string) {
	await page.getByRole('textbox', { name: 'Lichess username' }).fill(name);
	await page.getByRole('button', { name: 'Look', exact: true }).tap();
}

test('the passport counts games on Lichess, and keeps nothing until asked', async ({ page }) => {
	const sent = sentBy(page);
	await lichess(page, 200, user);
	await page.goto('/passport');
	await ask(page, 'https://lichess.org/@/someone');
	const main = page.locator('main');
	await expect(main).toContainText('You’ve played 3,214 games of Western chess and 40 of atomic, and none of the other five.');
	await expect(main).toContainText('You’re 2 out of 7.');
	await expect(main).toContainText('Western chess: level 4 against our computer');
	expect(await fills(page)).toEqual({ chess: 'outline', atomic: 'outline' });
	await expect(page.getByRole('link', { name: 'Play antichess' })).toHaveAttribute('href', '/play/antichess');
	expect(await overflowing(page)).toEqual([]);
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);

	// Only Lichess hears the name, and it isn't told which page asked.
	expect(sent.map(({ url, method }) => [method, url])).toEqual([['GET', 'https://lichess.org/api/user/someone?profile=false']]);
	expect(sent[0].headers.referer || undefined).toBeUndefined();
	expect(await page.evaluate(() => Object.keys(localStorage))).not.toContain('seven');

	await page.getByRole('button', { name: 'Save to my badge' }).tap();
	await expect(main).toContainText('These sides are outlines now.');
	expect(await saved(page)).toEqual({ version: 1, here: [], elsewhere: ['chess', 'atomic'] });
	await page.getByRole('link', { name: 'See your badge' }).tap();
	await expect(main).toContainText('0 of 7. Next: Antichess.');
	expect(await fills(page)).toEqual({ chess: 'outline', atomic: 'outline' });

	// A game here turns an outline solid.
	await playAtomic(page);
	await page.goto('/you');
	await expect.poll(() => fills(page)).toEqual({ chess: 'outline', atomic: 'solid' });
});

test('the passport copes with everything Lichess may say', async ({ page }) => {
	const sent = sentBy(page);
	await page.clock.install();
	await page.goto('/passport');
	const main = page.locator('main');
	await ask(page, 'not a name');
	await expect(main).toContainText('That is not a Lichess username.');
	expect(sent).toEqual([]);

	await lichess(page, 404, { error: 'Not found' });
	await ask(page, 'nobody');
	await expect(main).toContainText('Lichess has nobody with that name.');
	await lichess(page, 200, { id: 'gone', username: 'Gone', disabled: true });
	await ask(page, 'gone');
	await expect(main).toContainText('That Lichess account is closed.');
	await lichess(page, 200, { id: 'new', username: 'New', perfs: { blitz: perf(0) } });
	await ask(page, 'new');
	await expect(main).toContainText('No games of our variants on that account yet.');
	await expect(page.getByRole('button', { name: 'Save to my badge' })).toHaveCount(0);

	await lichess(page, 429, {});
	await ask(page, 'busy');
	await expect(main).toContainText('Lichess asked us to slow down.');
	const before = sent.length;
	await page.getByRole('textbox', { name: 'Lichess username' }).press('Enter');
	expect(sent).toHaveLength(before);
	await lichess(page, 200, user);
	await page.clock.runFor(61_000);
	await page.getByRole('button', { name: 'Look', exact: true }).tap();
	await expect(main).toContainText('You’re 2 out of 7.');
});

test('the badge can be saved as a picture', async ({ page }) => {
	await page.addInitScript(() => Object.defineProperty(Navigator.prototype, 'canShare', { value: () => false }));
	await playAtomic(page);
	await page.goto('/you');
	await expect.poll(() => fills(page)).toEqual({ atomic: 'solid' });
	const download = page.waitForEvent('download');
	await page.getByRole('button', { name: 'Share a picture' }).tap();
	expect((await download).suggestedFilename()).toBe('mixed-chess-arts-badge.png');
	await expect(page.getByText('Picture saved.')).toBeVisible();
});

test('the counts page shows nothing without the key', async ({ page }) => {
	await page.goto('/counts');
	await page.getByLabel('Key').fill('a guess');
	await page.getByRole('button', { name: 'Show the counts' }).tap();
	await expect(page.getByText('That is not the key.')).toBeVisible();
	expect(await page.evaluate(() => Object.values(localStorage).join())).not.toContain('a guess');
});

test('the counts page puts people who reached two at the top', async ({ page }) => {
	const today = new Date().toISOString().slice(0, 10);
	const report = { today, totals: { 'reached:2': 1234, 'reached:3': 56, 'started:atomic': 10, 'finished:atomic': 7 }, days: [{ day: today, name: 'finished:atomic', total: 7 }, { day: today, name: 'reached:2', total: 3 }] };
	await page.route(`${games}/counts`, (route) => route.fulfill({ json: report, headers: { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'Authorization' } }));
	await page.goto('/counts');
	await page.getByLabel('Key').fill('the key');
	await page.getByRole('button', { name: 'Show the counts' }).tap();
	await expect(page.locator('.big')).toHaveText('1,234');
	await expect(page.locator('main')).toContainText('3 in the last 30 days');
	await expect(page.getByRole('row', { name: 'Atomic 10 7 70%' })).toBeVisible();
	expect(await overflowing(page)).toEqual([]);
	expect((await new AxeBuilder({ page }).analyze()).violations).toEqual([]);
});

test('no page can contact an address the privacy policy leaves out', async ({ page }) => {
	await page.goto('/privacy');
	const policy = await page.locator('main').innerText();
	for (const path of ['/', '/you', '/passport', '/counts', '/atomic', '/play/atomic', '/survival', '/analysis', '/g/new', '/no-such-page']) {
		const response = await page.goto(path);
		// The built site has its policy in the page. The dev server sends it as a header.
		const rules = [response!.headers()['content-security-policy'], ...(await page.locator('meta[http-equiv="content-security-policy"]').evaluateAll((all) => all.map((each) => each.getAttribute('content'))))].join('; ');
		// Without this, anything not listed would be allowed.
		expect(rules).toContain("default-src 'self'");
		const addresses = rules.match(/(https?|wss?):\/\/[^\s;]+/g)!.map((address) => new URL(address).host);
		expect(addresses.length).toBeGreaterThan(2);
		for (const address of addresses) expect(policy, `${address}, from ${path}`).toContain(address);
		// A whole scheme or a star would let in addresses that nobody could list.
		expect(rules).not.toMatch(/\*|(https?|wss?):(?!\/\/)/);
	}
});

test('a game between two browsers is counted once, and fills in both badges', async ({ browser }) => {
	const [white, black] = await Promise.all([0, 1].map(async () => (await browser.newContext()).newPage()));
	const counts = [white, black].map((page) => {
		const sent = sentBy(page);
		return () => sent.filter(({ url }) => url === `${games}/counts`).map(({ body }) => body);
	});
	await white.goto('/g/new', { waitUntil: 'networkidle' }); // so that the page is running before the first tap
	for (const name of ['Atomic', 'White', 'No clock']) await white.getByRole('radio', { name, exact: true }).check();
	await white.getByRole('button', { name: 'Get link', exact: true }).tap();
	const link = white.getByRole('textbox', { name: 'Link to your game' });
	await expect(link).toHaveValue(/\/g\/[\w-]{22}$/);
	await black.goto(await link.inputValue());
	await black.getByRole('button', { name: 'Play', exact: true }).tap();
	for (const [n, squares] of ['g1 f3', 'a7 a6', 'f3 g5', 'a6 a5', 'g5 f7'].entries()) {
		const page = n % 2 ? black : white;
		await expect(page.locator('[role=status].status')).toContainText('Your move.');
		await press(page, squares);
	}
	for (const page of [white, black]) {
		await expect(page.getByRole('region', { name: 'Your seven' })).toContainText('Your first side!');
		expect(await saved(page)).toMatchObject({ here: ['atomic'] });
	}
	await expect.poll(counts[0]).toEqual(['started:atomic', 'finished:atomic']);
	expect(counts[1]()).toEqual([]);

	// Opening the finished game again counts nothing more.
	await white.reload();
	await expect(white.getByRole('region', { name: 'Your seven' })).toContainText('1 of 7.');
	expect(counts[0]()).toHaveLength(2);
	for (const page of [white, black]) await page.context().close();
});
