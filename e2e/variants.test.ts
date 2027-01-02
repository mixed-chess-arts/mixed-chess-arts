import { expect, test, type Page } from '@playwright/test';

/** Every variant but atomic, which has its own tests. */
interface Variant {
	id: string;
	name: string;
	steps: number;
	/** The YouTube video on its rules page. */
	video?: string;
	/** A first move that the computer then replies to. */
	opening?: string;
	/** A full game for two. */
	game: string;
	ending: string[];
}

const variants: Variant[] = [
	{
		id: 'antichess',
		name: 'Antichess',
		steps: 7,
		video: 'InpO7-DfApU',
		// From src/lib/rules/antichess.test.ts.
		game:
			'b1a3 a7a5 a3b5 b7b6 b5c7 d8c7 a2a3 c7h2 h1h2 c8b7 h2h7 b7g2 h7g7 g2f1 g7f7 f1e2 f7e7 f8e7 ' +
			'd1e2 e7a3 a1a3 h8h3 e2e8 h3a3 e8g8 a3b3 c2b3 b8c6 g8a8 c6d4 a8a5 d4b3 a5b6 b3d2 e1d2 d7d6 b6d6',
		ending: ['Black wins.', 'Black has no pieces left.']
	},
	{
		id: 'chess',
		name: 'Western chess',
		steps: 16,
		video: 'PS3HObuszII',
		// Morphy at the opera, 1858. It includes castling.
		game:
			'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 ' +
			'b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8',
		ending: ['White wins.', 'Checkmate.']
	},
	{
		id: 'xiangqi',
		name: 'Xiangqi',
		steps: 18,
		video: 'qcFH-f9Llu4',
		opening: 'a4a5',
		// From src/lib/rules/xiangqi.test.ts. It uses rank 10.
		game: 'h3h5 h8h1 b3e3 b8b7 e3e7 a10a9 h5e5',
		ending: ['White wins.', 'Checkmate.']
	},
	{
		id: 'janggi',
		name: 'Janggi',
		steps: 21,
		video: 'PS_ATmOBLMA',
		opening: 'a4a5',
		// From src/lib/rules/janggi.test.ts.
		game: 'e2d3 e9e10 i1i2 d10d9 i2f2 e10d10 f2f10',
		ending: ['White wins.', 'Checkmate.']
	},
	{
		id: 'shogi',
		name: 'Shogi',
		steps: 23,
		video: 'E-0SfI_NfUE',
		opening: 'a3a4',
		// From src/lib/rules/shogi.test.ts. It has drops, and promotes twice.
		game: 'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 B@b4 d9e8 c3i9+ a7a6 L@h8 e7e6 i9h9 a9a8 N@c2 e8e7 h9f7 g6g5 b4e7- g9h8 G@d9',
		ending: ['White wins.', 'Checkmate.']
	},
	{
		id: 'chaturanga',
		name: 'Chaturanga',
		steps: 12,
		video: 'eg90yzQbEQQ',
		// From src/lib/rules/chaturanga.test.ts. An elephant jumps out over its own soldiers.
		game: 'g1h3 h7h6 h3f4 c8e6 f4e6 g8f6 e6g7',
		ending: ['White wins.', 'Checkmate.']
	}
];

const status = (page: Page) => page.getByRole('status');
const pieces = (page: Page) => page.locator('cg-board piece:not(.fading)');
const square = (page: Page, name: string) => page.locator(`[data-square=${name}]`);
const hand = (page: Page, side: string) => page.getByRole('group', { name: `${side}’s captured pieces` });
const held = (page: Page, side: string, letter: string) => hand(page, side).locator(`[data-hand=${letter}]`);

/** Taps a square such as `e4` or `h10`, on a board of any size. */
async function tap(page: Page, name: string) {
	const box = (await page.locator('cg-board').boundingBox())!;
	const rows = await page.locator('.squares [role=row]').count();
	const size = box.height / rows;
	await page.touchscreen.tap(box.x + ('abcdefghi'.indexOf(name[0]) + 0.5) * size, box.y + (rows + 0.5 - Number(name.slice(1))) * size);
}

