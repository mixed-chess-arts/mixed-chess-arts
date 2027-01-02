import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { finishedIn } from './finished.ts';
import { overflowing } from './layout.ts';

const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });
const status = (page: Page) => page.locator('[role=status].status');
const heading = (page: Page, name: string) => page.getByRole('heading', { name, exact: true });
const board = (page: Page) => page.locator('cg-board piece').first();
const choose = (page: Page, group: string, name: string) => page.getByRole('group', { name: group }).getByRole('radio', { name, exact: true }).check();

/** A new browser with nothing saved. Anything that goes wrong in the page fails the test. */
async function person(browser: Browser): Promise<Page> {
	const page = await (await browser.newContext()).newPage();
	page.on('pageerror', (error) => {
		throw error;
	});
	page.on('dialog', (dialog) => dialog.accept());
	return page;
}

interface Pair { host: Page; guest: Page; link: string }

async function begin(browser: Browser): Promise<Pair> {
	const [host, guest] = await Promise.all([person(browser), person(browser)]);
	await host.goto('/match');
	await host.getByLabel('Your name').fill('Tom');
	await button(host, 'Get link').tap();
	const box = host.getByRole('textbox', { name: 'Link to your match' });
	await expect(box).toHaveValue(/\/match\/[\w-]{22}$/);
	const link = await box.inputValue();
	await guest.goto(link);
	await expect(heading(guest, 'Tom wants to play an MCA match with you')).toBeVisible();
	await guest.getByLabel('Your name').fill('Ana');
	await button(guest, 'Play').tap();
	await expect(host.getByRole('heading', { level: 1, name: 'Tom against Ana' })).toBeAttached();
	return { host, guest, link };
}

/** Whoever won the toss bans the first, and the other player the second. */
async function ban({ host, guest }: Pair, one = 'Atomic', two = 'Western chess') {
	const title = (page: Page) => heading(page, 'Ban one variant');
	await expect.poll(async () => (await title(host).count()) + (await title(guest).count())).toBe(1);
	const [first, second] = (await title(host).count()) ? [host, guest] : [guest, host];
	await expect(first.getByText('You won the coin toss, so you ban first.')).toBeVisible();
	await choose(first, 'Choose a variant', one);
	await button(first, `Ban ${one}`).tap();
	await expect(title(second)).toBeVisible();
	await expect(second.getByRole('radio', { name: one })).toHaveCount(0);
	await expect(second.getByRole('radio')).toHaveCount(6);
	await choose(second, 'Choose a variant', two);
	await button(second, `Ban ${two}`).tap();
	for (const page of [host, guest]) await expect(heading(page, 'Pick in secret')).toBeVisible();
}

async function pick(page: Page, first: string, reserve: string) {
	await choose(page, 'Your pick', first);
	await choose(page, 'Your reserve', reserve);
	await button(page, 'Lock in').tap();
}

/** Both get ready. Whoever may choose the side takes White. Returns who plays White. */
async function sit({ host, guest }: Pair): Promise<{ white: Page; black: Page }> {
	for (const page of [host, guest]) await expect(button(page, 'Ready')).toBeVisible();
	for (const page of [host, guest]) if (await button(page, 'White').count()) await button(page, 'White').tap();
	for (const page of [host, guest]) await button(page, 'Ready').tap();
	for (const page of [host, guest]) await expect(board(page)).toBeVisible();
	await expect(host.getByText(/You play (White|Black)\./)).toBeVisible();
	return (await host.getByText('You play White.').count()) ? { white: host, black: guest } : { white: guest, black: host };
}

async function move(page: Page, uci: string) {
	for (const square of uci.match(/[a-i]\d+/g)!) {
		await page.locator(`[data-square="${square}"]`).focus();
		await page.keyboard.press('Enter');
	}
}

/** Xiangqi: both rooks go back and forth until the position has come up three times. */
async function draw({ white, black }: { white: Page; black: Page }) {
	for (const [n, uci] of 'a1a2 a10a9 a2a1 a9a10 a1a2 a10a9 a2a1 a9a10'.split(' ').entries()) {
		const mover = n % 2 ? black : white;
		await expect(status(mover)).toContainText('Your move.');
		await move(mover, uci);
	}
}
const onward = (pages: Page[]) => Promise.all(pages.map((page) => button(page, 'Continue').tap()));

