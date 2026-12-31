import { en, type Text } from './en.ts';

export type Lang = 'en' | 'zh-hans' | 'zh-hant' | 'ja' | 'ko' | 'vi' | 'en-xa';

interface Language {
	/** For `lang` and `hreflang`, and for writing numbers. */
	tag: string;
	/** In the language itself. */
	name: string;
	/** Fetches its words. Adding this publishes the language: its pages, its links and its place in the sitemap. */
	load?: () => Promise<{ default: Text }>;
	/** The fluent player who checked it. Until then, the footer says the translation is new. */
	reviewedBy?: string;
}

/** Every language, in the order the footer lists them. The key is the first part of its addresses. */
export const languages: Record<Lang, Language> = {
	en: { tag: 'en', name: 'English', load: async () => ({ default: en }) },
	'zh-hans': { tag: 'zh-Hans', name: '简体中文', load: () => import('./zh-hans.ts') },
	'zh-hant': { tag: 'zh-Hant', name: '繁體中文', load: () => import('./zh-hant.ts') },
	ja: { tag: 'ja', name: '日本語', load: () => import('./ja.ts') },
	ko: { tag: 'ko', name: '한국어', load: () => import('./ko.ts') },
	vi: { tag: 'vi', name: 'Tiếng Việt', load: () => import('./vi.ts') },
	// Made-up words for the browser tests. The live site never has it. See fake.ts.
	'en-xa': { tag: 'en-XA', name: '[Fáké]', load: __TEST_LANGUAGE__ ? () => import('./fake.ts') : undefined }
};

export const published = (Object.keys(languages) as Lang[]).filter((lang) => languages[lang].load);

/** The language of an address. English has no prefix. */
export function langOf(pathname: string): Lang {
	const first = pathname.split('/')[1] as Lang;
	return first !== 'en' && published.includes(first) ? first : 'en';
}

/** The same address without its language: `/ja/puzzle` gives `/puzzle`. */
export function withoutLang(pathname: string): string {
	const lang = langOf(pathname);
	return lang === 'en' ? pathname : pathname.slice(lang.length + 1) || '/';
}

/** An English address in another language: `/puzzle` gives `/ja/puzzle`. */
export const inLang = (lang: Lang, path: string): string => (lang === 'en' ? path : `/${lang}${path === '/' ? '' : path}`);

/** Uses English wherever `text` has nothing. The type check and languages.test.ts both fail if that happens. */
export function withFallback<T extends object>(text: Partial<T> | undefined, english: T): T {
	const filled = Object.entries(english).map(([key, value]) => {
		const own = text?.[key as keyof T];
		const isGroup = typeof value === 'object' && !Array.isArray(value);
		return [key, isGroup ? withFallback(own as object | undefined, value) : own || value];
	});
	return { ...text, ...(Object.fromEntries(filled) as T) };
}

export async function loadText(lang: Lang): Promise<Text> {
	const { default: text } = await languages[lang].load!();
	return lang === 'en' ? text : withFallback(text, en);
}
