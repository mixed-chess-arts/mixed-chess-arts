import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Browser, type Page } from '@playwright/test';
import { games } from '../src/lib/challenge/testing.ts';
import { overflowing } from './layout.ts';
import { finishedIn } from './finished.ts';

/** Two people, each in a browser of their own. */
type Pair = { host: Page; guest: Page; link: string };

const names = { atomic: 'Atomic', antichess: 'Antichess', chess: 'Western chess', chaturanga: 'Chaturanga', xiangqi: 'Xiangqi', janggi: 'Janggi', shogi: 'Shogi' };
type Variant = keyof typeof names;

const status = (page: Page) => page.locator('[role=status].status');
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true });

const analyse = (page: Page) => page.getByRole('link', { name: 'Look through this game' });

/** The analysis board has the game, and found nothing wrong with it. */
async function expectOpened(page: Page) {
	await expect(page).toHaveURL(/\/analysis#/);
	await expect(page.getByRole('heading', { level: 1, name: 'Analysis board' })).toBeVisible();
	await expect(page.locator('cg-board piece').first()).toBeVisible();
	// One is always there for problems, and is empty when there are none.
	await expect(page.getByRole('alert').filter({ hasText: /\S/ })).toHaveCount(0);
}

/** A new browser with nothing saved. Anything that goes wrong in the page fails the test. */
async function person(browser: Browser): Promise<Page> {
	const context = await browser.newContext();
	const page = await context.newPage();
	page.on('pageerror', (error) => {
		throw error;
	});
	page.on('dialog', (dialog) => dialog.accept());
	return page;
}

async function makeLink(page: Page, variant: Variant, time = 'No clock', side = 'White', prefix = ''): Promise<string> {
	await page.goto(`${prefix}/g/new`);
	for (const name of [names[variant], side, time]) await page.getByRole('radio', { name, exact: true }).check();
	await button(page, 'Get link').tap();
	const box = page.getByRole('textbox', { name: 'Link to your game' });
	await expect(box).toHaveValue(/\/g\/[\w-]{22}$/);
	return box.inputValue();
}

async function begin(browser: Browser, variant: Variant, time?: string): Promise<Pair> {
	const [host, guest] = await Promise.all([person(browser), person(browser)]);
	const link = await makeLink(host, variant, time);
	await guest.goto(link);
	await button(guest, 'Play').tap();
	for (const page of [host, guest]) await expect(page.locator('cg-board piece').first()).toBeVisible();
	return { host, guest, link };
}

/** Plays one move with the keyboard, which works the same on every board. */
async function move(page: Page, uci: string) {
	const press = async (square: string) => {
		await page.locator(`[data-square="${square}"]`).focus();
		await page.keyboard.press('Enter');
	};
	const [, drop, from, to, promotion] = uci.match(/^(?:([A-Z])@|([a-i]\d+))([a-i]\d+)(\+?)$/)!;
	if (drop) {
		await page.locator(`[data-hand=${drop.toLowerCase()}]:enabled`).focus();
		await page.keyboard.press('Enter');
	} else await press(from);
	await press(to);
	await page.waitForTimeout(150); // shogi may ask whether to promote
	const choice = page.getByRole('dialog');
	if (await choice.isVisible()) await choice.getByRole('button').nth(promotion ? 0 : 1).click();
}

async function playAll({ host, guest }: Pair, moves: string[]) {
	for (const [n, uci] of moves.entries()) {
		const [mover, other] = n % 2 ? [guest, host] : [host, guest];
		await expect(status(mover)).toContainText('Your move.');
		await move(mover, uci);
		if (n < moves.length - 1) await expect(status(other)).toContainText('Your move.');
	}
}

for (const variant of Object.keys(names) as Variant[]) {
	test(`${variant}: two people play a full game, and one drops out halfway and comes back`, async ({ browser }) => {
		const pair = await begin(browser, variant);
		const { host, guest, link } = pair;
		if (variant === 'janggi') {
			await expect(status(host)).toContainText('Your opponent is choosing their setup.');
			await button(guest, 'Ready').tap();
			await button(host, 'Ready').tap();
		}
		const moves = games[variant].moves.split(' ');
		const half = Math.floor(moves.length / 4) * 2;
		await playAll(pair, moves.slice(0, half));

		// Help from the engine in the middle of a game would be cheating.
		for (const page of [host, guest]) await expect(analyse(page)).toHaveCount(0);

		await guest.goto('about:blank');
		await expect(host.getByText('Your opponent lost connection.')).toBeVisible();
		await guest.goto(link);
		await expect(host.getByText('Your opponent lost connection.')).toBeHidden();

		await playAll(pair, moves.slice(half));
		const hostWins = games[variant].result.winner === 'white';
		await expect(status(host)).toContainText(hostWins ? 'You win.' : 'You lose.');
		await expect(status(guest)).toContainText(hostWins ? 'You lose.' : 'You win.');

		await analyse(guest).tap();
		await expectOpened(guest);
		await expect(guest.getByRole('button', { name: 'Back', exact: true })).toBeEnabled();
	});
}

test('says so when the link can’t be copied, and selects it', async ({ browser }) => {
	const page = await person(browser);
	await page.addInitScript(() => Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new DOMException('No', 'NotAllowedError')) } }));
	const link = await makeLink(page, 'chess');
	await button(page, 'Copy link').tap();
	await expect(page.getByRole('status')).toHaveText('Your browser did not allow copying.');
	expect(await page.getByRole('textbox').evaluate((box: HTMLInputElement) => box.value.slice(box.selectionStart!, box.selectionEnd!))).toBe(link);
});

