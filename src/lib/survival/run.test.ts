import { describe, expect, it } from 'vitest';
import { timeLeft } from '#lib/games/clock.ts';
import { openRecord, recordOf } from '#lib/games/record.ts';
import { janggiStart, variantIds, type Result, type Side } from '#lib/rules/index.ts';
import { rules } from '#lib/rules/testing.ts';
import { ladder } from './ladder.ts';
import {
	beaten, bestOf, challenger, dateOf, finish, newRun, played, readBests, readRun, score, startClock, startGame, stop, stopClock, timeIsUp,
	todaysRun, withScore, writeBests, writeRun, type Run
} from './run.ts';

const all = { accepted: variantIds, timed: true };
const relaxed = { ...all, timed: false };
const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');

/** Plays one round without any moves. */
function round(run: Run, outcome: 'win' | 'draw' | 'loss', side: Side = 'white'): Run {
	const result: Result = { winner: outcome === 'draw' ? null : outcome === 'win' ? side : other(side), reason: outcome === 'draw' ? 'repetition' : 'checkmate' };
	return finish(startGame(run, side), result);
}

describe('a run', () => {
	it('a win adds one, on either side', () => {
		let run = newRun(all, 'seed', {});
		expect(score(run)).toBe(0);
		run = round(round(run, 'win', 'white'), 'win', 'black');
		expect(score(run)).toBe(2);
		expect(run.ended).toBe(false);
		expect(run.playing).toBe(null);
		expect(beaten(run).map(({ step }) => step)).toEqual([1, 2]);
	});

	it('a draw keeps you on the throne and adds nothing, and the next one is no harder', () => {
		const before = round(newRun(all, 'seed', {}), 'win');
		const run = round(before, 'draw');
		expect(score(run)).toBe(1);
		expect(run.ended).toBe(false);
		expect(challenger(run).step).toBe(challenger(before).step);
		expect(challenger(run).variant).not.toBe(challenger(before).variant);
		expect(beaten(run)).toHaveLength(1);
		expect(run.bouts).toHaveLength(2);
	});

	it('a loss ends it, and keeps the game that did', () => {
		const run = round(round(newRun(all, 'seed', {}), 'win'), 'loss', 'black');
		expect(run.ended).toBe(true);
		expect(score(run)).toBe(1);
		expect(run.lost).toMatchObject({ result: { winner: 'white', reason: 'checkmate' }, from: 'survival', players: { white: { level: 2 }, black: { kind: 'person' } } });
		expect(() => startGame(run, 'white')).toThrow();
	});

	it('gets harder with every win until the last step, and stays there', () => {
		let run = newRun(all, 'seed', {});
		const steps: number[] = [];
		const last = ladder.chess.length;
		for (let n = 0; n < last + 3; n++) {
			steps.push(challenger(run).step);
			run = round(run, 'win');
		}
		expect(steps).toEqual([...Array.from({ length: last }, (_, n) => n + 1), last, last, last]);
	});

	it('can be stopped between games, but not to escape one', () => {
		const run = round(newRun(all, 'seed', {}), 'win');
		expect(stop(run)).toMatchObject({ ended: true, lost: null });
		expect(() => stop(startGame(run, 'white'))).toThrow();
		expect(() => startGame(startGame(run, 'white'), 'white')).toThrow();
	});

	it('needs at least two variants', () => {
		expect(() => newRun({ ...all, accepted: ['chess'] }, 'seed', {})).toThrow();
		const run = newRun({ ...all, accepted: ['shogi', 'chess'] }, 'seed', {});
		expect(run.accepted).toEqual(['chess', 'shogi']);
	});
});

describe('today’s run', () => {
	const order = (run: Run) => Array.from({ length: 14 }, () => challenger((run = round(run, 'draw'))).variant);
	const noon = Date.UTC(2027, 0, 2, 12);

	it('has the same order for everyone all day in UTC, and another the next day', () => {
		const start = todaysRun(true, Date.UTC(2027, 0, 2), {});
		expect(order(todaysRun(false, Date.UTC(2027, 0, 2, 23, 59, 59), {}))).toEqual(order(start));
		expect(order(todaysRun(true, Date.UTC(2027, 0, 3), {}))).not.toEqual(order(start));
		expect(dateOf(noon)).toBe('2027-01-02');
	});

	it('uses all seven, and keeps the day it began', () => {
		const run = todaysRun(true, noon, {});
		expect(run).toMatchObject({ today: true, seed: '2027-01-02', accepted: [...variantIds] });
		expect(readRun(writeRun(run, noon + 86_400_000))!.seed).toBe('2027-01-02');
	});
});

