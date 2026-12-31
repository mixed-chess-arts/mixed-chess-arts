import { describe, expect, it } from 'vitest';
import { withGame } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { playable, rulesPages } from './index.ts';
import { examplesOf } from './testing.ts';

describe.each(playable)('the %s rules page', (variant) => {
	it('has a picture for every rule, in the same order as the words', () => {
		expect(examplesOf(variant).map((each) => each.id)).toEqual(Object.keys(en.rules[variant].steps));
	});

	it('shows only positions ffish accepts', () => {
		for (const { fen } of [...examplesOf(variant), rulesPages[variant].cover]) withGame(variant, fen, (game) => expect(game.fen()).toBeTruthy());
	});
});