test('two people play a match: bans, picks, three rounds and a rematch', async ({ browser }) => {
	test.setTimeout(60_000);
	const pair = await begin(browser);
	const { host, guest, link } = pair;
	const finished = await finishedIn(guest); // works from the next page load
	await ban(pair);
	await pick(host, 'Xiangqi', 'Shogi');
	await expect(heading(host, 'Your picks are locked in')).toBeVisible();
	await pick(guest, 'Janggi', 'Xiangqi');
	for (const page of [host, guest]) await expect(page.getByText('Janggi, with Xiangqi in reserve')).toBeVisible();

	// The corner break: a line of rules, and a video that loads nothing from YouTube until it is played.
	await expect(host.getByRole('link', { name: /^Video: (xiangqi|janggi) rules/ })).toBeVisible();
	await expect(host.locator('iframe')).toHaveCount(0);
	await expect(host.getByRole('timer')).toContainText(/Starts in (5:00|4:5\d)/);

	await guest.goto(link);
	const variant = async () => ((await host.getByRole('heading', { level: 2 }).first().textContent())!.trim() === 'Janggi' ? 'janggi' : 'xiangqi');
	const first = await variant();
	for (let round = 1; round <= 3; round++) {
		await sit(pair);
		await expect(host.getByText(`Round ${round}`)).toBeVisible();
		await expect(host.getByRole('timer')).toHaveText(['10:00', '10:00']);
		const loser = round === 1 ? guest : round === 2 ? host : guest;
		await button(loser, 'Resign').tap();
		await expect(status(loser)).toContainText('You lose.');
		await expect(status(loser === host ? guest : host)).toContainText('You win.');
		await onward([host, guest]);
		if (round === 1) expect(await variant()).not.toBe(first);
		if (round === 2) await expect(heading(host, 'Chaturanga').first()).toBeVisible();
	}
	await expect(heading(host, 'You win the match')).toBeVisible();
	await expect(heading(guest, 'Tom wins the match')).toBeVisible();
	await expect(guest.getByText('Tom 2, Ana 1')).toBeAttached();
	await expect.poll(() => finished.map(({ from, variant }) => `${from} ${variant}`)).toEqual([`match ${first}`, `match ${first === 'janggi' ? 'xiangqi' : 'janggi'}`, 'match chaturanga']);

	const looks = guest.getByRole('link', { name: 'Look through the game' });
	await expect(looks).toHaveCount(3);
	const analysis = await guest.context().newPage();
	await analysis.goto((await looks.last().getAttribute('href'))!);
	await expect(analysis.getByRole('heading', { level: 1, name: 'Analysis board' })).toBeVisible();
	await expect(analysis.getByText(/(White|Black) resigned\./).first()).toBeVisible();

	const download = host.waitForEvent('download');
	await button(host, 'Save picture').tap();
	expect((await download).suggestedFilename()).toBe('mca-match.png');

	await button(guest, 'Rematch').tap();
	await expect(host.getByText('Ana wants a rematch. It starts again from the bans.')).toBeVisible();
	await button(host, 'Rematch').tap();
	await ban(pair);
});

test('if chaturanga was banned, another variant settles the match', async ({ browser }) => {
	const pair = await begin(browser);
	const { host, guest } = pair;
	await ban(pair, 'Chaturanga');
	await expect(host.getByRole('group', { name: 'Your pick' }).getByRole('radio')).toHaveCount(5);
	await pick(host, 'Xiangqi', 'Shogi');
	await pick(guest, 'Janggi', 'Xiangqi');
	for (const loser of [host, guest]) {
		await sit(pair);
		await button(loser, 'Resign').tap();
		await onward([host, guest]);
	}
	for (const page of [host, guest]) await expect(page.getByText('Chaturanga was banned, so this variant was picked at random.')).toBeVisible();
	await expect(host.getByRole('heading', { level: 2 }).first()).toHaveText(/Antichess|Atomic|Shogi/);
	await expect(host.getByText('Decides the match')).toHaveCount(2);
});

test('the page is never sent a pick before both are in', async ({ browser }) => {
	const pair = await begin(browser);
	const { host, guest } = pair;
	await ban(pair);
	const heard: string[] = [];
	guest.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => heard.push(String(payload))));
	await guest.reload();
	await expect(heading(guest, 'Pick in secret')).toBeVisible();
	await pick(host, 'Janggi', 'Shogi');
	await expect(guest.getByText('Tom has picked.')).toBeVisible();
	expect(heard.length).toBeGreaterThan(1);
	for (const message of heard) expect(message).not.toMatch(/janggi|shogi/);
	await pick(guest, 'Xiangqi', 'Antichess');
	await expect(guest.getByText('Janggi, with Shogi in reserve')).toBeVisible();
	expect(heard.at(-1)).toContain('janggi');
});

