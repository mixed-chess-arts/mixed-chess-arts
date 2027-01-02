import { loadWords, matchIsOn } from '#lib/match/words.ts';
import type { PageLoad } from './$types';

export const prerender = matchIsOn;
/** What it returns is `data` in the page. */
export const load: PageLoad = ({ params }) => loadWords(params.lang);
