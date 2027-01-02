/**
 * One event in the browser for every finished game, and one for every game started, wherever it was played. Each game sends it once, and
 * only while someone has the page open. Puzzles and the home page's board are not games.
 *
 *     onMount(() => onFinished(({ variant, result, you, from }) => { ... }));
 */
import type { Result, Side, VariantId } from '#lib/rules/types.ts';
import type { Source } from './record.ts';

export interface Finished {
	variant: VariantId;
	result: Result;
	/** The side the visitor played. Null if two people shared the screen. */
	you: Side | null;
	/** Where it was played. */
	from: Source;
}

/** Someone made their first move in a game. */
export type Started = Pick<Finished, 'variant' | 'from'>;

const name = 'mca:finished';
const startName = 'mca:started';

export function gameFinished(finished: Finished): void {
	globalThis.window?.dispatchEvent(new CustomEvent(name, { detail: finished }));
}

/**
 * Once for each game, at the first move a person makes. In a game against someone else, only the browser of
 * the side that moves first sends it, so each game starts once.
 */
export function gameStarted(started: Started): void {
	globalThis.window?.dispatchEvent(new CustomEvent(startName, { detail: started }));
}

/** Calls `hear` for each game. Returns a function that stops it. */
export const onFinished = (hear: (finished: Finished) => void): (() => void) => listen(name, hear);
export const onStarted = (hear: (started: Started) => void): (() => void) => listen(startName, hear);

function listen<T>(name: string, hear: (detail: T) => void): () => void {
	const listener = (event: Event) => hear((event as CustomEvent<T>).detail);
	window.addEventListener(name, listener);
	return () => window.removeEventListener(name, listener);
}
