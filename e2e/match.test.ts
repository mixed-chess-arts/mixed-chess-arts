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

async function begin(browser: Browser, format = 'Normal'): Promise<Pair> {
	const [host, guest] = await Promise.all([person(browser), person(browser)]);
	await host.goto('/match');
	await choose(host, 'Kind of match', format);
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

/** Which of the two is asked to do this now. */
async function asked({ host, guest }: Pair, title: string): Promise<Page> {
	await expect.poll(async () => (await heading(host, title).count()) + (await heading(guest, title).count())).toBe(1);
	return (await heading(host, title).count()) ? host : guest;
}
const other = ({ host, guest }: Pair, page: Page) => (page === host ? guest : host);

/** Bans these in turn. Returns who banned first. */
async function ban(pair: Pair, variants = ['Atomic', 'Antichess', 'Western chess', 'Chaturanga']): Promise<Page> {
	const first = await asked(pair, 'Ban one variant');
	await expect(first.getByText('You won the coin toss, so you ban first.')).toBeVisible();
	for (const [n, variant] of variants.entries()) {
		const banner = n % 2 ? other(pair, first) : first;
		await expect(heading(banner, 'Ban one variant')).toBeVisible();
		await expect(banner.getByRole('radio')).toHaveCount(7 - n);
		await choose(banner, 'Choose a variant', variant);
		await button(banner, `Ban ${variant}`).tap();
		await expect(banner.getByRole('radio', { name: variant })).toHaveCount(0);
	}
	expect(await asked(pair, 'Pick the next variant')).toBe(other(pair, first));
	return first;
}

/** Returns who picked. */
async function pick(pair: Pair, variant: string): Promise<Page> {
	const page = await asked(pair, 'Pick the next variant');
	await choose(page, 'Choose a variant', variant);
	await button(page, `Play ${variant}`).tap();
	return page;
}

/** Both get ready. Returns who plays White. */
async function sit({ host, guest }: Pair): Promise<{ white: Page; black: Page }> {
	for (const page of [host, guest]) await button(page, 'Ready').tap();
	for (const page of [host, guest]) await expect(board(page)).toBeVisible();
	await expect(host.getByText(/You play (White|Black)\./)).toBeVisible();
	return (await host.getByText('You play White.').count()) ? { white: host, black: guest } : { white: guest, black: host };
}

/** Plays the next game, which `loser` resigns. */
async function resign(pair: Pair, loser: Page) {
	const sides = await sit(pair);
	await button(loser, 'Resign').tap();
	await expect(status(loser)).toContainText('You lose.');
	await expect(status(other(pair, loser))).toContainText('You win.');
	await onward([pair.host, pair.guest]);
	return sides;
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
	const first = await ban(pair);
	await expect(first.getByText('Banned Atomic and Western chess')).toBeVisible();
	await pick(pair, 'Xiangqi');

	// The corner break: a line of rules, and a video that loads nothing from YouTube until it is played.
	await expect(host.getByRole('link', { name: /^Video: xiangqi rules/ })).toBeVisible();
	await expect(host.locator('iframe')).toHaveCount(0);
	await expect(host.getByRole('timer')).toContainText(/Starts in (5:00|4:5\d)/);
	await guest.goto(link);

	// Whoever banned first moves first. After that, the loser picks and moves first.
	expect((await resign(pair, guest)).white).toBe(first);
	await expect(guest.getByText('You lost the last round, so you pick, and you move first.')).toBeVisible();
	await expect(heading(host, 'Ana is picking the next variant')).toBeVisible();
	expect(await pick(pair, 'Shogi')).toBe(guest);
	expect((await resign(pair, host)).white).toBe(guest);
	await expect(host.getByText('It is the only variant left.')).toBeVisible();
	expect((await resign(pair, guest)).white).toBe(host);

	await expect(heading(host, 'You win the match')).toBeVisible();
	await expect(heading(guest, 'Tom wins the match')).toBeVisible();
	await expect(guest.getByText('Tom 2, Ana 1')).toBeAttached();
	await expect.poll(() => finished.map(({ from, variant }) => `${from} ${variant}`)).toEqual(['match xiangqi', 'match shogi', 'match janggi']);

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

test('a championship: one ban each, and first to three', async ({ browser }) => {
	test.setTimeout(60_000);
	const pair = await begin(browser, 'Championship');
	const { host, guest } = pair;
	await ban(pair, ['Atomic', 'Janggi']);
	await expect((await asked(pair, 'Pick the next variant')).getByRole('radio')).toHaveCount(5);
	for (const variant of ['Xiangqi', 'Chaturanga', 'Shogi']) {
		await pick(pair, variant);
		await expect(heading(host, 'First to 3')).toBeVisible();
		await resign(pair, guest);
	}
	await expect(heading(host, 'You win the match')).toBeVisible();
	await expect(guest.getByText('Tom 3, Ana 0')).toBeAttached();
});

test('a match that ends level: a replay, then a last game where a draw is enough', async ({ browser }) => {
	test.setTimeout(60_000);
	const pair = await begin(browser);
	const { host, guest } = pair;
	await ban(pair);
	await pick(pair, 'Shogi');
	await resign(pair, guest);
	await pick(pair, 'Janggi');
	await resign(pair, host);

	const third = await sit(pair);
	await draw(third);
	await onward([host, guest]);
	await expect(host.getByText('The match is level, so play the last variant again, faster, with sides swapped.')).toBeVisible();
	await expect(host.getByText('Draw', { exact: true })).toBeVisible();
	const replay = await sit(pair);
	expect(replay.white).toBe(third.black);
	await expect(host.getByText('Tie-break')).toBeVisible();
	await expect(host.getByRole('timer')).toHaveText(['3:00', '3:00']);
	await draw(replay);
	await onward([host, guest]);
	await expect(host.getByText('White must win. A draw counts as a win for Black.')).toBeVisible();
	const last = await sit(pair);
	await expect(last.white.getByRole('timer')).toHaveText(['4:00', '5:00']);
	await draw(last);
	for (const page of [host, guest]) await expect(status(page)).toContainText('Draw, so Black wins the match.');
	await onward([host, guest]);
	await expect(heading(last.black, 'You win the match')).toBeVisible();
	await expect(last.black.getByText('Won by last game')).toBeVisible();
	await expect(last.black.getByRole('link', { name: /Look through game \d/ })).toHaveCount(2);
});

test('someone who leaves is missed, and comes back to the same match', async ({ browser }) => {
	const pair = await begin(browser);
	const { host, link } = pair;
	await ban(pair);
	const leaver = await asked(pair, 'Pick the next variant');
	const stays = other(pair, leaver);
	const lost = stays.getByText(`${leaver === host ? 'Tom' : 'Ana'} lost connection.`);
	await leaver.goto('about:blank');
	await expect(lost).toBeVisible();
	await expect(stays.getByText(/If they are not back in (5:00|4:5\d), you can claim the match\./)).toBeVisible();
	await leaver.goto(link);
	await expect(heading(leaver, 'Pick the next variant')).toBeVisible();
	await expect(lost).toBeHidden();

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
	/** Bans and picks whenever it is your turn, until a game begins. */
	async function toGame(page: Page) {
		const main = page.locator('main button.main');
		for (;;) {
			await expect(main).toBeVisible();
			if ((await main.textContent()) === 'Ready') break;
			// Janggi begins with a setup, so get rid of it.
			const janggi = page.locator('input[name=ban][value=janggi]');
			await ((await janggi.count()) ? janggi : page.getByRole('radio').first()).check();
			await main.tap();
		}
		await main.tap();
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
		await toGame(page);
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
			if (round === 1) await toGame(page);
		}
		await expect(heading(page, 'Computer wins the match')).toBeVisible();
		await expect.poll(() => finished.map(({ from }) => from)).toEqual(['computer', 'computer']);
		await page.reload();
		await expect(heading(page, 'Computer wins the match')).toBeVisible();
		await button(page, 'Rematch').tap();
		await expect(page.getByRole('heading', { name: /^Ban one variant$|^Computer is choosing what to ban$/ })).toBeVisible();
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
	for (const value of ['atomic', 'antichess', 'chess', 'chaturanga']) {
		const radio = (page: Page) => page.locator(`input[name=ban][value=${value}]`);
		await expect.poll(async () => (await radio(host).count()) + (await radio(guest).count())).toBe(1);
		const banner = (await radio(host).count()) ? host : guest;
		await radio(banner).check();
		await main(banner).tap();
		await expect(radio(banner)).toHaveCount(0);
	}
	const picks = (page: Page) => page.locator('input[name=pick][value=janggi]');
	await expect.poll(async () => (await picks(host).count()) + (await picks(guest).count())).toBe(1);
	await both(host, guest);
	const picker = (await picks(host).count()) ? host : guest;
	await picks(picker).check();
	await main(picker).tap();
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
