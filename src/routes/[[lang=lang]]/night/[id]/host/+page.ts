import { isOn, needs } from '#lib/site/switches.ts';
import { loadFeature } from '#lib/text/features.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = isOn('night');
export const entries: EntryGenerator = () => [{ id: 'some' }];

export const load: PageLoad = async ({ params }) => {
	needs('night');
	return { words: await loadFeature('night', params.lang ?? 'en') };
};
