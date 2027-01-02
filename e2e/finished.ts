import type { Page } from '@playwright/test';
import type { Finished } from '../src/lib/games/finished.ts';

/** Every game this page says has finished, even after a reload. Call it before opening the page. */
export async function finishedIn(page: Page): Promise<Finished[]> {
	const all: Finished[] = [];
	await page.exposeFunction('sayFinished', (finished: Finished) => void all.push(finished));
	await page.addInitScript(() => window.addEventListener('mca:finished', (event) => (window as unknown as { sayFinished: (finished: unknown) => void }).sayFinished((event as CustomEvent).detail)));
	return all;
}