test('the same pick, and three draws in a row: a replay, then a last game where a draw is enough', async ({ browser }) => {
	test.setTimeout(60_000);
	const pair = await begin(browser);
	const { host, guest } = pair;
	await ban(pair);
	for (const page of [host, guest]) await pick(page, 'Xiangqi', 'Shogi');
	await expect(host.getByText('You both picked it').first()).toBeVisible();

	const first = await sit(pair);
	await draw(first);
	await onward([host, guest]);
	await expect(host.getByText('That was a draw. Play it again, faster, with sides swapped.')).toBeVisible();
	const second = await sit(pair);
	expect(second.white).toBe(first.black);
	await expect(host.getByRole('timer')).toHaveText(['3:00', '3:00']);
	await draw(second);
	await onward([host, guest]);
	await expect(host.getByText('White must win. A draw counts as a win for Black.')).toBeVisible();
	const last = await sit(pair);
	await expect(last.white.getByRole('timer')).toHaveText(['4:00', '5:00']);
	await draw(last);
	for (const page of [host, guest]) await expect(status(page)).toContainText('Draw, so Black wins the round.');
	await onward([host, guest]);
	await expect(last.black.getByText('Won by last game')).toBeVisible();
	await expect(last.black.getByRole('link', { name: /Look through game \d/ })).toHaveCount(3);
});

test('someone who leaves is missed, and comes back to the same match', async ({ browser }) => {
	const pair = await begin(browser);
	const { host, guest, link } = pair;
	await ban(pair);
	await guest.goto('about:blank');
	await expect(host.getByText('Ana lost connection.')).toBeVisible();
	await expect(host.getByText(/If they are not back in (5:00|4:5\d), you can claim the match\./)).toBeVisible();
	await guest.goto(link);
	await expect(heading(guest, 'Pick in secret')).toBeVisible();
	await expect(host.getByText('Ana lost connection.')).toBeHidden();

	const third = await person(browser);
	await third.goto(link);
	await expect(heading(third, 'This match is full')).toBeVisible();
	await third.goto(`/match/${'A'.repeat(22)}`);
	await expect(heading(third, 'This match is gone')).toBeVisible();
});

test('a name is needed, and is only ever text', async ({ browser }) => {
	const [host, guest] = await Promise.all([person(browser), person(browser)]);
	await host.goto('/match');
	await button(host, 'Get link').tap();
	await expect(host.getByText('Please use a name of 2 to 20 letters.')).toBeVisible();
	await host.getByLabel('Your name').fill('<b>Tom</b>');
	await button(host, 'Get link').tap();
	const box = host.getByRole('textbox', { name: 'Link to your match' });
	await expect(box).toBeVisible();
	await guest.goto(await box.inputValue());
	await expect(heading(guest, '<b>Tom</b> wants to play an MCA match with you')).toBeVisible();
});

test.describe('practice', () => {
	/** Bans and picks the first of everything. */
	async function toFirstGame(page: Page) {
		await expect(heading(page, 'Ban one variant')).toBeVisible();
		await page.getByRole('radio').first().check();
		await page.getByRole('button', { name: /^Ban / }).tap();
		await expect(heading(page, 'Pick in secret')).toBeVisible();
		await page.getByRole('group', { name: 'Your pick' }).getByRole('radio').first().check();
		await page.getByRole('group', { name: 'Your reserve' }).getByRole('radio').first().check();
		await button(page, 'Lock in').tap();
		await ready(page);
	}
	async function ready(page: Page) {
		await expect(button(page, 'Ready')).toBeVisible();
		if (await button(page, 'White').count()) await button(page, 'White').tap();
		await button(page, 'Ready').tap();
		await expect(board(page)).toBeVisible();
	}

	test('a whole match against the computer, which a reload does not lose', async ({ page }) => {
		test.setTimeout(60_000);
		const finished = await finishedIn(page);
		const problems: string[] = [];
		page.on('pageerror', (error) => problems.push(String(error)));
		page.on('dialog', (dialog) => dialog.accept());
		await page.goto('/match');
		await page.getByRole('link', { name: 'Play the computer' }).tap();
		await expect(page).toHaveURL('/match/practice');
		expect(await page.evaluate(() => crossOriginIsolated)).toBe(true);
		await button(page, 'Start the match').tap();
		await toFirstGame(page);
		const setup = button(page, 'Ready'); // janggi
		if (await setup.count()) await setup.tap();
		await expect(status(page)).toContainText(/Your move\.|You must capture/, { timeout: 20_000 });
		const square = page.locator('[data-square]');
		const names = () => square.evaluateAll((all) => all.map((each) => each.getAttribute('aria-label')!.replace(/, (can|selected).*/, '')).join());
		const before = await names();
		await page.reload();
		await expect(status(page)).toContainText('Your move.');
		expect(await names()).toBe(before);

		for (let round = 1; round <= 2; round++) {
			await button(page, 'Resign').tap();
			await expect(status(page)).toContainText('You lose.');
			await button(page, 'Continue').tap();
			if (round === 1) await ready(page);
		}
		await expect(heading(page, 'Computer wins the match')).toBeVisible();
		await expect.poll(() => finished.map(({ from }) => from)).toEqual(['computer', 'computer']);
		await page.reload();
		await expect(heading(page, 'Computer wins the match')).toBeVisible();
		await button(page, 'Rematch').tap();
		await expect(heading(page, 'Ban one variant')).toBeVisible();
		await page.getByRole('button', { name: 'End this match' }).tap();
		await expect(button(page, 'Start the match')).toBeVisible();
		expect(problems).toEqual([]);
	});
});