for (const [name, path] of [['Janggi', '/janggi'], ['Atomic', '/atomic']]) {
	test(`the page about ${name} leads to a game of it with a friend`, async ({ page }) => {
		await page.goto(path);
		await page.getByRole('main').getByRole('link', { name: 'Challenge a friend' }).first().tap();
		await expect(page).toHaveURL(`/g/new?variant=${path.slice(1)}`);
		await expect(page.getByRole('radio', { name, exact: true })).toBeChecked();
	});
}

test('opening the link takes no seat, and a third person finds it full', async ({ browser }) => {
	const host = await person(browser);
	const link = await makeLink(host, 'shogi', '5 min + 3 sec');
	const [first, second, third] = await Promise.all([person(browser), person(browser), person(browser)]);
	for (const page of [first, second]) {
		await page.goto(link);
		await expect(page.getByRole('heading', { level: 1, name: 'Your friend wants to play Shogi' })).toBeVisible();
		await expect(page.getByText('You play Black. 5 min + 3 sec.')).toBeVisible();
		await expect(page.getByRole('link', { name: 'Read the two-minute rules' })).toHaveAttribute('href', '/shogi');
	}
	await button(second, 'Play').tap();
	await expect(status(second)).toContainText('Your opponent’s move.');
	await button(first, 'Play').tap();
	await expect(first.getByRole('heading', { level: 1, name: 'This game is full' })).toBeVisible();
	await third.goto(link);
	await expect(third.getByRole('heading', { level: 1, name: 'This game is full' })).toBeVisible();
	await third.getByRole('link', { name: 'Start a new game' }).tap();
	await expect(button(third, 'Get link')).toBeVisible();
});

