/** Helpers for the tests of rules pages. Not used by the site. */
import { rulesPages, type PlayableVariant } from './index.ts';

export const examplesOf = (variant: PlayableVariant) => rulesPages[variant].groups.flatMap((group) => [...group.examples]);

export function exampleOf(variant: PlayableVariant, id: string) {
	const found = examplesOf(variant).find((each) => each.id === id);
	if (!found) throw new Error(`No ${variant} example called ${id}`);
	return found;
}