/** `P@e5` drops a captured pawn. When there is a choice, `e6e7+` promotes and `e6e7-` does not. */
async function move(page: Page, uci: string) {
	const [to, from] = uci.match(/[a-i]\d+/g)!.reverse();
	if (from) {
		await tap(page, from);
		await expect(page.locator('cg-board square.selected')).toHaveCount(1);
	} else {
		await page.locator(`[data-hand=${uci[0].toLowerCase()}]:enabled`).tap();
		await expect(page.locator('[data-hand][aria-pressed=true]')).toHaveCount(1);
	}
	await tap(page, to);
	const promote = page.getByRole('button', { name: 'Promote', exact: true });
	if (uci.endsWith('+')) await promote.tap();
	if (uci.endsWith('-')) await page.getByRole('button', { name: 'Keep', exact: true }).tap();
}

/** Plays moves for both sides, waiting for each piece to stop sliding. */
async function playBoth(page: Page, moves: string, first: 'White' | 'Black' = 'White') {
	let mover: string = first;
	for (const uci of moves.split(' ')) {
		await expect(status(page)).toContainText(`${mover} to move.`);
		await move(page, uci);
		await expect(status(page)).not.toContainText(`${mover} to move.`);
		mover = mover === 'White' ? 'Black' : 'White';
		await page.waitForTimeout(220);
		await expect(page.locator('cg-board piece.anim, cg-board piece.fading')).toHaveCount(0);
	}
}

async function open(page: Page, path: string) {
	await page.goto(path);
	await expect(pieces(page)).toHaveCount(path.includes('shogi') ? 40 : 32);
}

test.beforeEach(async ({ page, context }) => {
	page.on('pageerror', (error) => {
		throw error;
	});
	await context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'video' }));
});

