import { chooseLang, savedKey } from '#lib/text/choose.ts';
import { published } from '#lib/text/languages.ts';

// Written once when the site is built. Only the English home page uses it: see hooks.server.ts.
export const prerender = true;

/**
 * Runs before the home page shows. It opens the visitor's language in place of this page, so the Back
 * button skips it, and hides this page meanwhile so no English flashes past. Someone who came here
 * from another page of this site has chosen English already.
 */
const script = `{
	const choose = ${chooseLang.toString()};
	let saved = null;
	try { saved = localStorage.getItem(${JSON.stringify(savedKey)}); } catch {}
	const lang = choose(${JSON.stringify(published)}, navigator.languages, saved);
	if (lang !== 'en' && !document.referrer.startsWith(location.origin + '/')) {
		document.documentElement.style.display = 'none';
		location.replace('/' + lang + location.search + location.hash);
	}
}
`;

export const GET = (): Response => new Response(script, { headers: { 'Content-Type': 'text/javascript' } });
