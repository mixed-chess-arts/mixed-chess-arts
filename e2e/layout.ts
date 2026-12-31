import type { Page } from '@playwright/test';

/** Anything wider than the screen, and any button or link whose words do not fit in it. */
export const overflowing = (page: Page) =>
	page.evaluate(() => {
		const screen = 360; // not innerWidth, which grows to fit a page that is too wide
		const wide = document.documentElement.scrollWidth > screen ? [`page is ${document.documentElement.scrollWidth}px wide`] : [];
		const boxes = [...document.querySelectorAll<HTMLElement>('h1, h2, h3, p, a, button, legend, label')];
		const out = boxes.filter((each) => {
			if (!each.checkVisibility() || each.closest('.sr-only, .skip, .squares')) return false;
			const { left, right } = each.getBoundingClientRect();
			return left < -1 || right > screen + 1 || each.scrollWidth > each.clientWidth + 1 && getComputedStyle(each).display !== 'inline';
		});
		return [...wide, ...out.map((each) => each.outerHTML.slice(0, 160))];
	});
