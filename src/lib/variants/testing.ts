/** Helpers for the tests of rules pages. Not used by the site. */
import { movesIn } from '#lib/rules/testing.ts';
import { rulesPages, type PlayableVariant } from './index.ts';

export const examplesOf = (variant: PlayableVariant) => rulesPages[variant].groups.flatMap((group) => [...group.examples]);

export function exampleOf(variant: PlayableVariant, id: string) {
	const found = examplesOf(variant).find((each) => each.id === id);
	if (!found) throw new Error(`No ${variant} example called ${id}`);
	return found;
}

/** Every square the piece on `from` can move to. */
export function targets(variant: PlayableVariant, fen: string, from: string): string[] {
	const found = movesIn(variant, fen).filter((move) => move.startsWith(from));
	return found.map((move) => move.slice(2, 4)).sort();
}
