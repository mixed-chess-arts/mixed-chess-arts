import { AxeBuilder } from '@axe-core/playwright';
import { expect, test, type Browser, type BrowserContextOptions, type Page } from '@playwright/test';
import { finishedIn } from './finished.ts';
import { overflowing } from './layout.ts';

// The rules of a night, and a whole one with 12 people, are tested without a browser: see
// src/lib/night/night.test.ts and server/test/night.test.ts. These tests are about the pages.

/** Only for the game server on this computer: see server/wrangler.jsonc. */
const key = 'local-host-key-never-use-it-on-the-internet';
const tv: BrowserContextOptions = { viewport: { width: 1920, height: 1080 }, isMobile: false, hasTouch: false };

const button = (page: Page, name: string | RegExp) => page.getByRole('button', { name, exact: true });
const choose = (page: Page, name: string) => page.getByRole('radio', { name, exact: true }).check();

/** A new browser with nothing saved. Anything that goes wrong in the page fails the test. */
async function person(browser: Browser, options?: BrowserContextOptions): Promise<Page> {
	const context = await browser.newContext(options);
	await context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: '' }));
	const page = await context.newPage();
	page.on('pageerror', (error) => {
		throw error;
	});
	return page;
}

/** Makes a night, and gives the host's page and the link for players. */
async function begin(browser: Browser, { real = false, name = 'Friday at The Crown' } = {}): Promise<{ host: Page; link: string }> {
	const host = await person(browser);
	await host.goto('/night/host');
	await host.getByLabel('Host key').fill(key);
	await button(host, 'Continue').click();
	await host.getByLabel('Name', { exact: true }).fill(name);
	if (real) await choose(host, 'Real boards');
	await button(host, 'Create the night').click();
	await expect(host).toHaveURL(/\/night\/[\w-]{22}\/host$/);
	await expect(host.getByText('Nothing to undo yet.')).toBeVisible();
	return { host, link: host.url().replace(/\/host$/, '') };
}

async function join(browser: Browser, link: string, name: string): Promise<Page> {
	const page = await person(browser);
	await page.goto(link);
	await page.getByLabel('Your name').fill(name);
	await button(page, 'Join the queue').click();
	await expect(page.getByRole('heading', { name: 'Queue' })).toBeVisible();
	return page;
}

async function add(host: Page, ...names: string[]) {
	for (const name of names) {
		await host.getByLabel('Add someone without a phone').fill(name);
		await button(host, 'Add').click();
		await expect(host.getByText(`Change ${name}`, { exact: true })).toBeVisible();
	}
}

async function play(page: Page, ...squares: string[]) {
	await expect(page.locator('[role=status].status')).toContainText('Your move');
	for (const square of squares) {
		await page.locator(`[data-square="${square}"]`).focus();
		await page.keyboard.press('Enter');
	}
}

async function check(page: Page, phone = true) {
	if (phone) expect(await overflowing(page)).toEqual([]);
	const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
	expect(violations.map(({ id, nodes }) => `${id}: ${nodes[0].html}`)).toEqual([]);
}

