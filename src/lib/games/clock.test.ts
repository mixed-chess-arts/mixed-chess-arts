import { describe, expect, it } from 'vitest';
import { afterMove, clockText, newClock, outOfTime, pause, resume, runsOutAt, timeLeft } from './clock.ts';

const minute = 60_000;
/** Five minutes plus three seconds, after one free move each. White's time started at 1000. */
const started = () => afterMove(afterMove(newClock(5, 3), 'white', 500), 'black', 1000);

describe('a clock', () => {
	it('starts only once each side has moved, and the first moves are free', () => {
		const fresh = newClock(5, 3);
		expect(timeLeft(fresh, 'white', 10 * minute)).toBe(5 * minute);
		const one = afterMove(fresh, 'white', 8 * minute);
		expect([one.running, runsOutAt(one), outOfTime(one, 99 * minute)]).toEqual([null, null, null]);
		const both = afterMove(one, 'black', 20 * minute);
		expect(both.running).toBe('white');
		expect(both.left).toEqual({ white: 5 * minute, black: 5 * minute });
	});

	it('takes the time used, then adds the bonus', () => {
		const clock = afterMove(started(), 'white', 11_000);
		expect(timeLeft(clock, 'white', 50_000)).toBe(5 * minute - 10_000 + 3000);
		expect(timeLeft(clock, 'black', 13_000)).toBe(5 * minute - 2000);
	});

	it('works when black moves first', () => {
		expect(afterMove(afterMove(newClock(1, 0), 'black', 0), 'white', 0).running).toBe('black');
	});

	it('says who ran out, and a late move does not save them', () => {
		const clock = started();
		const end = 1000 + 5 * minute;
		expect(runsOutAt(clock)).toBe(end);
		expect(outOfTime(clock, end - 1)).toBe(null);
		expect(outOfTime(clock, end)).toBe('white');
		const late = afterMove(clock, 'white', end);
		expect(outOfTime(late, end)).toBe('white');
		expect(timeLeft(late, 'white', end + minute)).toBe(0);
	});

	it('stops while paused, however long that is', () => {
		const paused = pause(started(), 6000);
		expect(runsOutAt(paused)).toBe(null);
		expect(timeLeft(paused, 'white', 99 * minute)).toBe(5 * minute - 5000);
		expect(pause(paused, 99 * minute)).toEqual(paused);
		const again = resume(paused, 99 * minute);
		expect(resume(again, 100 * minute)).toEqual(again);
		expect(timeLeft(again, 'white', 99 * minute + 1000)).toBe(5 * minute - 6000);
	});

	it('gives no extra time if the computer’s own clock goes backwards', () => {
		expect(timeLeft(started(), 'white', 0)).toBe(5 * minute);
	});

	it('refuses a move by the side that is waiting', () => {
		expect(() => afterMove(started(), 'black', 2000)).toThrow('not black');
	});

	it('is the same after being saved as text, and never changes the clock it was given', () => {
		const clock = started();
		const copy = structuredClone(clock);
		afterMove(clock, 'white', 5000);
		pause(clock, 5000);
		expect(clock).toEqual(copy);
		expect(JSON.parse(JSON.stringify(clock))).toEqual(clock);
	});

	it.each([[300_000, '5:00'], [299_001, '5:00'], [61_000, '1:01'], [10_000, '0:10'], [9950, '0:10'], [9900, '9.9'], [1, '0.1'], [0, '0.0']])('writes %i as %s', (time, text) =>
		expect(clockText(time)).toBe(text)
	);
});
