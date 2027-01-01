import type { VariantId } from '#lib/rules/index.ts';

/**
 * A position and the moves after it, in the shape of an entry in puzzles/puzzles.json, which is what
 * videos/prepare.ts reads. That only makes a video if the first move forces a win and the last one ends
 * the game. Put it in puzzles/approved.json to try it.
 */
export function forVideo(variant: VariantId, position: string, solution: readonly string[]): string {
	return JSON.stringify({ id: `${variant}-${shortHash([variant, position, ...solution].join(' '))}`, variant, position, solution }, null, '\t');
}

/** Eight letters and numbers that are always the same for the same text, so an id never changes. */
function shortHash(text: string): string {
	let hash = 0x811c9dc5;
	for (const each of text) hash = Math.imul(hash ^ each.codePointAt(0)!, 0x01000193) >>> 0;
	return hash.toString(16).padStart(8, '0');
}
