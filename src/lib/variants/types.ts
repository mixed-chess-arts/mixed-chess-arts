import type { Marks } from '#lib/board/marks.ts';
import type { en } from '#lib/text/en.ts';
import type { PlayableVariant } from './playable.ts';

export interface Example<V extends PlayableVariant> {
	/** Which words go with it, in en.ts. */
	id: keyof (typeof en.rules)[V]['steps'];
	fen: string;
	marks: Marks;
}

/** What a variant's rules page shows, apart from its words. */
export interface RulesPage<V extends PlayableVariant> {
	/** The rules video on the Mixed Chess Arts YouTube channel, if there is one. */
	videoId?: string;
	/** The picture on the Variants page. */
	cover: { fen: string; marks: Marks };
	/** The rules in order. Only variants with many rules need titled groups. */
	groups: { title?: keyof typeof en.rulesPage.groups; examples: Example<V>[] }[];
}
