import { loadFeature } from '#lib/text/features.ts';
import type { EntryGenerator, PageLoad } from './$types';

/**
 * /g/new makes a game. A game's id is not known when the site is built, so one page is built for them all,
 * at /g/game. static/_redirects tells Cloudflare to send it. In the browser, `params.id` is the real one.
 */
export const entries: EntryGenerator = () => [{ id: 'new' }, { id: 'game' }];

/** What it returns is `data` in the page. */
export const load: PageLoad = async ({ params }) => ({ words: await loadFeature('challenge', params.lang ?? 'en') });
