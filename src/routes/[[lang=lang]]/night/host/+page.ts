import { isOn, needs } from '#lib/site/switches.ts';
import { loadFeature } from '#lib/text/features.ts';
import type { PageLoad } from './$types';

export const prerender = isOn('night');

/** What it returns is `data` in the page. */
export const load: PageLoad = async ({ params }) => {
	needs('night');
	return { words: await loadFeature('night', params.lang ?? 'en') };
};
