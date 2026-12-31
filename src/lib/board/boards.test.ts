import { describe, expect, it } from 'vitest';
import { withGame } from '#lib/rules/testing.ts';
import { boards, corner } from './boards.ts';
import { boardVariants } from './shapes.ts';

describe.each(boardVariants)('the %s board', (variant) => {
	it('starts as ffish says, and has the right size', () => {
		const { start, width, height } = boards[variant];
		withGame(variant, undefined, (game) => expect(game.fen().split(' ')[0]).toBe(start));
		const rows = start.replace('[]', '').split('/');
		expect(rows).toHaveLength(height);
		for (const row of rows) {
			const cells = [...row].reduce((sum, each) => sum + (Number(each) || 1), 0);
			expect(cells).toBe(width);
		}
	});
});

it('finds squares, including on rank 10', () => {
	expect(corner('a8', { width: 8, height: 8 })).toEqual({ x: 0, y: 0 });
	expect(corner('h10', { width: 9, height: 10 })).toEqual({ x: 7, y: 0 });
	expect(corner('i1', { width: 9, height: 10 })).toEqual({ x: 8, y: 9 });
});
