import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { rules } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { Attempt } from './attempt.svelte.ts';

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

/** White's last piece steps in front of a pawn, which has to take it. */
const giveaway = { variant: 'antichess' as const, position: '8/8/8/3p4/8/2P5/8/8 w - - 0 1', solution: ['c3c4', 'd5c4'] };

describe('an antichess puzzle', () => {
	it('is solved once the other side takes the last piece', () => {
		const attempt = new Attempt(en, rules, giveaway);
		expect(attempt.phase).toBe('solving');
		attempt.play('c3c4');
		expect(attempt.phase).toBe('waiting');
		vi.advanceTimersByTime(1000);
		expect([attempt.phase, attempt.wrong]).toEqual(['solved', 0]);
		attempt.dispose();
	});

	it('takes any last move that forces the win', () => {
		// The file's answer gives the rook to the pawn on d5. Going to e4 does the same.
		const attempt = new Attempt(en, rules, { variant: 'antichess', position: '8/8/8/3p4/8/4R3/8/8 w - - 0 1', solution: ['e3e4', 'd5e4'] });
		const other = attempt.now.moves.map((move) => move.uci).find((uci) => uci === 'e3c3');
		attempt.play(other!);
		vi.advanceTimersByTime(1000);
		expect([attempt.phase, attempt.wrong]).toEqual(['solving', 1]);
		attempt.play('e3e4');
		vi.advanceTimersByTime(1000);
		expect(attempt.phase).toBe('solved');
		attempt.dispose();
	});

	it('can show the answer', () => {
		const attempt = new Attempt(en, rules, giveaway);
		attempt.showAnswer();
		vi.advanceTimersByTime(3000);
		expect(attempt.phase).toBe('shown');
		attempt.dispose();
	});
});
