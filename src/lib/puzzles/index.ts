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
	/** The answer, with the opponent's replies. In antichess it can end with one, taking the last piece. */
	solution: string[];
	/** The address of the game it came from, or `self-play` if the computer played itself. The built site has only `people` or `self-play`. */
	source: string;
	/** The opponent's move that led to `position`, and the position before it. */
	setup?: { position: string; move: string };
	/** 1 is the easiest, 3 the hardest. */
	difficulty?: 1 | 2 | 3;
	/** Shogi: the answer has a move that is not check, which problems by tradition never do. */
	quiet?: true;
}

export const puzzles = list as Puzzle[];

/**
 * The puzzle for a date on the visitor's own clock. On a day without one, it is an older one, going round them
 * from the first. It never looks at later ones, so adding puzzles can't change what someone sees today.
 */
export function puzzleFor(date: Date, list: Puzzle[] = puzzles): Puzzle {
	// Counting in UTC keeps every day 24 hours long, even when clocks change.
	const midnight = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
	const name = new Date(midnight).toISOString().slice(0, 10);
	const reached = list.filter((puzzle) => puzzle.date <= name);
	const last = reached.at(-1);
	if (!last) return list[0]; // A clock set before the first day.
	const days = (midnight - Date.parse(last.date)) / 86_400_000;
	return days === 0 ? last : reached[(days - 1) % reached.length];
}

/** Whether it ends in checkmate. Atomic also ends with an exploded king, and antichess has no checkmate. */
export const endsInMate = ({ variant }: Puzzle): boolean => variant !== 'atomic' && variant !== 'antichess';

/** The variant, if its puzzles end in checkmate, for choosing the word. Otherwise null. */
export const mateFor = (puzzle: Puzzle): BoardVariant | null => (endsInMate(puzzle) ? puzzle.variant : null);

/** How many moves the solver has to find. */
export const mateIn = (puzzle: Puzzle): number => Math.ceil(puzzle.solution.length / 2);
