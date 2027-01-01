import type { Blast, Game, Move, Side, Status } from '#lib/rules/index.ts';

/** One position of a game, as `GameScreen.svelte` shows it. */
export interface Snapshot {
	fen: string;
	turn: Side;
	status: Status;
	/** What the person at the screen may play. Empty while they wait for someone else. */
	moves: Move[];
	lastMove: Move | null;
	/** What just happened, in words, for people who can't see the board. */
	news: string;
	/** Antichess: the person at the screen has to capture. */
	mustCapture: boolean;
	/** Janggi: the kings face each other, so the side to move must break it or pass. */
	facing: boolean;
	/** Janggi: the score so far. Null in every other variant. */
	points: Record<Side, number> | null;
	/** Set only just after an explosion, so going back a move does not replay an old one. */
	blast: Blast | null;
}

interface Details {
	news?: string;
	lastMove?: Move | null;
	blast?: Blast | null;
	/** Someone else is to move, so the person at the screen may not. */
	waiting?: boolean;
}

/** Copies what a page needs out of a `Game`, which is a plain object that Svelte cannot watch. */
export function snapshot(game: Game, { news = '', lastMove = null, blast = null, waiting = false }: Details = {}): Snapshot {
	const status = game.status();
	return {
		fen: game.fen(),
		turn: game.turn(),
		status,
		moves: waiting ? [] : game.legalMoves(),
		lastMove,
		news,
		mustCapture: !waiting && game.mustCapture(),
		facing: !status.over && game.facingKings(),
		points: game.points(),
		blast
	};
}
