import type { VariantId } from '#lib/rules/index.ts';
import type { Text } from './en.ts';

/** The name of a piece, from ffish's letter for it. */
export const pieceName = (text: Text, variant: VariantId, letter: string): string =>
	(text.pieces[variant] as Record<string, string>)[letter.toLowerCase()];
