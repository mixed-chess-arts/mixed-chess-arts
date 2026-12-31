/** Helpers for the tests of rules pages. Not used by the site. */
import { withGame } from '#lib/rules/testing.ts';
import { rulesPages, type PlayableVariant } from './index.ts';

export const examplesOf = (variant: PlayableVariant) => rulesPages[variant].groups.flatMap((group) => [...group.examples]);

export function exampleOf(variant: PlayableVariant, id: string) {
	const found = examplesOf(variant).find((each) => each.id === id);
	if (!found) throw new Error(`No ${variant} example called ${id}`);
	return found;
}

/** Every square the piece on `from` can move to. */
export const targets = (variant: PlayableVariant, fen: string, from: string): string[] =>
	withGame(variant, fen, (game) => {
		const found = game.legalMoves().flatMap((move) => (move.kind === 'move' && move.from === from ? [move.to] : []));
		return [...new Set(found)].sort(); // a move with a choice of promotion is listed twice
	});
