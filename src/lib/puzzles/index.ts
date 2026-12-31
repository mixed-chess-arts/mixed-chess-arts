import { chessPuzzles } from './chess.ts';

export interface Puzzle {
	/** Lichess's name for it. */
	id: string;
	/** The position one move before the puzzle starts. */
	fen: string;
	/** The opponent's move that sets it up, then the answer, with the opponent's replies. */
	moves: string;
	/** The game it came from. */
	game: string;
}

/** A new puzzle each day, from midnight on the visitor's own clock. After the last, start again. */
export function puzzleFor(date: Date): Puzzle {
	// Counting in UTC keeps every day 24 hours long, even when the clocks change.
	const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000;
	return chessPuzzles[day % chessPuzzles.length];
}

/** How many moves the solver has to find. */
export const mateIn = (puzzle: Puzzle): number => puzzle.moves.split(' ').length / 2;
