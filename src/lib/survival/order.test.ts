import { describe, expect, it } from 'vitest';
import { variantIds, type VariantId } from '#lib/rules/types.ts';
import { variantAt } from './order.ts';

const order = (seed: string, accepted: readonly VariantId[], rounds: number) => Array.from({ length: rounds }, (_, round) => variantAt(seed, accepted, round));

describe('the order of variants', () => {
	it.each([2, 3, 4, 5, 6, 7])('with %i variants, never repeats one at once, and uses each equally', (count) => {
		const accepted = variantIds.slice(0, count);
		for (let seed = 0; seed < 200; seed++) {
			const rounds = order(`run ${seed}`, accepted, count * 10);
			rounds.forEach((variant, round) => expect(variant).not.toBe(rounds[round - 1]));
			for (const variant of accepted) expect(rounds.filter((each) => each === variant)).toHaveLength(10);
		}
	});

	it('starts with each variant about equally often', () => {
		const first = Array.from({ length: 1400 }, (_, seed) => variantAt(`run ${seed}`, variantIds, 0));
		for (const variant of variantIds) {
			const times = first.filter((each) => each === variant).length;
			expect(times).toBeGreaterThan(140);
			expect(times).toBeLessThan(260);
		}
	});

	it('depends only on the seed', () => {
		expect(order('a', variantIds, 20)).toEqual(order('a', variantIds, 20));
		expect(order('a', variantIds, 20)).not.toEqual(order('b', variantIds, 20));
	});

	it('keeps today’s order the same in every version of the site', () => {
		// If this fails, people on an old copy of the page get another order that day. Change it only on purpose.
		expect(order('2027-01-02', variantIds, 7).join(' ')).toMatchInlineSnapshot(`"atomic shogi xiangqi chess antichess janggi chaturanga"`);
	});
});
