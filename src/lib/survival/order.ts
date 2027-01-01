import type { VariantId } from '#lib/rules/types.ts';

/** Numbers from 0 up to 1, always the same ones for the same seed. */
function dice(seed: string): () => number {
	let state = 2166136261;
	for (const letter of seed) state = Math.imul(state ^ letter.codePointAt(0)!, 16777619);
	// mulberry32, a well-known small generator
	return () => {
		state = (state + 0x6d2b79f5) | 0;
		let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
		mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
		return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * The variant of a round, counted from 0. Every variant comes up once before any comes up again, in an
 * order that depends only on the seed, and never the same one twice in a row. `accepted` needs at least two.
 *
 * Today's run relies on this giving everyone the same answer, so a change here changes today's order.
 */
export function variantAt(seed: string, accepted: readonly VariantId[], round: number): VariantId {
	const random = dice(seed);
	let last: VariantId | undefined;
	for (let start = 0; ; start += accepted.length) {
		const bag = [...accepted];
		for (let n = bag.length - 1; n > 0; n--) {
			const other = Math.floor(random() * (n + 1));
			[bag[n], bag[other]] = [bag[other], bag[n]];
		}
		if (bag[0] === last) {
			const other = 1 + Math.floor(random() * (bag.length - 1));
			[bag[0], bag[other]] = [bag[other], bag[0]];
		}
		if (round < start + bag.length) return bag[round - start];
		last = bag.at(-1);
	}
}
