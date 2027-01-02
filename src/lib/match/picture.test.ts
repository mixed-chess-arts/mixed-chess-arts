import { expect, it } from 'vitest';
import { sizeFor } from './picture.ts';

/** As if every letter were half as wide as it is tall. */
const width = (text: string, size: number) => (text.length * size) / 2;

it('makes a long name smaller until it fits on two lines', () => {
	expect(sizeFor('Tom', 2, 76, 28, width, 500)).toBe(76);
	const size = sizeFor('Maximiliana Oliveira', 2, 76, 28, width, 300);
	expect(size).toBeLessThan(76);
	expect(width('Maximiliana', size)).toBeLessThanOrEqual(300);
	expect(sizeFor('x'.repeat(20), 2, 76, 28, width, 100)).toBe(28);
});
