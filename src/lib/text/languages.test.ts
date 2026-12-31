import { describe, expect, it } from 'vitest';
import { en } from './en.ts';
import fakeText, { fakeWords } from './fake.ts';
import { inLang, languages, langOf, loadText, published, withFallback, withoutLang } from './languages.ts';

/** The path of every word English has and `text` does not. */
function missing(text: unknown, english: object = en, path = ''): string[] {
	return Object.entries(english).flatMap(([key, value]) => {
		const own = (text as Record<string, unknown> | undefined)?.[key];
		if (typeof value === 'object' && !Array.isArray(value)) return missing(own, value, `${path}${key}.`);
		return own ? [] : [path + key];
	});
}

describe.each(published)('%s', (lang) => {
	it('has every word', async () => {
		expect(missing((await languages[lang].load!()).default)).toEqual([]);
		expect(missing(await loadText(lang))).toEqual([]);
	});

	it('has its own addresses', () => {
		for (const path of ['/', '/puzzle', '/play/atomic/friend']) {
			expect(langOf(inLang(lang, path))).toBe(lang);
			expect(withoutLang(inLang(lang, path))).toBe(path);
		}
	});
});

it('uses English for a word that is missing, and notices', () => {
	const partial = { siteName: 'X', home: { hint: 'Y' } } as unknown as Partial<typeof en>;
	const filled = withFallback(partial, en);
	expect(filled.siteName).toBe('X');
	expect(filled.home.hint).toBe('Y');
	expect(filled.home.about).toBe(en.home.about);
	expect(filled.moves.pass('white')).toBe('White passes.');
	expect(missing(partial)).toContain('home.about');
});

it('treats an address in an unknown language as English', () => {
	expect(langOf('/xx/puzzle')).toBe('en');
	expect(langOf('/en/puzzle')).toBe('en');
	expect(withoutLang('/xx/puzzle')).toBe('/xx/puzzle');
});

it('makes fake words that are longer, and keeps squares', () => {
	expect(fakeWords('Undo')).toBe('[Ûñdö öö]');
	expect(fakeText.moves.move('white', fakeText.pieces.chess.p, 'e2', 'e4')).toMatch(/^\[Whîté \[páwñ öö\], e2 tö e4\. [ö ]+\]$/);
});
