import { isOn, needs } from '#lib/site/switches.ts';
import { loadFeature } from '#lib/text/features.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = isOn('night');

/** A night's id is not known when the site is built, so every night gets the page at /night/some. See static/_redirects. */
export const entries: EntryGenerator = () => [{ id: 'some' }];

export const load: PageLoad = async ({ params }) => {
	needs('night');
	const lang = params.lang ?? 'en';
	// A player's page becomes their board, which has words of its own.
	const [words, challenge] = await Promise.all([loadFeature('night', lang), loadFeature('challenge', lang)]);
	return { words, challenge };
};
