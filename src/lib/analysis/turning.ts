import type { Engine, Played } from '#lib/engine/index.ts';
import type { Rules, Side } from '#lib/rules/index.ts';
import { chanceAtEnd, chanceOf } from './chance.ts';

/** A move that changed who was likely to win. */
export interface TurningPoint {
	/** How many moves had been played once it was. The first move is 1. */
	at: number;
	side: Side;
	/** White's chance of winning, before and after. */
	before: number;
	after: number;
}

/** Smaller changes are often just the engine changing its mind. */
const least = 0.1;

/**
 * The moves that cost the side playing them the most, in the order they were played. `chances` has
 * White's chance at the start and after every move. A good move can't raise a side's chance: the chance
 * already counts on it. So a rise only means that the engine looked further.
 */
export function biggestSwings(chances: readonly number[], first: Side, most = 3): TurningPoint[] {
	const cost = ({ side, before, after }: TurningPoint) => (side === 'white' ? before - after : after - before);
	return chances
		.slice(1)
		.map((after, index): TurningPoint => ({ at: index + 1, side: (index % 2 === 0) === (first === 'white') ? 'white' : 'black', before: chances[index], after }))
		.filter((each) => cost(each) >= least)
		.sort((a, b) => cost(b) - cost(a))
		.slice(0, most)
		.sort((a, b) => a.at - b.at);
}

interface Options {
	/** For each position. */
	milliseconds?: number;
	signal: AbortSignal;
	/** How many positions are done. There is one more than there are moves. */
	onprogress?: (done: number) => void;
	/** Waited for before each position, so the page can pause it. */
	ready?: () => Promise<void>;
}

/** Goes through a game once. Fails if cancelled: see `isCancelled`. */
export async function findTurningPoints(
	engine: Pick<Engine, 'analyse'>,
	rules: Rules,
	{ variant, start, history }: Played,
	{ milliseconds = 250, signal, onprogress, ready }: Options
): Promise<TurningPoint[]> {
	const game = rules.newGame(variant, start);
	try {
		const first = game.turn();
		const chances: number[] = [];
		for (let played = 0; played <= history.length; played++) {
			if (played > 0) game.play(history[played - 1]);
			const status = game.status();
			if (status.over) chances.push(chanceAtEnd(status));
			else {
				await ready?.();
				signal.throwIfAborted();
				const [best] = await engine.analyse({ variant, start, history: history.slice(0, played) }, { milliseconds, lines: 1, signal });
				// With no answer, say nothing changed rather than guess.
				chances.push(best ? chanceOf(variant, best.score, game.turn()) : (chances.at(-1) ?? 0.5));
			}
			onprogress?.(played + 1);
		}
		return biggestSwings(chances, first);
	} finally {
		game.dispose();
	}
}