test('an evening: join, get called, pick, play, and look back at it', async ({ browser }) => {
	test.setTimeout(90_000);
	const { host, link } = await begin(browser);
	const ann = await person(browser);
	const finished = await finishedIn(ann);
	await ann.goto(link);
	await check(ann);
	await ann.getByLabel('Your name').fill('Ann');
	await button(ann, 'Join the queue').click();
	await expect(ann.getByText('You are next. Stay close.')).toBeVisible();

	// Two people can't have one name.
	const bo = await person(browser);
	await bo.goto(link);
	await bo.getByLabel('Your name').fill('ann');
	await button(bo, 'Join the queue').click();
	await expect(bo.getByRole('alert')).toContainText('already has that name');
	await bo.getByLabel('Your name').fill('Bo');
	await button(bo, 'Join the queue').click();
	await expect(bo.getByText('Your place in the queue: 2')).toBeVisible();
	const cy = await join(browser, link, 'Cy');
	await check(cy);

	await button(host, 'Call Ann and Bo').click();
	await expect(bo.getByRole('heading', { name: 'You’re up, against Ann.' })).toBeVisible();
	await expect(bo).toHaveTitle('You’re up!');
	await choose(bo, 'Atomic');
	await expect(bo.getByText('captures explode', { exact: false })).toBeVisible();
	await check(bo);
	await check(host);
	await button(bo, 'Play Atomic').click();
	await expect(ann.getByText('Bo picked Atomic.')).toBeVisible();
	await check(ann);
	await button(ann, 'White').click();

	for (const page of [ann, bo]) await expect(page.locator('cg-board piece').first()).toBeVisible();
	await expect(ann.getByText('Bo', { exact: true })).toBeVisible();
	await play(ann, 'g1', 'f3');
	await play(bo, 'a7', 'a6');
	// A phone that goes to sleep or reloads comes back to its game.
	await ann.reload();
	await expect(ann.locator('[data-square="f3"]')).toHaveAccessibleName(/knight/);
	await play(ann, 'f3', 'g5');
	await play(bo, 'a6', 'a5');
	await play(ann, 'g5', 'f7');
	await expect(bo.getByText('You lose.')).toBeVisible();
	await expect(button(bo, 'Rematch')).toHaveCount(0);
	await check(bo);
	await button(bo, 'Back to the night').click();
	await expect(bo.getByText('Your place in the queue: 2')).toBeVisible();
	await button(ann, 'Back to the night').click();
	await expect(ann.getByText('You are on the throne. Defences: 1.')).toBeVisible();
	expect(finished).toHaveLength(1);

	// Anyone may ask to be a guest in what is kept.
	await bo.getByLabel('Show me as “Guest” in the saved results').check();
	await expect(host.getByText('Guest in results').first()).toBeAttached();
	await button(host, 'End the night').click();
	await expect(cy.getByText('Ann beat Guest')).toBeVisible();
	await expect(cy.getByText('Bo', { exact: true })).toHaveCount(0);
	await check(cy);
	await cy.getByRole('link', { name: 'Look through it' }).click();
	await expect(cy).toHaveURL(/\/analysis#/);
	await expect(cy.locator('cg-board piece').first()).toBeVisible();

	await cy.goto('/night');
	await expect(cy.locator(`a[href="${new URL(link).pathname}"]`)).toBeVisible();
});

test('the host can undo a result, even after the next game was called', async ({ browser }) => {
	const { host } = await begin(browser, { real: true });
	await add(host, 'Ann', 'Bo', 'Cy', 'Dee');
	await button(host, 'Call Ann and Bo').click();
	await host.getByLabel('Pick for Bo').selectOption('shogi');
	await button(host, 'White').click();
	await button(host, 'Bo won').click();
	await expect(host.getByText('Bo beat Ann. Shogi')).toBeVisible();
	await button(host, 'Call Cy').click();
	await expect(host.getByRole('heading', { name: 'Bo against Cy' })).toBeVisible();
	await check(host);
	await button(host, 'Undo').first().click();
	await button(host, 'Undo').first().click();
	await expect(host.getByRole('heading', { name: 'Ann against Bo' })).toBeVisible();
	await button(host, 'Put it back').click();
	await expect(button(host, 'Call Cy')).toBeVisible();
	await button(host, 'Undo').first().click();
	await button(host, 'Ann won').click();
	await expect(host.getByText('Ann beat Bo. Shogi')).toBeVisible();
	await expect(host.getByText('Defences: 1')).toBeVisible();
});

test('a champion who closes the browser is never taken off without asking', async ({ browser }) => {
	const { host, link } = await begin(browser);
	// Two minutes is a long test, so from here on the server's messages say people left two minutes sooner.
	await host.routeWebSocket(/\/nights\/[\w-]+\/host$/, (page) => {
		const server = page.connectToServer();
		server.onMessage((message) => page.send(String(message).replace(/"away":(\d+)/g, (_, since) => `"away":${since - 130_000}`)));
	});
	const ann = await join(browser, link, 'Ann');
	const bo = await join(browser, link, 'Bo');
	await button(host, 'Call Ann and Bo').click();
	await expect(ann.getByRole('heading', { name: 'You’re up, against Bo.' })).toBeVisible();
	await host.reload();
	await expect(host.getByRole('heading', { name: 'Ann against Bo' })).toBeVisible();
	await expect(host.getByText(/has been away/)).toHaveCount(0);
	await ann.context().close();
	await expect(host.getByText('Ann has been away for 2 min. What should happen?')).toBeVisible();
	await check(host);
	await button(host, 'Keep waiting').click();
	await expect(host.getByText(/has been away/)).toHaveCount(0);
	await expect(host.getByRole('heading', { name: 'Ann against Bo' })).toBeVisible();
	await host.reload();
	await button(host, 'Give the throne to Bo').click();
	await expect(bo.getByText('You are on the throne.')).toBeVisible();
});

test('a place in the queue is kept while sitting out, and after a reload', async ({ browser }) => {
	const { host, link } = await begin(browser);
	await add(host, 'Ann', 'Bo');
	const cy = await join(browser, link, 'Cy');
	await add(host, 'Dee');
	await button(cy, 'Sit out').click();
	await expect(cy.getByText('You are sitting out. You keep your place.')).toBeVisible();
	await button(host, 'Call Ann and Bo').click();
	await expect(button(host, 'Skip Bo')).toBeVisible();
	await cy.reload();
	await button(cy, 'I’m back').click();
	await expect(cy.getByText('You are next. Stay close.')).toBeVisible();

	// The link by itself is nobody: another phone has to join with a name of its own.
	const stranger = await person(browser);
	await stranger.goto(link);
	await expect(stranger.getByLabel('Your name')).toHaveValue('');
	await expect(button(stranger, 'Sit out')).toHaveCount(0);

	await host.getByText('Change Cy', { exact: true }).click();
	await button(host, 'Remove').filter({ visible: true }).click();
	await expect(cy.getByRole('heading', { name: 'You are no longer in this night' })).toBeVisible();
});

test('the big screen shows three thrones with nothing to press, and a hidden name goes in one tap', async ({ browser }) => {
	const { host, link } = await begin(browser);
	await add(host, 'Ann', 'Bo', 'Cy', 'Dee', 'Eli', 'Fay', 'Rude Word', 'Gus', 'Hal', 'Ida', 'Jo', 'Kit', 'Lou', 'Max', 'Ned', 'Oz');
	const screen = await person(browser, tv);
	await screen.goto(`${link}/screen`);
	await expect(screen.getByText('The throne is empty.')).toBeVisible();
	await choose(host, '3');
	for (const names of ['Ann and Bo', 'Cy and Dee', 'Eli and Fay']) await button(host, `Call ${names}`).first().click();
	await expect(screen.getByRole('heading', { name: 'Throne 3' })).toBeVisible();
	await expect(screen.getByText('Fay', { exact: true })).toBeVisible();
	await expect(screen.getByText('and 5 more')).toBeVisible();
	await expect(screen.locator('button, a, input, select, summary')).toHaveCount(0);

	await expect(screen.getByText('Rude Word')).toBeVisible();
	await host.getByRole('listitem').filter({ hasText: 'Rude Word' }).getByRole('button', { name: 'Hide name' }).click();
	await expect(screen.getByText('Rude Word')).toHaveCount(0);

	// It fits a TV without scrolling, and the smallest words can be read from five metres.
	const [width, height] = await screen.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.scrollHeight]);
	expect([width, height]).toEqual([1920, 1080]);
	const smallest = await screen.evaluate(() => Math.min(...[...document.querySelectorAll('main *:not(.sr-only, svg *)')].filter((each) => [...each.childNodes].some((node) => node.nodeType === 3 && node.textContent!.trim())).map((each) => parseFloat(getComputedStyle(each).fontSize))));
	expect(smallest).toBeGreaterThanOrEqual(30);
	await check(screen, false);
});