test('every step fits a phone, is in its own language, and axe finds nothing wrong', async ({ browser }) => {
	test.setTimeout(90_000);
	/** Words with no brackets round them are not in the made-up language. */
	const english = (page: Page) =>
		page.locator('main').evaluate((main) => {
			const copy = main.cloneNode(true) as HTMLElement;
			for (const each of copy.querySelectorAll('[translate=no], .squares')) each.remove();
			let text = (copy.textContent ?? '').replaceAll('Tom Ward', '').replaceAll('Ana Reyes', '');
			for (let before = ''; before !== text; ) [before, text] = [text, text.replace(/\[[^[\]]*\]/g, '')];
			return /\p{L}{2}.*/u.exec(text)?.[0] ?? '';
		});
	const both = async (...pages: Page[]) => {
		for (const page of pages) {
			expect(await overflowing(page)).toEqual([]);
			expect(await english(page)).toBe('');
			const { violations } = await new AxeBuilder({ page }).analyze();
			expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
		}
	};
	const main = (page: Page) => page.locator('main button.main');
	const [host, guest] = await Promise.all([person(browser), person(browser)]);
	await host.goto('/en-xa/match');
	await main(host).tap();
	await expect(host.locator('#name-problem')).toContainText('[');
	await both(host);
	await host.locator('#name').fill('Tom Ward');
	await main(host).tap();
	await expect(host.locator('input[readonly]')).toBeVisible();
	await both(host);
	await guest.goto(await host.locator('input[readonly]').inputValue());
	await guest.locator('#name').fill('Ana Reyes');
	await both(guest);
	await main(guest).tap();
	await expect(host.locator('.names')).toBeVisible();
	await both(host, guest);
	for (const value of ['atomic', 'chess']) {
		const radio = (page: Page) => page.locator(`input[name=ban][value=${value}]`);
		await expect.poll(async () => (await radio(host).count()) + (await radio(guest).count())).toBe(1);
		const banner = (await radio(host).count()) ? host : guest;
		await radio(banner).check();
		await main(banner).tap();
		await expect(radio(banner)).toHaveCount(0);
	}
	await expect(host.locator('input[name=pick]').first()).toBeAttached();
	await both(host);
	for (const page of [host, guest]) {
		await page.locator('input[name=pick][value=janggi]').check();
		await page.locator('input[name=reserve][value=shogi]').check();
		await main(page).tap();
		if (page === host) {
			await expect(page.locator('input[name=pick]')).toHaveCount(0);
			await both(host, guest);
		}
	}
	await expect(host.getByRole('timer')).toBeVisible();
	await both(host, guest);
	await main(host).tap();
	await expect(main(host)).toHaveCount(0);
	await both(host, guest);
	await main(guest).tap();
	for (const page of [host, guest]) await expect(board(page)).toBeVisible();
	await both(host, guest);
	await guest.goto('about:blank');
	await expect(host.locator('.away')).toBeVisible();
	await both(host);
	await guest.goBack();
	await host.locator('.panel .actions button').last().tap();
	await expect(status(host)).toHaveClass(/over/);
	await both(host, guest);
	await main(host).tap();
	await expect(host.locator('.looks a')).toBeVisible();
	await both(host);

	await host.goto('/en-xa/match/practice');
	await expect(main(host)).toHaveAttribute('aria-disabled', 'false');
	await both(host);
	await main(host).tap();
	await expect(host.locator('input[name=ban]').first()).toBeAttached();
	await both(host);
});
