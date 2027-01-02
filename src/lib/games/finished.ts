/**
 * One event in the browser for every finished game, wherever it was played. Each game sends it once, and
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

const name = 'mca:finished';

export function gameFinished(finished: Finished): void {
	globalThis.window?.dispatchEvent(new CustomEvent(name, { detail: finished }));
}

/** Calls `hear` for each game. Returns a function that stops it. */
export function onFinished(hear: (finished: Finished) => void): () => void {
	const listen = (event: Event) => hear((event as CustomEvent<Finished>).detail);
	window.addEventListener(name, listen);
	return () => window.removeEventListener(name, listen);
}
