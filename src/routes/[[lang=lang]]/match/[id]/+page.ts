import { loadWords, matchIsOn } from '#lib/match/words.ts';
import type { EntryGenerator, PageLoad } from './$types';

export const prerender = matchIsOn;
/** One page is built for every match, at /match/game, as for /g. static/_redirects sends it. In the browser, `params.id` is the real one. */
export const entries: EntryGenerator = () => [{ id: 'game' }];
/** What it returns is `data` in the page. */
export const load: PageLoad = ({ params }) => loadWords(params.lang);
