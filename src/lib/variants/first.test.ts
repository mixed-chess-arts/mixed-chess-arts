import { expect, it } from 'vitest';
import { firstGame } from './first.ts';

it('starts each language with the game its speakers know', () => {
	expect(firstGame('ja')).toEqual({ first: 'shogi', next: 'xiangqi' });
	expect(firstGame('ko')).toEqual({ first: 'janggi', next: 'xiangqi' });
	for (const lang of ['zh-hans', 'zh-hant', 'vi'] as const) expect(firstGame(lang)).toEqual({ first: 'xiangqi', next: 'janggi' });
	expect(firstGame('en', ['en-NZ', 'en-IN'])).toEqual({ first: 'atomic', next: 'antichess' });
});

it('suggests chaturanga to English readers from India', () => {
	expect(firstGame('en', ['en-IN', 'hi'])).toEqual({ first: 'atomic', next: 'chaturanga' });
	expect(firstGame('ja', ['en-IN'])).toEqual({ first: 'shogi', next: 'xiangqi' });
});
