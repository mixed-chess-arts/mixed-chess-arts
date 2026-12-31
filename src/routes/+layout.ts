import { langOf, loadText } from '#lib/text/languages.ts';
import type { LayoutLoad } from './$types';

// Build every page to a plain HTML file. There is no server in version 1.
export const prerender = true;

/** Runs before any page shows. What it returns is `page.data` in every component. */
export const load: LayoutLoad = async ({ url }) => {
	const lang = langOf(url.pathname);
	return { lang, text: await loadText(lang) };
};
