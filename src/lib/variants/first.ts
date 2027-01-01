import type { OpeningVariant } from '#lib/puzzles/openings.ts';
import type { Lang } from '#lib/text/languages.ts';
import type { PlayableVariant } from './playable.ts';

interface FirstGame {
	/** What the home page opens on: the game a visitor most likely knows. openings.ts has its position. */
	first: OpeningVariant;
	/** What to try after winning it. */
	next: PlayableVariant;
}

/** Change what each language starts with here. */
export const firstGames: Record<Lang, FirstGame> = {
	en: { first: 'atomic', next: 'antichess' },
	'zh-hans': { first: 'xiangqi', next: 'janggi' },
	'zh-hant': { first: 'xiangqi', next: 'janggi' },
	ja: { first: 'shogi', next: 'xiangqi' },
	ko: { first: 'janggi', next: 'xiangqi' },
	vi: { first: 'xiangqi', next: 'janggi' },
	'en-xa': { first: 'shogi', next: 'antichess' }
};

/** English from India. Chaturanga is from there. */
const fromIndia: FirstGame = { first: 'atomic', next: 'chaturanga' };

/** `wanted` is what the browser asks for, most wanted first. Leave it out while the page is being built. */
export const firstGame = (lang: Lang, wanted: readonly string[] = []): FirstGame =>
	lang === 'en' && wanted[0]?.toLowerCase() === 'en-in' ? fromIndia : firstGames[lang];
