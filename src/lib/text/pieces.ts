import type { VariantId } from '#lib/rules/index.ts';
import type { Text } from './en.ts';

/** The name of a piece, from ffish's letter for it. White's letters are capitals, and may have their own names. */
export const pieceName = (text: Text, variant: VariantId, letter: string): string => {
	const names = text.pieces[variant] as Record<string, string>;
	return names[letter] ?? names[letter.toLowerCase()];
};
