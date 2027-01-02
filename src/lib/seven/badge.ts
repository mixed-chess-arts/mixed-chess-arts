/**
 * The badge: which of the seven someone has played. It is plain data, kept only in their browser. Nothing
 * here touches a page.
 */
import { variantIds, type VariantId } from '#lib/rules/types.ts';

export interface Badge {
	/** Finished a game of it on this site, oldest first. These sides are solid. */
	here: readonly VariantId[];
	/** Played it somewhere else, most played first. These sides are outlines, unless they are solid. */
	elsewhere: readonly VariantId[];
}

/** `outline`: played somewhere else. `solid`: finished here. */
export type Fill = 'empty' | 'outline' | 'solid';

export const emptyBadge: Badge = { here: [], elsewhere: [] };

/** Which variant each side stands for, clockwise from the top, as in design/screens/Player.dc.html. */
export const sides: readonly VariantId[] = ['chaturanga', 'xiangqi', 'shogi', 'janggi', 'atomic', 'antichess', 'chess'];

export const fillOf = ({ here, elsewhere }: Badge, variant: VariantId): Fill =>
	here.includes(variant) ? 'solid' : elsewhere.includes(variant) ? 'outline' : 'empty';

/** The same badge if that side is solid already. */
export const withFinished = (badge: Badge, variant: VariantId): Badge =>
	badge.here.includes(variant) ? badge : { ...badge, here: [...badge.here, variant] };

/** Adds outlines. A new list goes first, because it is the one someone just asked for. */
export const withElsewhere = (badge: Badge, variants: readonly VariantId[]): Badge => ({ ...badge, elsewhere: [...new Set([...variants, ...badge.elsewhere])] });

/** How many were played at all, here or elsewhere. */
export const tried = ({ here, elsewhere }: Badge): number => new Set([...here, ...elsewhere]).size;

/** Goes up when the shape changes. `readBadge` must still read every older one. */
const version = 1;

export const writeBadge = ({ here, elsewhere }: Badge): string => JSON.stringify({ version, here, elsewhere });

/** An empty badge if there is nothing saved, or it makes no sense. */
export function readBadge(text: string | null): Badge {
	try {
		const saved = JSON.parse(text ?? 'null') as { version?: unknown; here?: unknown; elsewhere?: unknown } | null;
		if (saved?.version !== version) return emptyBadge;
		return { here: known(saved.here), elsewhere: known(saved.elsewhere) };
	} catch {
		return emptyBadge;
	}
}

const known = (list: unknown): VariantId[] => (Array.isArray(list) ? [...new Set(list)].filter((id): id is VariantId => variantIds.includes(id as VariantId)) : []);
