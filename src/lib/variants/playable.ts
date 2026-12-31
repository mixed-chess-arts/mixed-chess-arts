import { published } from '#lib/text/languages.ts';

/** The variants with pages, in the order the site lists them. Adding one here makes its pages. */
export const playable = ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'] as const;

export type PlayableVariant = (typeof playable)[number];

export const isPlayable = (name: string): name is PlayableVariant => (playable as readonly string[]).includes(name);

/** Tells SvelteKit which `[variant=variant]` pages to build ahead of time. */
export const variantEntries = () =>
	published.flatMap((lang) => playable.map((variant) => (lang === 'en' ? { variant } : { lang, variant })));
