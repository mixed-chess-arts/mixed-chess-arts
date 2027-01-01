/**
 * One run of survival as plain data. You hold the throne, and challengers come until you lose. Nothing
 * here touches a page, reads the time or asks ffish: `now` and the games are passed in. Every function
 * returns a new run and leaves the old one as it was.
 */
import { afterMove, newClock, outOfTime, pause, resume, type Clock } from '#lib/games/clock.ts';
import { readRecord, writeRecord, type GameRecord } from '#lib/games/record.ts';
import { variantIds, type Side, type VariantId } from '#lib/rules/types.ts';
import { ladder } from './ladder.ts';
import { variantAt } from './order.ts';

export interface Choice {
	/** At least two. All seven is the main mode. */
	accepted: readonly VariantId[];
	/** Five minutes plus three seconds a move for you, or no clock. */
	timed: boolean;
}

/** Someone you have played and not lost to. */
export interface Bout extends Challenger {
	outcome: 'won' | 'drawn';
}

export interface Challenger {
	variant: VariantId;
	/** Which step of the ladder, from 1. */
	step: number;
}

/** The game being played now. */
export interface Current {
	/** Yours. */
	side: Side;
	record: GameRecord;
	/** Only your own time counts. The challenger's goes down too, but it never loses that way. */
	clock: Clock | null;
}

export interface Run extends Choice {
	/** Decides the order of variants. In today's run it is the date. */
	seed: string;
	today: boolean;
	bouts: readonly Bout[];
	/** Your best in this mode before the run began. */
	best: number;
	playing: Current | null;
	ended: boolean;
	/** The game that ended it. Null if you stopped between games. */
	lost: GameRecord | null;
}

const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');

/** The date in UTC, as `2027-01-02`. Everyone gets the same one at the same moment. */
export const dateOf = (now: number): string => new Date(now).toISOString().slice(0, 10);

const begin = (choice: Choice, seed: string, today: boolean, bests: Bests): Run => ({
	accepted: variantIds.filter((id) => choice.accepted.includes(id)),
	timed: choice.timed,
	seed,
	today,
	bouts: [],
	best: bestOf(bests, choice),
	playing: null,
	ended: false,
	lost: null
});

/** `seed` is any text that is different each time. */
export function newRun(choice: Choice, seed: string, bests: Bests): Run {
	if (choice.accepted.length < 2) throw new Error('Survival needs at least two variants');
	return begin(choice, seed, false, bests);
}

/** All seven, in the order everyone has that day. */
export const todaysRun = (timed: boolean, now: number, bests: Bests): Run =>
	begin({ accepted: variantIds, timed }, dateOf(now), true, bests);

/** How many you have beaten. */
export const score = (run: Run): number => run.bouts.filter(({ outcome }) => outcome === 'won').length;

export const beaten = (run: Run): Bout[] => run.bouts.filter(({ outcome }) => outcome === 'won');

/** The one you play now or next. Only a win makes the next one harder. After the last step, they all come from it. */
export const challenger = (run: Run): Challenger => ({
	variant: variantAt(run.seed, run.accepted, run.bouts.length),
	step: Math.min(score(run) + 1, ladder[variantIds[0]].length)
});

/** Sits down to the next game. `start` is for janggi, where you may swap your horses and elephants. */
export function startGame(run: Run, side: Side, start?: string): Run {
	if (run.ended || run.playing) throw new Error('There is no game to start');
	const { variant, step } = challenger(run);
	const players = { [side]: { kind: 'person' }, [other(side)]: { kind: 'computer', level: step } } as GameRecord['players'];
	const record: GameRecord = { variant, ...(start === undefined ? {} : { start }), moves: [], result: null, players, from: 'survival' };
	return { ...run, playing: { side, record, clock: run.timed ? newClock(5, 3) : null } };
}

const current = (run: Run): Current => {
	if (!run.playing) throw new Error('No game is being played');
	return run.playing;
};

/** Either side has played a move that ffish allowed. Ask `timeIsUp` first, and call `finish` if it ended the game. */
export function played(run: Run, move: string, now: number): Run {
	const { side, record, clock } = current(run);
	// White moves first from every starting position.
	const mover = record.moves.length % 2 === 0 ? 'white' : 'black';
	// The challenger can't run out of time, however long its engine took.
	const ready = clock && mover !== side && outOfTime(clock, now) ? { ...clock, since: now } : clock;
	return {
		...run,
		playing: { side, record: { ...record, moves: [...record.moves, move] }, clock: ready && afterMove(ready, mover, now) }
	};
}

