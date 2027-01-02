import { expect, it } from 'vitest';
import { needs } from './switches.ts';

it('gives a 404 while a feature is off, and nothing while it is on', () => {
	expect(() => needs('night', false)).toThrow(expect.objectContaining({ status: 404 }));
	expect(() => needs('night', true)).not.toThrow();
});
