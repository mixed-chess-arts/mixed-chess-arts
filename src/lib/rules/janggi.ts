import { piecesIn } from './position.ts';
import type { Side } from './types.ts';

/** Whether a player has swapped the horse and elephant near file a, and near file i. */
export interface Swaps {
	a: boolean;
	i: boolean;
}

/** The starting position after both players have chosen their setup. */
export function janggiStart(swaps: Record<Side, Swaps>): string {
	const row = ({ a, i }: Swaps) => `R${a ? 'BN' : 'NB'}A1A${i ? 'NB' : 'BN'}R`;
	return `${row(swaps.black).toLowerCase()}/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4K4/${row(swaps.white)} w - - 0 1`;
}

/** What each piece counts for, by ffish's letters. */
export const janggiValues: Record<string, number> = { r: 13, c: 7, n: 5, b: 3, a: 3, p: 2, k: 0 };

/**
 * Each side's points. Black moves second, so gets 1.5 extra. ffish decides who won but does not
 * tell us the score, so this is only for showing. janggi.test.ts checks that the two agree.
 */
export function janggiPoints(fen: string): Record<Side, number> {
	const points = { white: 0, black: 1.5 };
	for (const letter of piecesIn(fen).values()) {
		points[letter === letter.toUpperCase() ? 'white' : 'black'] += janggiValues[letter.toLowerCase()];
	}
	return points;
}