test('a one-variant title from the first round to the winner', async ({ browser }) => {
	const { host } = await begin(browser, { real: true });
	await add(host, 'Ann', 'Bo', 'Cy', 'Dee');
	await host.getByText('One-variant title', { exact: true }).click();
	await host.getByRole('combobox', { name: 'Variant' }).selectOption('antichess');
	await host.getByRole('group', { name: 'Rounds' }).getByRole('radio', { name: '3' }).check();
	await button(host, 'Begin the title').click();
	for (const round of ['1', '2', '3']) {
		await button(host, `Begin round ${round}`).click();
		await expect(host.getByText(`Round ${round} of 3`)).toBeVisible();
		if (round === '1') await check(host);
		// The name that comes first in the alphabet always wins, so nobody is level with Ann.
		for (let left = 2; left; left--) {
			const names = (await button(host, / won$/).allTextContents()).map((text) => text.replace(' won', '')).slice(0, 2).sort();
			await button(host, `${names[0]} won`).click();
			await expect(button(host, / won$/)).toHaveCount((left - 1) * 2);
		}
	}
	await button(host, 'End the night').click();
	await host.getByRole('link', { name: 'See the results' }).click();
	await expect(host.getByText('Antichess night champion')).toBeVisible();
	await expect(host.getByText('Antichess night champion').locator('..')).toContainText('Ann');
	await check(host);
});

test('a wrong key opens nothing, and a right one can be forgotten', async ({ browser }) => {
	const page = await person(browser);
	await page.goto('/night/host');
	await page.getByLabel('Host key').fill('not-the-key');
	await button(page, 'Continue').click();
	await expect(page.getByRole('alert')).toHaveText('That key is not right.');
	await page.getByLabel('Host key').fill('A'.repeat(43));
	await button(page, 'Continue').click();
	await expect(page.getByRole('alert')).toHaveText('That key is not right.');
	await page.getByLabel('Host key').fill(key);
	await button(page, 'Continue').click();
	await expect(page.getByRole('heading', { name: 'New night' })).toBeVisible();
	await check(page);
	await button(page, 'Forget the key on this device').click();
	await expect(page.getByLabel('Host key')).toHaveValue('');
});

test('every page of a night was built in every language', async ({ request }) => {
	for (const prefix of ['', '/zh-hans', '/zh-hant', '/ja', '/ko', '/vi']) {
		for (const path of ['/night', '/night/host', '/night/some-id', '/night/some-id/host', '/night/some-id/screen']) {
			expect((await request.get(prefix + path)).status(), prefix + path).toBe(200);
		}
	}
});
