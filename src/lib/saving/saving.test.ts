import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A fresh copy each time, because the module remembers what it could not save. */
let saving: typeof import('./index.ts');
let kept: Map<string, string>;
let full: boolean;

beforeEach(async () => {
	vi.resetModules();
	saving = await import('./index.ts');
	kept = new Map();
	full = false;
	vi.stubGlobal('localStorage', {
		getItem: (key: string) => kept.get(key) ?? null,
		setItem: (key: string, value: string) => {
			if (full) throw new DOMException('No room', 'QuotaExceededError');
			kept.set(key, value);
		},
		removeItem: (key: string) => void kept.delete(key)
	});
});
afterEach(() => vi.unstubAllGlobals());

describe('saving in the browser', () => {
	it('keeps, recalls and forgets', () => {
		expect(saving.recall('level')).toBe(null);
		expect(saving.keep('level', '3')).toBe(true);
		expect(kept.get('level')).toBe('3');
		expect(saving.recall('level')).toBe('3');
		expect(saving.forget('level')).toBe(true);
		expect(saving.recall('level')).toBe(null);
	});

	it('when storage is full, gives back the newest value and not the old one', () => {
		saving.keep('level', '3');
		full = true;
		expect(saving.keep('level', '4')).toBe(false);
		expect(saving.recall('level')).toBe('4');
		full = false;
		expect(saving.keep('level', '5')).toBe(true);
		expect(saving.recall('level')).toBe('5');
		expect(kept.get('level')).toBe('5');
	});

	it('when storage is blocked, still works until the visitor leaves', () => {
		// Some browsers throw as soon as anything touches localStorage.
		vi.stubGlobal('localStorage', undefined);
		expect(saving.recall('level')).toBe(null);
		expect(saving.keep('level', '3')).toBe(false);
		expect(saving.recall('level')).toBe('3');
		expect(saving.forget('level')).toBe(false);
		expect(saving.recall('level')).toBe(null);
	});
});