for (const { id, name, steps, video, opening = 'a2a3', game, ending } of variants) {
	test(`${id}: the rules page has its pictures and video, and leads to both boards`, async ({ page }) => {
		await page.goto(`/${id}`);
		await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
		await expect(page.getByRole('img', { name: /./ }).filter({ has: page.locator('svg') })).toHaveCount(steps);
		if (video) await expect(page.getByRole('link', { name: /^Video: / })).toHaveAttribute('href', `https://www.youtube.com/watch?v=${video}`);
		await expect(page.locator('iframe')).toHaveCount(0);

		await page.getByRole('link', { name: 'Play a friend on one screen' }).first().tap();
		await expect(page).toHaveURL(`/play/${id}/friend`);
		await expect(status(page)).toContainText('White to move.');
		await page.getByRole('link', { name: 'Play the computer' }).tap();
		await expect(page).toHaveURL(`/play/${id}`);
		await expect(status(page)).toContainText('Your move.');
		await page.getByRole('link', { name: /^How .* works$/ }).tap();
		await expect(page).toHaveURL(`/${id}`);
		if (video) await page.getByRole('link', { name: /^Video: / }).click();
		if (video) await expect(page.frameLocator('iframe').getByText('video')).toBeVisible();
	});

	for (const path of [`/${id}`, `/play/${id}`, `/play/${id}/friend`]) {
		test(`${path} has its symbol, and fits 320 px and up`, async ({ page }) => {
			await page.goto(path);
			const symbol = page.locator('h1 img');
			await expect(symbol).toBeVisible();
			await expect.poll(() => symbol.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
			for (const width of [320, 360, 768, 1360]) {
				await page.setViewportSize({ width, height: 800 });
				expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
			}
		});
	}

	test(`${id}: a full game by touch`, async ({ page }) => {
		test.setTimeout(60_000);
		await open(page, `/play/${id}/friend`);
		await playBoth(page, game);
		for (const words of ending) await expect(status(page)).toContainText(words);
	});

	test(`${id}: every level of the computer replies`, async ({ page }) => {
		await open(page, `/play/${id}`);
		for (const level of ['1', '2', '3', '4', '5']) {
			await page.getByRole('radio', { name: level }).check();
			await page.locator('cg-board').evaluate((board) => board.scrollIntoView({ block: 'center' }));
			await move(page, opening);
			await expect(status(page)).toContainText(/is thinking|Getting the computer ready/);
			await expect(status(page)).toContainText('Your move.', { timeout: 10_000 });
			await page.getByRole('button', { name: 'Undo' }).tap();
			await expect(square(page, opening.slice(0, 2))).toHaveAccessibleName(/, white (pawn|soldier)$/);
			await page.waitForTimeout(300);
		}
	});
}

test('antichess says when you must capture', async ({ page }) => {
	await open(page, '/play/antichess/friend');
	await playBoth(page, 'e2e4');
	await expect(status(page)).not.toContainText('You must capture.');
	await move(page, 'b7b5');
	await expect(status(page)).toContainText('White to move. You must capture.');
	await tap(page, 'd2'); // this pawn may not move
	await expect(page.locator('cg-board square.selected')).toHaveCount(0);
	await move(page, 'f1b5');
	await expect(square(page, 'b5')).toHaveAccessibleName('b5, white bishop, just moved');
});

test('chess: castling moves the rook, and en passant removes the pawn', async ({ page }) => {
	await open(page, '/play/chess/friend');
	await playBoth(page, 'g1f3 a7a6 g2g3 a6a5 f1g2 a5a4 e1g1 h7h6');
	await expect(square(page, 'g1')).toHaveAccessibleName('g1, white king');
	await expect(square(page, 'f1')).toHaveAccessibleName('f1, white rook');
	await playBoth(page, 'e2e4 h6h5 e4e5 d7d5 e5d6');
	await expect(square(page, 'd5')).toHaveAccessibleName('d5, empty');
	await expect(square(page, 'd6')).toHaveAccessibleName('d6, white pawn, just moved');
	await expect(pieces(page)).toHaveCount(31);
});

test('chaturanga: its own pieces, and no double step', async ({ page }) => {
	await open(page, '/play/chaturanga/friend');
	await expect(square(page, 'c1')).toHaveAccessibleName('c1, white elephant');
	await expect(square(page, 'd8')).toHaveAccessibleName('d8, black minister');
	await tap(page, 'e2');
	await expect(square(page, 'e3')).toHaveAccessibleName('e3, empty, can move here');
	await expect(square(page, 'e4')).toHaveAccessibleName('e4, empty');
	await tap(page, 'c1');
	await expect(square(page, 'e3')).toHaveAccessibleName('e3, empty, can move here');
});

test('xiangqi: points on rank 10 work by touch, keyboard and on a flipped board', async ({ page }) => {
	await open(page, '/play/xiangqi/friend');
	await expect(square(page, 'e10')).toHaveAccessibleName('e10, black king');
	await expect(square(page, 'h3')).toHaveAccessibleName('h3, white cannon');

	// The white cannon jumps the black one, and captures on rank 10.
	await tap(page, 'h3');
	await expect(square(page, 'h10')).toHaveAccessibleName('h10, black horse, can move here');
	await expect(square(page, 'h8')).toHaveAccessibleName('h8, black cannon');
	await tap(page, 'h10');
	await expect(square(page, 'h10')).toHaveAccessibleName('h10, white cannon, just moved');
	await expect(pieces(page)).toHaveCount(31);

	await square(page, 'i10').focus();
	await page.keyboard.press('Enter');
	await page.keyboard.press('ArrowLeft');
	await page.keyboard.press('Enter');
	await expect(status(page)).toContainText('White to move.');
	await expect(square(page, 'h10')).toHaveAccessibleName('h10, black rook, just moved');

	await page.getByRole('button', { name: 'Flip board' }).tap();
	const top = (await square(page, 'e1').boundingBox())!;
	const bottom = (await square(page, 'e10').boundingBox())!;
	expect(top.y).toBeLessThan(bottom.y);
});

test('xiangqi: points are as big as a 360 px phone allows, and square', async ({ page }) => {
	await open(page, '/play/xiangqi');
	const { width, height } = (await square(page, 'e4').boundingBox())!;
	expect(width).toBeCloseTo(40, 0);
	expect(height).toBeCloseTo(width, 0);
	for (const each of await page.locator('.buttons button, .levels label').all()) {
		expect((await each.boundingBox())!.height).toBeGreaterThanOrEqual(44);
	}
});

test('janggi: choose a setup, and the computer plays on from it', async ({ page }) => {
	await open(page, '/play/janggi');
	const left = page.getByRole('button', { name: 'Left', exact: true });
	await expect(square(page, 'b1')).toHaveAccessibleName('b1, white horse');
	await left.tap();
	await expect(left).toHaveAttribute('aria-pressed', 'true');
	await expect(square(page, 'b1')).toHaveAccessibleName('b1, white elephant');
	await expect(square(page, 'c1')).toHaveAccessibleName('c1, white horse');
	await expect(square(page, 'g1')).toHaveAccessibleName('g1, white elephant');

	await page.locator('cg-board').evaluate((board) => board.scrollIntoView({ block: 'center' }));
	await move(page, 'a4a5');
	await expect(left).toHaveCount(0);
	await expect(status(page)).toContainText('Your move.', { timeout: 10_000 });
	await page.getByRole('button', { name: 'Undo' }).tap();
	await expect(square(page, 'b1')).toHaveAccessibleName('b1, white elephant');
	await left.tap();
	await expect(square(page, 'b1')).toHaveAccessibleName('b1, white horse');
});

test('janggi: Black can choose a setup too, and left is as you see it', async ({ page }) => {
	await open(page, '/play/janggi');
	await page.getByRole('button', { name: 'Play Black' }).tap();
	await expect(status(page)).toContainText('Your move.', { timeout: 10_000 });
	await page.getByRole('button', { name: 'Left', exact: true }).tap();
	await expect(square(page, 'h10')).toHaveAccessibleName('h10, black elephant');
	await expect(square(page, 'b10')).toHaveAccessibleName('b10, black horse');
	await expect(status(page)).toContainText('Your move.', { timeout: 10_000 });
});

test('janggi: two passes end the game on points', async ({ page }) => {
	await open(page, '/play/janggi/friend');
	const pass = page.getByRole('button', { name: 'Pass', exact: true });
	await expect(page.getByText('Points: White 72, Black 73.5.')).toBeVisible();
	await pass.tap();
	await expect(status(page)).toContainText('Black to move. White passed.');
	await pass.tap();
	await expect(status(page)).toContainText('Black wins.');
	await expect(status(page)).toContainText('Points decide.');
	await expect(pass).toBeDisabled();
	await page.getByRole('button', { name: 'Undo' }).tap();
	await expect(status(page)).toContainText('Black to move. White passed.');
});

test('janggi: when the kings face, break it or pass', async ({ page }) => {
	await open(page, '/play/janggi/friend');
	await playBoth(page, 'e4d4 e7d7');
	await expect(status(page)).toContainText('White to move. The kings face each other.');
	await page.getByRole('button', { name: 'Pass', exact: true }).tap();
	await expect(status(page)).toContainText('Black wins.');
	await expect(status(page)).toContainText('Points decide.');
});

test('shogi: capture a piece, then drop it by touch, and take it back', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	await expect(hand(page, 'White')).toContainText('White has no captured pieces.');
	await playBoth(page, 'c3c4 g7g6 b2h8+');
	await expect(square(page, 'h8')).toHaveAccessibleName('h8, white dragon horse, just moved');
	await expect(held(page, 'White', 'b')).toHaveAccessibleName('bishop, 1 to drop');
	await expect(held(page, 'White', 'b')).toBeDisabled(); // Black's turn
	await playBoth(page, 'g9h8', 'Black');
	await expect(held(page, 'Black', 'b')).toHaveAccessibleName('bishop, 1 to drop');

	await held(page, 'White', 'b').tap();
	await expect(held(page, 'White', 'b')).toHaveAttribute('aria-pressed', 'true');
	await expect(square(page, 'e5')).toHaveAccessibleName('e5, empty, can move here');
	await expect(square(page, 'a3')).toHaveAccessibleName('a3, white pawn');
	await held(page, 'White', 'b').tap(); // a second tap puts it back
	await expect(held(page, 'White', 'b')).toHaveAttribute('aria-pressed', 'false');
	await expect(square(page, 'e5')).toHaveAccessibleName('e5, empty');

	await move(page, 'B@e5');
	await expect(square(page, 'e5')).toHaveAccessibleName('e5, white bishop, just moved');
	await expect(hand(page, 'White')).toContainText('White has no captured pieces.');
	await page.getByRole('button', { name: 'Undo' }).tap();
	await expect(square(page, 'e5')).toHaveAccessibleName('e5, empty');
	await expect(held(page, 'White', 'b')).toBeEnabled();
});

