/** Reads puzzles/puzzles.json, which other tools share. Its fields are described in the README there. */
import type { BoardVariant } from '#lib/board/shapes.ts';
import list from '../../../puzzles/puzzles.json' with { type: 'json' };

export interface Puzzle {
	id: string;
	variant: BoardVariant;
	/** Such as 2026-12-31. */
	date: string;
	/** The position to solve. */
	position: string;
	/** The answer, with the opponent's replies. */
	solution: string[];
	/** The game it came from. */
	source: string;
	/** The opponent's move that led to `position`, and the position before it. */
	setup?: { position: string; move: string };
}

export const puzzles = list as Puzzle[];

/** The puzzle for a date on the visitor's own clock. Outside the dates we have, go round the list. */
export function puzzleFor(date: Date): Puzzle {
	// Counting in UTC keeps every day 24 hours long, even when the clocks change.
	const midnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
	const name = new Date(midnight).toISOString().slice(0, 10);
	const days = (midnight - Date.parse(puzzles[0].date)) / 86_400_000;
	const count = puzzles.length;
	return puzzles.find((puzzle) => puzzle.date === name) ?? puzzles[((days % count) + count) % count];
}

/** How many moves the solver has to find. */
export const mateIn = (puzzle: Puzzle): number => (puzzle.solution.length + 1) / 2;
