import { isOn, needs } from '#lib/site/switches.ts';
import { loadFeature } from '#lib/text/features.ts';
import { published } from '#lib/text/languages.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = isOn('night');
/** Every language by name. Other pages are found through the language links in the footer, and this one has no footer. */
export const entries: EntryGenerator = () => published.map((lang) => (lang === 'en' ? { id: 'some' } : { lang, id: 'some' }));

/** `bare` leaves out the menu and the footer, so a TV shows only the night. */
export const load: PageLoad = async ({ params }) => {
	needs('night');
	return { words: await loadFeature('night', params.lang ?? 'en'), bare: true };
};
