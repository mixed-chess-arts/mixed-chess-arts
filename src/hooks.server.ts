import type { Handle } from '@sveltejs/kit/hooks';
import { langOf, languages } from '#lib/text/languages.ts';

/** Runs for each page as it is built, and fills in app.html: the page's language, and on `/` the script that picks the visitor's. */
export const handle: Handle = ({ event, resolve }) => {
	const { pathname } = event.url;
	const choose = pathname === '/' ? '<script src="/language.js"></script>' : '';
	return resolve(event, {
		transformPageChunk: ({ html }) => html.replace('%lang%', languages[langOf(pathname)].tag).replace('%choose%', choose)
	});
};
