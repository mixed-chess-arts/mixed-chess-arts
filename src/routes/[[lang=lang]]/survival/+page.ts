import { loadFeature } from '#lib/text/features.ts';
import type { PageLoad } from './$types';

/** What it returns is `data` in the page. */
export const load: PageLoad = async ({ params }) => ({ words: await loadFeature('survival', params.lang ?? 'en') });
