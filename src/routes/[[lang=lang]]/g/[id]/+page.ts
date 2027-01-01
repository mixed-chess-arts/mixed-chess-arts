import { loadFeature } from '#lib/text/features.ts';
import type { EntryGenerator, PageLoad } from './$types';

/**
 * A game's id is not known when the site is built, so one page is built, at /g/game. static/_redirects
 * tells Cloudflare to send it for every other id. In the browser, `params.id` is the real one.
 */
export const entries: EntryGenerator = () => [{ id: 'game' }];

/** What it returns is `data` in the page. */
export const load: PageLoad = async ({ params }) => ({ words: await loadFeature('challenge', params.lang ?? 'en') });
