import { describe, expect, it } from 'vitest';
import { levelsFor } from '#lib/engine/levels.ts';
import { variantIds } from '#lib/rules/types.ts';
import { loadFeature } from '#lib/text/features.ts';
import { published } from '#lib/text/languages.ts';
import { ladder } from './ladder.ts';

describe.each(variantIds)('the ladder of %s', (variant) => {
	const steps = ladder[variant];

	it('starts on level 1, which levels.test.ts shows a beginner can beat', () => {
		const { text: _, ...level1 } = levelsFor(variant)[0];
		expect(steps[0]).toEqual(level1);
	});

	it('makes every step stronger than the one before in at least one way, and weaker in none but random moves', () => {
		for (const [n, step] of steps.entries()) {
			expect(step.randomness).toBeGreaterThanOrEqual(0);
			expect(step.randomness).toBeLessThanOrEqual(1);
			if (n === 0 || n === steps.length - 1) continue;
			const below = steps[n - 1];
			expect(step.skill).toBeGreaterThanOrEqual(below.skill);
			expect(step.depth).toBeGreaterThanOrEqual(below.depth!);
			if (step.skill === below.skill && step.depth === below.depth) expect(step.randomness).toBeLessThan(below.randomness);
		}
	});

	it('depends on the device only in its last step, which is full strength', () => {
		for (const step of steps.slice(0, -1)) expect(step).not.toHaveProperty('milliseconds');
		expect(steps.at(-1)).toMatchObject({ randomness: 0, skill: 20, milliseconds: 1000 });
	});
});

it('has as many challengers as steps, in every language', async () => {
	for (const lang of published) {
		const { challengers } = await loadFeature('survival', lang);
		expect(new Set(challengers).size, lang).toBe(13);
		for (const variant of variantIds) expect(ladder[variant], variant).toHaveLength(challengers.length);
	}
});
