import { keep, recall } from '#lib/saving/index.ts';
import { langOf, published, type Lang } from './languages.ts';

/** Where the visitor's own choice is kept on their device. */
export const savedKey = 'language';

/**
 * The language for someone arriving at the home page: their own choice from before, then the first
 * language their browser asks for that we have, then English. It goes by language, never by location.
 * `/language.js` is made from this function's own text, so it can't use anything from outside itself.
 */
export function chooseLang(published: readonly string[], wanted: readonly string[], saved: string | null): string {
	if (saved && published.includes(saved)) return saved;
	for (const tag of wanted) {
		const [language, ...rest] = tag.toLowerCase().split('-');
		let found = language;
		if (language === 'zh') {
			const traditional = rest.includes('hant') || (!rest.includes('hans') && ['tw', 'hk', 'mo'].some((place) => rest.includes(place)));
			found = traditional ? 'zh-hant' : 'zh-hans';
		}
		if (published.includes(found)) return found;
	}
	return 'en';
}

/** Remembers a language the visitor picked. */
export const saveLang = (lang: Lang): void => void keep(savedKey, lang);

/**
 * The language someone picked to get here, or null. Only a language link leads from one language to
 * another, apart from `/language.js`, which opens the one `chooseLang` gives: that one is not a choice.
 */
export function pickedLang(from: string, here: URL, wanted: readonly string[], saved: string | null): Lang | null {
	if (!URL.canParse(from)) return null;
	const before = new URL(from);
	const lang = langOf(here.pathname);
	if (before.origin !== here.origin || langOf(before.pathname) === lang) return null;
	return chooseLang(published, wanted, saved) === lang ? null : lang;
}

/** Remembers a language picked before our code had loaded, when the link could not do it. Call it once a page opens. */
export function catchUpLang(): void {
	// Going back or reloading is not picking a language.
	const [visit] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
	if (visit?.type !== 'navigate') return;
	const lang = pickedLang(document.referrer, new URL(location.href), navigator.languages, recall(savedKey));
	if (lang) saveLang(lang);
}
