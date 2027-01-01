import { langOf, loadText } from '#lib/text/languages.ts';
import { firstGames } from '#lib/variants/first.ts';
import type { LayoutLoad } from './$types';

// Build every page to a plain HTML file. There is no server in version 1.
export const prerender = true;

/** Runs before any page shows. What it returns is `page.data` in every component. */
export const load: LayoutLoad = async ({ url }) => {
	const lang = langOf(url.pathname);
	// Languages whose own game has characters on its pieces need them from the start. See style.svelte.ts.
	const traditional = ['xiangqi', 'janggi', 'shogi'].includes(firstGames[lang].first);
	const [text, board] = await Promise.all([loadText(lang), traditional ? import('#lib/board/characters.ts') : undefined]);
	return { lang, text, characters: board?.characters };
};
