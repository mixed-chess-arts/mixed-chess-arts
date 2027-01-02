import { expect, test } from '@playwright/test';

test('pages send the security headers, and only pages with the engine get its two', async ({ request }) => {
	for (const path of ['/', '/atomic', '/g/some-id', '/ja/g/some-id', '/night', '/night/host', '/night/some-id', '/night/some-id/screen', '/ja/night/some-id/host', '/play/atomic', '/survival', '/analysis', '/ja/survival', '/ja/analysis']) {
		const headers = (await request.get(path)).headers();
		expect(headers['content-security-policy']).toContain("frame-ancestors 'none'");
		expect(headers['x-content-type-options']).toBe('nosniff');
		expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
		expect(headers['permissions-policy']).toContain('camera=()');
		const engine = /play|survival|analysis/.test(path);
		expect(headers['cross-origin-embedder-policy'], path).toBe(engine ? 'require-corp' : undefined);
		expect(headers['cross-origin-opener-policy'], path).toBe(engine ? 'same-origin' : undefined);
	}
});

test('every variant loads without letting the page build code from text', async ({ page }) => {
	for (const variant of ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi']) {
		await page.goto(`/play/${variant}`);
		const policy = await page.locator('meta[http-equiv="content-security-policy"]').getAttribute('content');
		expect(policy).toContain("'wasm-unsafe-eval'");
		expect(policy).not.toContain("'unsafe-eval'");
		await expect(page.getByRole('status')).toContainText('Your move.');
	}
});

test('the content policy blocks other scripts, and nothing the site needs', async ({ page, context }) => {
	await context.route('https://www.youtube-nocookie.com/**', (route) => route.fulfill({ contentType: 'text/html', body: 'video' }));
	await page.addInitScript(() => {
		const all: string[] = ((window as unknown as { blocked: string[] }).blocked = []);
		document.addEventListener('securitypolicyviolation', (event) => all.push(`${event.violatedDirective} ${event.blockedURI}`));
	});
	const blocked = () => page.evaluate(() => (window as unknown as { blocked: string[] }).blocked);
	for (const path of ['/', '/variants', '/puzzle', '/shogi', '/play/atomic', '/no-such-page']) {
		await page.goto(path);
		await page.waitForTimeout(700);
		expect(await blocked(), path).toEqual([]);
	}

	// The engine runs in its own workers, so play a move against it.
	await page.goto('/play/atomic');
	for (const square of ['e2', 'e4']) {
		await page.locator(`[data-square=${square}]`).focus();
		await page.keyboard.press('Enter');
	}
	await expect(page.getByRole('status')).toContainText('Your move.', { timeout: 10_000 });
	await expect(page.locator('[data-square=e4]')).toHaveAccessibleName(/white pawn/);
	expect(await blocked()).toEqual([]);

	await page.evaluate(() => {
		const script = document.createElement('script');
		script.textContent = 'window.hacked = true';
		document.head.append(script);
	});
	expect(await page.evaluate(() => 'hacked' in window)).toBe(false);
	await expect.poll(blocked).toHaveLength(1);
});
