/**
 * A chess clock as plain data, so it can be saved as JSON. Nothing here reads the time: `now` is always
 * passed in, in milliseconds. Tests are quick that way, and the game server can use the same code.
 * Every function returns a new clock and leaves the old one as it was.
 */
import { otherSide, type Side } from '#lib/rules/types.ts';

export interface Clock {
	/** Milliseconds added after each move. */
	readonly bonus: number;
	/** Milliseconds each side had when the clock last changed. `timeLeft` gives what it has now. */
	readonly left: Readonly<Record<Side, number>>;
	/** Which sides have moved. Time starts once both have, so each first move is free. */
	readonly moved: Readonly<Record<Side, boolean>>;
	/** Whose time is going down. Null until both sides have moved. */
	readonly running: Side | null;
	/** When `running` last started. Null while paused, or before the start. */
	readonly since: number | null;
}

/** `newClock(5, 3)` is five minutes for each side, plus three seconds a move. The sides may have different times. */
export const newClock = (minutes: number | Record<Side, number>, bonusSeconds: number): Clock => ({
	bonus: bonusSeconds * 1000,
	left: typeof minutes === 'number' ? { white: minutes * 60_000, black: minutes * 60_000 } : { white: minutes.white * 60_000, black: minutes.black * 60_000 },
	moved: { white: false, black: false },
	running: null,
	since: null
});

/** Milliseconds a side has left. Never below 0. */
export function timeLeft(clock: Clock, side: Side, now: number): number {
	const used = clock.running === side && clock.since !== null ? Math.max(0, now - clock.since) : 0;
	return Math.max(0, clock.left[side] - used);
}

/** The side that has run out of time, or null. */
export const outOfTime = (clock: Clock, now: number): Side | null =>
	clock.running && timeLeft(clock, clock.running, now) === 0 ? clock.running : null;

/** When the running side will run out if it does not move, for setting one alarm. Null if no time is going down. */
export const runsOutAt = (clock: Clock): number | null =>
	clock.running && clock.since !== null ? clock.since + clock.left[clock.running] : null;

/**
 * `side` has moved: it gets its bonus, and the other side's time starts. A move made too late changes
 * nothing, so ask `outOfTime` first.
 */
export function afterMove(clock: Clock, side: Side, now: number): Clock {
	if (clock.running === otherSide(side)) throw new Error(`It is not ${side}'s turn`);
	if (outOfTime(clock, now)) return clock;
	const moved = { ...clock.moved, [side]: true };
	if (!moved.white || !moved.black) return { ...clock, moved };
	const left = clock.running ? { ...clock.left, [side]: timeLeft(clock, side, now) + clock.bonus } : clock.left;
	return { ...clock, moved, left, running: otherSide(side), since: now };
}

/** Stops the time, such as when the page closes. Harmless if it has already stopped. */
export function pause(clock: Clock, now: number): Clock {
	if (!clock.running || clock.since === null) return clock;
	return { ...clock, left: { ...clock.left, [clock.running]: timeLeft(clock, clock.running, now) }, since: null };
}

/** Starts the time again for whoever's turn it is. Harmless if it is already going. */
export const resume = (clock: Clock, now: number): Clock => (clock.running && clock.since === null ? { ...clock, since: now } : clock);

/** `4:59`, or `9.3` in the last ten seconds. It shows zero only when no time is left. */
export function clockText(milliseconds: number): string {
	const tenths = Math.ceil(milliseconds / 100);
	if (tenths < 100) return `${Math.floor(tenths / 10)}.${tenths % 10}`;
	const seconds = Math.ceil(milliseconds / 1000);
	return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
}
