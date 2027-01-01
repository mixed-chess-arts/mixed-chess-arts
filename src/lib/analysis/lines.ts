import type { Line } from '#lib/engine/index.ts';
import type { Game } from '#lib/rules/index.ts';
import { chanceOf, verdictOn, type Verdict } from './chance.ts';
import { moveName } from './names.ts';

/** One of the engine's lines, ready to show. */
export interface Reading {
	/** White's, from 0 to 1. */
	chance: number;
	verdict: Verdict;
	/** Best first move first, as ffish writes them. */
	moves: string[];
	/** As people write them. Null for a pass. */
	names: (string | null)[];
}

/**
 * Checks the engine's lines against the rules, from the position `game` is in, and leaves the game as it
 * was. The engine may drop a pawn for checkmate in shogi, which is not allowed, so such a line goes.
 */
export function readLines(game: Game, lines: readonly Line[], longest = 8): Reading[] {
	const turn = game.turn();
	return lines.flatMap(({ score, moves }) => {
		const names: (string | null)[] = [];
		for (const move of moves.slice(0, longest)) {
			if (!game.legalMoves().some(({ uci }) => uci === move)) break;
			names.push(moveName(game, move));
			game.play(move);
		}
		for (const _ of names) game.undo();
		if (!names.length) return [];
		return [{ chance: chanceOf(game.variant, score, turn), verdict: verdictOn(game.variant, score, turn), moves: moves.slice(0, names.length), names }];
	});
}
