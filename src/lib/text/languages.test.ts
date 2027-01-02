import { describe, expect, it } from 'vitest';
import { en } from './en.ts';
import { loadFeature } from './features.ts';
import fakeText, { fakeWords } from './fake.ts';
import { pieceName } from './pieces.ts';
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

	it.each(['challenge', 'survival', 'analysis', 'seven'] as const)('has every word of %s', async (feature) => {
		const english = await loadFeature(feature, 'en');
		const text = await loadFeature(feature, lang);
		expect(missing(text, english)).toEqual([]);
		if (lang !== 'en') expect(text.title).not.toBe(english.title);
	});

	it('has every word of the privacy policy', async () => {
		expect(missing(await loadFeature('privacy', lang), await loadFeature('privacy', 'en'))).toEqual([]);
	});

	it('calls each feature the same in the menu as on its own page', async () => {
		const { nav } = await loadText(lang);
		const [survival, challenge, analysis] = await Promise.all((['survival', 'challenge', 'analysis'] as const).map((feature) => loadFeature(feature, lang)));
		expect([nav.survival, nav.friend, nav.analysis]).toEqual([survival.title, challenge.title, analysis.title]);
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

it('gives each side its own names in Chinese xiangqi and janggi, and one name elsewhere', async () => {
	const text = await loadText('zh-hans');
	expect(['K', 'k', 'P', 'p', 'R', 'r'].map((letter) => pieceName(text, 'xiangqi', letter))).toEqual(['帅', '将', '兵', '卒', '车', '车']);
	expect(['K', 'k', 'P', 'p'].map((letter) => pieceName(text, 'janggi', letter))).toEqual(['楚将', '汉将', '卒', '兵']);
	expect(['K', 'k', '+R', '+r'].map((letter) => pieceName(text, 'shogi', letter))).toEqual(['玉将', '玉将', '龙王', '龙王']);
	expect(pieceName(en, 'xiangqi', 'K')).toBe('king');
});
