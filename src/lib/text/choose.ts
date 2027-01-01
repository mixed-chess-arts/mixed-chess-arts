import type { Lang } from './languages.ts';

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

/** Remembers a language the visitor picked. Some browsers refuse to keep anything, and then it lasts only for this visit. */
export function saveLang(lang: Lang): void {
	try {
		localStorage.setItem(savedKey, lang);
	} catch {
		// Nothing to do: the page they asked for still opens.
	}
}