test('janggi: Black sets up first, and White sees it before choosing', async ({ browser }) => {
	const { host, guest } = await begin(browser, 'janggi');
	const square = (page: Page, name: string) => page.locator(`[data-square=${name}]`);
	await expect(status(guest)).toContainText('Choose your setup.');
	await expect(button(host, 'Ready')).toBeHidden();
	await button(guest, 'Right').tap(); // Black's right is file a
	await expect(square(guest, 'b10')).toHaveAccessibleName(/elephant/);
	await expect(square(host, 'b10')).toHaveAccessibleName(/horse/);
	await button(guest, 'Ready').tap();
	await expect(square(host, 'b10')).toHaveAccessibleName(/elephant/);
	await expect(status(host)).toContainText('Choose your setup.');
	await button(host, 'Left').tap();
	await button(host, 'Ready').tap();
	await expect(square(guest, 'b1')).toHaveAccessibleName(/elephant/);

	await expect(status(host)).toContainText('Your move.');
	await button(host, 'Pass').tap();
	await expect(status(guest)).toContainText('Your move.');
	await button(guest, 'Pass').tap();
	await expect(status(guest)).toContainText('You win.');
	await expect(status(guest)).toContainText('Both sides passed.');
});

test('a move made with no connection is sent once it is back', async ({ browser }) => {
	const { host, guest } = await begin(browser, 'chess', '5 min + 3 sec');
	await expect(host.getByRole('timer')).toHaveText(['5:00', '5:00']);
	await host.context().setOffline(true);
	await expect(status(host)).toContainText('You lost connection. Trying again.');
	await move(host, 'e2e4');
	await expect(host.locator('[data-square=e4]')).toHaveAccessibleName(/white pawn/);
	await host.context().setOffline(false);
	await expect(status(guest)).toContainText('Your move.');
	await expect(guest.locator('[data-square=e4]')).toHaveAccessibleName(/white pawn/);
	await move(guest, 'e7e5');
	await expect(host.getByRole('timer', { name: 'You, White' })).toHaveText(/^4:5\d$/);
	await expect(host.getByRole('timer', { name: 'Opponent, Black' })).toHaveText('5:00');
});

test('resign, then a rematch with sides swapped, then a different variant', async ({ browser }) => {
	const { host, guest } = await begin(browser, 'chess');
	await button(host, 'Resign').tap();
	await expect(status(host)).toContainText('You lose. White resigned.');
	// The board can't show that someone resigned, so the link has to say it.
	const look = await host.context().newPage();
	await look.goto((await analyse(host).getAttribute('href'))!);
	await expectOpened(look);
	await expect(look.getByText('White resigned.').first()).toBeVisible();
	await look.close();
	await button(guest, 'Rematch').tap();
	await expect(guest.getByText('You asked to play Western chess. Waiting for your opponent.')).toBeVisible();
	await expect(host.getByText('Your opponent wants to play Western chess. You would play Black.')).toBeVisible();
	await button(host, 'Play').tap();
	await expect(status(guest)).toContainText('Your move.');
	await expect(host.getByText('You play Black.')).toBeVisible();

	await button(guest, 'Resign').tap();
	await button(host, 'Try a different variant').tap();
	await expect(host.locator('.variants button')).toHaveCount(6);
	await button(host, 'Xiangqi').tap();
	await button(guest, 'Play').tap();
	for (const page of [host, guest]) await expect(page.getByRole('heading', { level: 1, name: 'Xiangqi' })).toBeVisible();
	await move(host, 'h3h5');
	await expect(status(guest)).toContainText('Your move.');
});

test('each game is counted once for each player, and not again after a reload', async ({ browser }) => {
	const [host, guest] = await Promise.all([person(browser), person(browser)]);
	const [forHost, forGuest] = await Promise.all([finishedIn(host), finishedIn(guest)]);
	const link = await makeLink(host, 'chess');
	await guest.goto(link);
	await button(guest, 'Play').tap();
	await expect(status(host)).toContainText('Your move.');
	// The guest is away when it ends, and hears when they come back.
	await guest.goto('about:blank');
	await button(host, 'Resign').tap();
	const first = { variant: 'chess', result: { winner: 'black', reason: 'resigned' }, from: 'challenge' };
	await expect.poll(() => forHost).toEqual([{ ...first, you: 'white' }]);
	await guest.goto(link);
	await expect.poll(() => forGuest).toEqual([{ ...first, you: 'black' }]);
	await Promise.all([host.reload(), guest.reload()]);
	await button(guest, 'Rematch').tap();
	await button(host, 'Play').tap();
	await expect(status(guest)).toContainText('Your move.');
	await button(guest, 'Resign').tap();
	await expect.poll(() => forHost).toEqual([{ ...first, you: 'white' }, { ...first, you: 'black' }]);
	await expect.poll(() => forGuest).toEqual([{ ...first, you: 'black' }, { ...first, you: 'white' }]);
});

