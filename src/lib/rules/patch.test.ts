import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect, it } from 'vitest';
import { dependencies } from '../../../package.json';

// Cloudflare Workers and our content policy both refuse code built from text.
it('ffish has been patched, so it builds no code from text', () => {
	const script = readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.js'), 'utf8');
	expect(script).toContain('mca: no eval');
	expect(script).not.toMatch(/new Function\b|new_\(Function|\beval\(/);
});

it('ffish stays on the version the patch was checked against', () => {
	expect(dependencies['ffish-es6']).toBe('0.7.10');
});