test('shogi: drop a piece with the keyboard', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	await playBoth(page, 'c3c4 g7g6 b2h8+');
	await playBoth(page, 'g9h8', 'Black');
	await held(page, 'White', 'b').focus();
	await page.keyboard.press('Enter');
	const focused = page.locator('[data-square]:focus');
	await expect(focused).toHaveCount(1);
	await page.keyboard.press('Escape');
	await expect(held(page, 'White', 'b')).toHaveAttribute('aria-pressed', 'false');

	await held(page, 'White', 'b').focus();
	await page.keyboard.press('Enter');
	while (!(await focused.getAttribute('aria-label'))!.includes('can move here')) await page.keyboard.press('ArrowUp');
	const target = (await focused.getAttribute('data-square'))!;
	await page.keyboard.press('Enter');
	await expect(square(page, target)).toHaveAccessibleName(`${target}, white bishop, just moved`);
	await expect(status(page)).toContainText('Black to move.');
});

test('shogi: you choose whether to promote, and can change your mind', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	await playBoth(page, 'c3c4 g7g6');
	await move(page, 'b2h8');
	const dialog = page.getByRole('dialog');
	await expect(dialog).toContainText('Promote this piece?');
	await expect(dialog.getByRole('button')).toHaveText(['Promote', 'Keep', 'Cancel']);
	await dialog.getByRole('button', { name: 'Cancel' }).tap();
	await expect(square(page, 'b2')).toHaveAccessibleName('b2, white bishop');
	await expect(status(page)).toContainText('White to move.');
	await move(page, 'b2h8');
	await dialog.getByRole('button', { name: 'Keep' }).tap();
	await expect(square(page, 'h8')).toHaveAccessibleName('h8, white bishop, just moved');
});

