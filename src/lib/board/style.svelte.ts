import { page } from '$app/state';
import { lang } from '#lib/text/index.ts';
import { firstGames } from '#lib/variants/first.ts';
import type { Characters } from './characters.ts';
import type { BoardVariant } from './shapes.ts';

/** `symbols` are the site's own pictures. `traditional` pieces have the characters on them, such as 王. */
export type PieceStyle = 'symbols' | 'traditional';

/** The variants whose pieces traditionally have characters on them. */
export const hasStyles = (variant: BoardVariant): boolean => variant === 'xiangqi' || variant === 'janggi' || variant === 'shogi';

/** What the visitor picked, on this visit or an earlier one. Shared by every board on the page. */
const picked: Partial<Record<BoardVariant, PieceStyle>> = $state({});
let fetched: Characters | undefined = $state.raw();

const key = (variant: BoardVariant) => `pieces-${variant}`;

/** Visitors see traditional pieces in the game from their own tradition, and symbols elsewhere, until they say otherwise. */
export const pieceStyle = (variant: BoardVariant): PieceStyle =>
	picked[variant] ?? (hasStyles(variant) && firstGames[lang()].first === variant ? 'traditional' : 'symbols');

/** The characters to draw on a variant's pieces, or nothing for symbols. */
export const charactersFor = (variant: BoardVariant): Record<string, string> | undefined =>
	pieceStyle(variant) === 'traditional' ? (fetched ?? page.data.characters)?.[variant] : undefined;

/** They are 10 KB, so they load only for someone who sees them. */
async function use(variant: BoardVariant, style: PieceStyle) {
	if (style === 'traditional' && !page.data.characters) fetched ??= (await import('./characters.ts')).characters;
	picked[variant] = style;
}

export function pickStyle(variant: BoardVariant, style: PieceStyle): void {
	use(variant, style).catch(console.error);
	try {
		localStorage.setItem(key(variant), style);
	} catch {
		// Some browsers refuse to keep anything. The choice still holds until they leave.
	}
}

/** Call once the page is running, because the built page can't know what someone picked before. */
export function recallStyles(): void {
	for (const variant of ['xiangqi', 'janggi', 'shogi'] as const) {
		try {
			const style = localStorage.getItem(key(variant));
			if (style === 'symbols' || style === 'traditional') use(variant, style).catch(console.error);
		} catch {
			return;
		}
	}
}
