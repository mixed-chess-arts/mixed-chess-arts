/** What an engine score means for who will win. Everything here is from White's side. */
import type { Line } from '#lib/engine/index.ts';
import type { Side, Status, VariantId } from '#lib/rules/index.ts';

/**
 * How quickly a score turns into a win, measured by scripts/analysis/chances.ts from 148 to 282 games of
 * each. The same score means different things: +400 won about 77% of the time in janggi, and 61% in antichess.
 */
const steepness: Record<VariantId, number> = {
	chess: 0.0019, antichess: 0.0011, atomic: 0.0013, chaturanga: 0.0018, xiangqi: 0.0026, janggi: 0.003, shogi: 0.0013
};

/** How likely White is to win, from 0 to 1. A draw counts as half. */
export function chanceOf(variant: VariantId, { kind, value }: Line['score'], turn: Side): number {
	const forTurn = kind === 'mate' ? Number(value > 0) : 1 / (1 + Math.exp(-steepness[variant] * value));
	return turn === 'white' ? forTurn : 1 - forTurn;
}

/** The same once a game is over. */
export const chanceAtEnd = ({ winner }: Extract<Status, { over: true }>): number => (winner ? Number(winner === 'white') : 0.5);

/** Who is better, in the steps the page has words for. */
export type Verdict =
	| { kind: 'even' }
	| { kind: 'slightly' | 'clearly' | 'winning'; side: Side }
	/** It can't be stopped. `moves` are the winner's own. */
	| { kind: 'forced'; side: Side; moves: number };

export function verdictOn(variant: VariantId, score: Line['score'], turn: Side): Verdict {
	const white = chanceOf(variant, score, turn);
	const side: Side = white > 0.5 ? 'white' : 'black';
	if (score.kind === 'mate') return { kind: 'forced', side, moves: Math.abs(score.value) };
	const best = Math.max(white, 1 - white);
	if (best < 0.55) return { kind: 'even' };
	return { kind: best < 0.7 ? 'slightly' : best < 0.9 ? 'clearly' : 'winning', side };
}