test('shogi: pieces point the right way when the board turns', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	const upsideDown = (side: string) =>
		page.locator(`cg-board piece.${side}.k-piece`).evaluate((piece) => getComputedStyle(piece).backgroundImage.includes('rotate(180'));
	expect([await upsideDown('white'), await upsideDown('black')]).toEqual([false, true]);
	await page.getByRole('button', { name: 'Flip board' }).tap();
	await expect.poll(() => upsideDown('white')).toBe(true);
	expect(await upsideDown('black')).toBe(false);
	const [top, bottom] = [await hand(page, 'White').boundingBox(), await hand(page, 'Black').boundingBox()];
	expect(top!.y).toBeLessThan(bottom!.y);
});

test('shogi: squares are square, and captured pieces are big enough to tap', async ({ page }) => {
	await open(page, '/play/shogi/friend');
	await playBoth(page, 'c3c4 g7g6 b2h8+');
	for (const width of [320, 360]) {
		await page.setViewportSize({ width, height: 800 });
		await expect.poll(async () => (await square(page, 'e4').boundingBox())!.width).toBeCloseTo(width / 9, 0);
		const box = (await square(page, 'e4').boundingBox())!;
		expect(box.height).toBeCloseTo(box.width, 0);
		const button = (await held(page, 'White', 'b').boundingBox())!;
		expect(Math.min(button.width, button.height)).toBeGreaterThanOrEqual(44);
	}
});
