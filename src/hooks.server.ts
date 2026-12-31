import type { Handle } from '@sveltejs/kit/hooks';
import { langOf, languages } from '#lib/text/languages.ts';

/** Runs for each page as it is built, and puts its language into app.html. */
export const handle: Handle = ({ event, resolve }) =>
	resolve(event, { transformPageChunk: ({ html }) => html.replace('%lang%', languages[langOf(event.url.pathname)].tag) });