test('a link to a game that never was says so', async ({ page }) => {
	for (const id of ['some-id', 'A'.repeat(22)]) {
		await page.goto(`/g/${id}`);
		await expect(page.getByRole('heading', { level: 1, name: 'This game is gone' })).toBeVisible();
	}
});

test('a game deleted while you were away says so, and does not try for ever', async ({ browser }) => {
	const { host } = await begin(browser, 'chess');
	// As the server would answer once it had deleted the game.
	await host.routeWebSocket(/\/play$/, (socket) => socket.close());
	await host.route(/\/games\/[\w-]{22}$/, (route) => route.fulfill({ json: { state: 'gone' }, headers: { 'Access-Control-Allow-Origin': '*' } }));
	await host.reload();
	await expect(host.getByRole('heading', { level: 1, name: 'This game is gone' })).toBeVisible();
});

test('a preview of the link says nothing about the game', async ({ browser, request }) => {
	const link = await makeLink(await person(browser), 'xiangqi');
	const html = await (await request.get(link)).text();
	expect(html).toContain('property="og:title" content="Challenge a friend"');
	expect(html).not.toMatch(/xiangqi.{0,40}(fen|moves)|og:image" content="[^"]*xiangqi/i);
});

test('every step fits a phone, is in its own language, and axe finds nothing wrong', async ({ browser }) => {
	const check = async (page: Page) => {
		expect(await overflowing(page)).toEqual([]);
		const { violations } = await new AxeBuilder({ page }).analyze();
		expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
	};
	/** Words with no brackets round them are not in the made-up language. */
	const english = (page: Page) =>
		page.locator('main').evaluate((main) => {
			const copy = main.cloneNode(true) as HTMLElement;
			for (const each of copy.querySelectorAll('[translate=no], .squares, .sr-only')) each.remove();
			let text = copy.textContent ?? '';
			for (let before = ''; before !== text; ) [before, text] = [text, text.replace(/\[[^[\]]*\]/g, '')];
			return /\p{L}{2}.*/u.exec(text)?.[0] ?? '';
		});
	const both = async (page: Page) => {
		await check(page);
		expect(await english(page)).toBe('');
	};
	const [host, guest] = await Promise.all([person(browser), person(browser)]);
	await host.goto('/en-xa/g/new?variant=janggi');
	await expect(host.locator('input[value=janggi]')).toBeChecked();
	await both(host);
	await host.locator('input[value=white]').check();
	await host.locator('button[type=submit]').tap();
	await expect(host.getByRole('textbox')).toBeVisible();
	await both(host);
	await guest.goto(await host.getByRole('textbox').inputValue());
	await expect(guest.locator('.invite')).toBeVisible();
	await both(guest);
	await guest.locator('.invite button').tap();
	await expect(guest.locator('button.main')).toBeVisible();
	await both(guest);
	await both(host);
	await guest.locator('button.main').tap();
	await host.locator('button.main').tap();
	await expect(host.locator('button.main')).toHaveCount(0);
	await guest.goto('about:blank');
	await expect(host.locator('.lost')).toBeVisible();
	await both(host);
	await guest.goBack();
	await host.locator('.actions button').last().tap();
	await expect(status(host)).toHaveClass(/over/);
	await host.locator('.actions button').last().tap();
	await host.locator('.variants button').first().tap();
	await expect(host.locator('.offer')).toBeVisible();
	await both(host);
	await expect(guest.locator('.offer')).toBeVisible();
	await both(guest);
});
