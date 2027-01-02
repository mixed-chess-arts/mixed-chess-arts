import { siteUrl } from '#lib/site/links.ts';
import { inLang, published } from '#lib/text/languages.ts';
import { playable } from '#lib/variants/playable.ts';

// Written once when the site is built, like every page.
export const prerender = true;

const paths = ['/', '/variants', '/puzzle', '/survival', '/g/new', '/analysis', ...playable.flatMap((id) => [`/${id}`, `/play/${id}`, `/play/${id}/friend`]), '/licences', '/privacy', '/terms'];
const all = published.filter((lang) => lang !== 'en-xa').flatMap((lang) => paths.map((path) => inLang(lang, path)));

export function GET(): Response {
	const urls = all.map((path) => `\t<url><loc>${siteUrl}${path}</loc></url>`).join('\n');
	const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
	return new Response(xml, { headers: { 'Content-Type': 'application/xml' } });
}