/** Whether you have run out of time. */
export const timeIsUp = ({ playing }: Run, now: number): boolean => !!playing?.clock && outOfTime(playing.clock, now) === playing.side;

/** The page has closed, or nobody can see it. */
export const stopClock = (run: Run, now: number): Run => changeClock(run, (clock) => pause(clock, now));
export const startClock = (run: Run, now: number): Run => changeClock(run, (clock) => resume(clock, now));

function changeClock(run: Run, change: (clock: Clock) => Clock): Run {
	if (!run.playing?.clock) return run;
	const clock = change(run.playing.clock);
	return clock === run.playing.clock ? run : { ...run, playing: { ...run.playing, clock } };
}

/** The game is over, and `result` says how. A win adds one, a draw adds nothing, and a loss ends the run. */
export function finish(run: Run, result: NonNullable<GameRecord['result']>): Run {
	const { side, record } = current(run);
	if (result.winner === other(side)) return { ...run, playing: null, ended: true, lost: { ...record, result } };
	const opponent = record.players[other(side)];
	const step = opponent.kind === 'computer' ? opponent.level : 1;
	const bout: Bout = { variant: record.variant, step, outcome: result.winner ? 'won' : 'drawn' };
	return { ...run, playing: null, bouts: [...run.bouts, bout] };
}

/** Stops between games, so there is no game that beat you. In a game, resign instead: that is a loss. */
export function stop(run: Run): Run {
	if (run.playing) throw new Error('Resign the game instead');
	return { ...run, ended: true };
}

/** Your best score in each mode, such as `7-timed` or `3-relaxed`. */
export type Bests = Readonly<Record<string, number>>;

/** Choices with the same number of variants share a best. Today's run counts with all seven. */
const mode = ({ accepted, timed }: Choice): string => `${accepted.length}-${timed ? 'timed' : 'relaxed'}`;

export const bestOf = (bests: Bests, choice: Choice): number => bests[mode(choice)] ?? 0;

/** Call it after every game, not only at the end, or someone who never comes back would lose their best. */
export const withScore = (bests: Bests, run: Run): Bests =>
	score(run) > bestOf(bests, run) ? { ...bests, [mode(run)]: score(run) } : bests;

/** Goes up when the shape of the text changes. `readRun` must still read every older one. */
const version = 1;

/** The clock in the text is always stopped, because no time passes while the page is closed. */
export function writeRun(run: Run, now: number): string {
	const stopped = stopClock(run, now);
	const { playing, lost } = stopped;
	return JSON.stringify({
		...stopped,
		version,
		playing: playing && { ...playing, record: writeRecord(playing.record) },
		lost: lost && writeRecord(lost)
	});
}

/** Null if it is not a run we can carry on. `openRecord` checks the moves later. */
export function readRun(text: string | null): Run | null {
	if (!text) return null;
	try {
		const saved = JSON.parse(text);
		const { accepted, bouts, playing } = saved;
		const isVariant = (id: unknown) => variantIds.includes(id as VariantId);
		const fine =
			saved.version === version && typeof saved.seed === 'string' && typeof saved.best === 'number' &&
			[saved.timed, saved.today, saved.ended].every((each) => typeof each === 'boolean') &&
			accepted.length >= 2 && accepted.every(isVariant) && new Set(accepted).size === accepted.length &&
			bouts.every((bout: Bout) => isVariant(bout.variant) && Number.isInteger(bout.step) && (bout.outcome === 'won' || bout.outcome === 'drawn')) &&
			(!playing || ((playing.side === 'white' || playing.side === 'black') && isClock(playing.clock) && saved.timed === !!playing.clock));
		if (!fine) return null;
		const { version: _, ...run } = saved;
		return { ...run, playing: playing && { ...playing, record: readRecord(playing.record) }, lost: saved.lost && readRecord(saved.lost) };
	} catch {
		return null;
	}
}

function isClock(clock: Clock | null): boolean {
	if (clock === null) return true;
	const { bonus, left, moved, running, since } = clock;
	return [bonus, left.white, left.black].every(Number.isFinite) && typeof moved.white === 'boolean' && typeof moved.black === 'boolean' &&
		[null, 'white', 'black'].includes(running) && (since === null || Number.isFinite(since));
}

export const writeBests = (bests: Bests): string => JSON.stringify(bests);

export function readBests(text: string | null): Bests {
	try {
		const saved: unknown = JSON.parse(text ?? '{}');
		if (typeof saved !== 'object' || saved === null) return {};
		return Object.fromEntries(Object.entries(saved).filter(([, value]) => Number.isInteger(value)));
	} catch {
		return {};
	}
}
