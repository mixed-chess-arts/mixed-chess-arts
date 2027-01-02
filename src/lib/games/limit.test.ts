import { expect, it } from 'vitest';
import { isTooLong } from './limit.ts';

/** The move a game ends on, when each letter is a move from number 499 on: + gives check, - does not. */
const endsOn = (moves: string) => 499 + [...moves].findIndex((move, n) => isTooLong(499 + n, move === '+', 500));

it('ends on move 500, and not before', () => {
	expect(endsOn('--')).toBe(500);
	expect(endsOn('+-')).toBe(500);
});
it('goes on while the side that gave check at move 500 keeps giving it', () => {
	expect(endsOn('-+--')).toBe(502);
	expect(endsOn('-+-+-+--')).toBe(506);
});
it('getting out of check does not end it, even by giving check', () => {
	expect(endsOn('-++-')).toBe(502);
	expect(endsOn('-+++--')).toBe(504);
});
it('no limit means never', () => expect(isTooLong(9999, false, undefined)).toBe(false));
