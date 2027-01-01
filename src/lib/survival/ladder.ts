import type { Strength } from '#lib/engine/engine.ts';
import type { VariantId } from '#lib/rules/types.ts';

export interface Step extends Strength {
	/** How often it plays any legal move at all. */
	randomness: number;
}

/** The last step: the computer at full strength. Only here does a faster device make a stronger challenger. */
const full: Step = { randomness: 0, skill: 20, milliseconds: 1000 };

/**
 * How strong each challenger is, weakest first. Each win moves you up one step. Change the numbers here to
 * make a variant easier or harder: more `randomness` is easier, more `skill` or `depth` is harder.
 *
 * The comment is what a step scored against the one below in 480 games, with a draw as half. That makes
 * the steps even within a variant, but not from one variant to another. See scripts/survival/README.md.
 */
export const ladder: Record<VariantId, Step[]> = {
	chess: [
		{ randomness: 0.8, skill: -20, depth: 1 },
		{ randomness: 0.36, skill: -20, depth: 1 }, // 68%
		{ randomness: 0.1, skill: -20, depth: 1 }, // 67%
		{ randomness: 0.62, skill: 0, depth: 2 }, // 65%
		{ randomness: 0.56, skill: 0, depth: 2 }, // 65%
		{ randomness: 0.47, skill: 0, depth: 2 }, // 70%
		{ randomness: 0.37, skill: 0, depth: 2 }, // 71%
		{ randomness: 0.29, skill: 0, depth: 2 }, // 65%
		{ randomness: 0.21, skill: 0, depth: 2 }, // 70%
		{ randomness: 0.14, skill: 0, depth: 2 }, // 68%
		{ randomness: 0.08, skill: 0, depth: 2 }, // 67%
		{ randomness: 0.03, skill: 0, depth: 2 }, // 70%
		full
	],
	antichess: [
		{ randomness: 0.8, skill: -20, depth: 1 },
		{ randomness: 0.7, skill: 0, depth: 2 }, // 67%
		{ randomness: 0.4, skill: 0, depth: 2 }, // 69%
		{ randomness: 0.1, skill: 0, depth: 2 }, // 65%
		{ randomness: 0.4, skill: 20, depth: 4 }, // 65%
		{ randomness: 0.2, skill: 20, depth: 4 }, // 70%
		{ randomness: 0.08, skill: 20, depth: 4 }, // 65%
		{ randomness: 0.15, skill: 20, depth: 6 }, // 70%
		{ randomness: 0.15, skill: 20, depth: 8 }, // 66%
		{ randomness: 0.08, skill: 20, depth: 8 }, // 66%
		{ randomness: 0.07, skill: 20, depth: 10 }, // 68%
		{ randomness: 0.04, skill: 20, depth: 12 }, // 71%
		full
	],
	atomic: [
		{ randomness: 0.8, skill: -20, depth: 1 },
		{ randomness: 0.43, skill: -20, depth: 1 }, // 68%
		{ randomness: 0.13, skill: -20, depth: 1 }, // 69%
		{ randomness: 0.79, skill: 0, depth: 2 }, // 66%
		{ randomness: 0.69, skill: 0, depth: 2 }, // 69%
		{ randomness: 0.56, skill: 0, depth: 2 }, // 67%
		{ randomness: 0.39, skill: 0, depth: 2 }, // 69%
		{ randomness: 0.23, skill: 0, depth: 2 }, // 68%
		{ randomness: 0.08, skill: 0, depth: 2 }, // 69%
		{ randomness: 0.15, skill: 20, depth: 8 }, // 65%
		{ randomness: 0.13, skill: 20, depth: 10 }, // 66%
		{ randomness: 0.09, skill: 20, depth: 12 }, // 70%
		full
	],
	chaturanga: [
		{ randomness: 0.8, skill: -20, depth: 1 },
		{ randomness: 0.24, skill: -20, depth: 1 }, // 67%
		{ randomness: 0.7, skill: 0, depth: 2 }, // 70%
		{ randomness: 0.52, skill: 0, depth: 2 }, // 65%
		{ randomness: 0.37, skill: 0, depth: 2 }, // 68%
		{ randomness: 0.27, skill: 0, depth: 2 }, // 68%
		{ randomness: 0.18, skill: 0, depth: 2 }, // 68%
		{ randomness: 0.1, skill: 0, depth: 2 }, // 67%
		{ randomness: 0.04, skill: 0, depth: 2 }, // 67%
		{ randomness: 0.18, skill: 20, depth: 4 }, // 68%
		{ randomness: 0.11, skill: 20, depth: 4 }, // 70%
		{ randomness: 0.06, skill: 20, depth: 4 }, // 68%
		full
	],
	xiangqi: [
		{ randomness: 0.8, skill: -20, depth: 1 },
		{ randomness: 0.51, skill: -20, depth: 1 }, // 68%
		{ randomness: 0.28, skill: -20, depth: 1 }, // 68%
		{ randomness: 0.12, skill: -20, depth: 1 }, // 66%
		{ randomness: 0.63, skill: 0, depth: 2 }, // 67%
		{ randomness: 0.54, skill: 0, depth: 2 }, // 69%
		{ randomness: 0.44, skill: 0, depth: 2 }, // 69%
		{ randomness: 0.35, skill: 0, depth: 2 }, // 70%
		{ randomness: 0.28, skill: 0, depth: 2 }, // 67%
		{ randomness: 0.19, skill: 0, depth: 2 }, // 68%
		{ randomness: 0.12, skill: 0, depth: 2 }, // 71%
		{ randomness: 0.06, skill: 0, depth: 2 }, // 71%
		full
	],
	janggi: [
		{ randomness: 0.8, skill: -20, depth: 1 },
		{ randomness: 0.64, skill: -20, depth: 1 }, // 65%
		{ randomness: 0.48, skill: -20, depth: 1 }, // 66%
		{ randomness: 0.28, skill: -20, depth: 1 }, // 69%
		{ randomness: 0.09, skill: -20, depth: 1 }, // 68%
		{ randomness: 0.6, skill: 0, depth: 2 }, // 65%
		{ randomness: 0.51, skill: 0, depth: 2 }, // 65%
		{ randomness: 0.41, skill: 0, depth: 2 }, // 71%
		{ randomness: 0.3, skill: 0, depth: 2 }, // 71%
		{ randomness: 0.21, skill: 0, depth: 2 }, // 70%
		{ randomness: 0.13, skill: 0, depth: 2 }, // 71%
		{ randomness: 0.07, skill: 0, depth: 2 }, // 67%
		full
	],
	shogi: [
		{ randomness: 0.8, skill: -20, depth: 1 },
		{ randomness: 0.69, skill: -20, depth: 1 }, // 71%
		{ randomness: 0.6, skill: -20, depth: 1 }, // 67%
		{ randomness: 0.5, skill: -20, depth: 1 }, // 70%
		{ randomness: 0.39, skill: -20, depth: 1 }, // 69%
		{ randomness: 0.29, skill: -20, depth: 1 }, // 69%
		{ randomness: 0.2, skill: -20, depth: 1 }, // 68%
		{ randomness: 0.09, skill: -20, depth: 1 }, // 70%
		{ randomness: 0.5, skill: 0, depth: 2 }, // 70%
		{ randomness: 0.43, skill: 0, depth: 2 }, // 70%
		{ randomness: 0.37, skill: 0, depth: 2 }, // 64%
		{ randomness: 0.32, skill: 0, depth: 2 }, // 65%
		full
	]
};