describe('your best', () => {
	it('is kept apart for each number of variants, with and without a clock', () => {
		const three = { accepted: variantIds.slice(0, 3), timed: true };
		let bests = withScore({}, round(newRun(all, 'a', {}), 'win'));
		bests = withScore(bests, round(round(newRun(three, 'b', bests), 'win'), 'win'));
		expect(bestOf(bests, all)).toBe(1);
		expect(bestOf(bests, relaxed)).toBe(0);
		expect(bestOf(bests, three)).toBe(2);
		expect(bestOf(bests, { ...three, accepted: variantIds.slice(4) })).toBe(2);
		expect(newRun(all, 'c', bests).best).toBe(1);
	});

	it('only goes up', () => {
		const bests = { '7-timed': 4 };
		expect(withScore(bests, round(newRun(all, 'a', bests), 'win'))).toBe(bests);
	});

	it('comes back from text, and copes with nonsense', () => {
		expect(readBests(writeBests({ '7-timed': 4 }))).toEqual({ '7-timed': 4 });
		for (const text of [null, '', 'x', 'null', '3', '{"7-timed":"lots"}']) expect(readBests(text)).toEqual({});
	});
});

describe('the clock', () => {
	/** You are White. Both have moved, and it is your turn from time 2000. */
	const going = () => played(played(startGame(newRun(all, 'seed', {}), 'white'), 'e2e4', 1000), 'e7e5', 2000);
	const left = (run: Run, now: number) => timeLeft(run.playing!.clock!, run.playing!.side, now);

	it('gives you five minutes, and three seconds a move', () => {
		expect(left(going(), 2000)).toBe(300_000);
		expect(left(played(going(), 'g1f3', 12_000), 12_000)).toBe(293_000);
	});

	it('runs out for you', () => {
		expect(timeIsUp(going(), 301_999)).toBe(false);
		expect(timeIsUp(going(), 302_000)).toBe(true);
	});

	it('never runs out for the challenger, and then your time starts again', () => {
		const waiting = played(going(), 'g1f3', 12_000);
		const late = 12_000 + 3_600_000;
		expect(timeIsUp(waiting, late)).toBe(false);
		const back = played(waiting, 'b8c6', late);
		expect(back.playing!.clock!.running).toBe('white');
		expect(left(back, late + 1000)).toBe(292_000);
	});

	it('is left out when relaxed', () => {
		const run = played(startGame(newRun(relaxed, 'seed', {}), 'black'), 'e2e4', 0);
		expect(run.playing!.clock).toBe(null);
		expect(timeIsUp(run, 1e12)).toBe(false);
		expect(stopClock(run, 5)).toBe(run);
	});
});

describe('closing the page', () => {
	it('carries on from the same move with the same time, a day later', () => {
		const first = startGame(newRun(all, 'seed', {}), 'black');
		const run = played(played(first, 'e2e4', 1000), 'e7e5', 2000);
		const mine = played(run, 'g1f3', 3000); // your time starts here
		const text = writeRun(mine, 13_000);
		const back = startClock(readRun(text)!, 86_400_000);
		expect(back.playing!.record).toEqual(mine.playing!.record);
		expect(back.playing!.side).toBe('black');
		expect(timeLeft(back.playing!.clock!, 'black', 86_400_000)).toBe(290_000);
		expect(timeIsUp(back, 86_400_000)).toBe(false);
		expect(challenger(back)).toEqual(challenger(mine));
	});

	it('a run that is over stays over', () => {
		const run = round(newRun(all, 'seed', {}), 'loss');
		expect(readRun(writeRun(run, 0))).toEqual(run);
	});

	it.each(variantIds)('opens the same position in %s', (variant) => {
		const seed = Array.from({ length: 99 }, (_, n) => `${n}`).find((each) => challenger(newRun(all, each, {})).variant === variant)!;
		const start = variant === 'janggi' ? janggiStart({ white: { a: true, i: false }, black: { a: false, i: false } }) : undefined;
		let run = startGame(newRun(all, seed, {}), 'black', start);
		const game = rules.newGame(variant, start);
		for (let n = 0; n < 31 && !game.status().over; n++) {
			const moves = game.legalMoves();
			const { uci } = moves[(n * 7) % moves.length];
			game.play(uci);
			run = played(run, uci, n * 1000);
		}
		const again = openRecord(rules, readRun(writeRun(run, 40_000))!.playing!.record);
		expect(again.fen()).toBe(game.fen());
		const { players, from } = run.playing!.record;
		expect(recordOf(again, { players, from })).toEqual(run.playing!.record);
		again.dispose();
		game.dispose();
	});

	it('gives up on text it cannot read', () => {
		const good = JSON.parse(writeRun(startGame(newRun(all, 'seed', {}), 'white'), 0));
		expect(readRun(JSON.stringify(good))).not.toBe(null);
		const bad = [{ version: 2 }, { accepted: ['chess'] }, { accepted: ['chess', 'draughts'] }, { accepted: null }, { bouts: [{}] }, { timed: false }, { playing: { ...good.playing, record: 'x' } }, { playing: { ...good.playing, clock: {} } }, { lost: 'x' }];
		for (const change of bad) expect(readRun(JSON.stringify({ ...good, ...change })), JSON.stringify(change)).toBe(null);
		for (const text of [null, '', 'x', 'null', '3']) expect(readRun(text)).toBe(null);
	});
});
