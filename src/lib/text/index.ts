import { page } from '$app/state';
import { en, type Text } from './en.ts';
import { inLang, languages, type Lang } from './languages.ts';

// The root layout loads the words for the page's language, and `page.data` hands them to every
// component. In a component, write `const t = $derived(words())`.

/** Every word on the page, in its language. */
export const words = (): Text => page.data.text ?? en;

export const lang = (): Lang => page.data.lang ?? 'en';

/** A link to a page of this site, in the same language: `to('/puzzle')`. */
export const to = (path: string): string => inLang(lang(), path);

/** Writes a number the way the page's language does. */
export const number = (value: number): string => new Intl.NumberFormat(languages[lang()].tag).format(value);
