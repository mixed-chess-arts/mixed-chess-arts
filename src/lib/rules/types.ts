export const variantIds = [
	'chess',
	'antichess',
	'atomic',
	'chaturanga',
	'xiangqi',
	'janggi',
	'shogi'
] as const;

export type VariantId = (typeof variantIds)[number];

export type Side = 'white' | 'black';
export const otherSide = (side: Side): Side => (side === 'white' ? 'black' : 'white');

/**
 * A legal move. `uci` is ffish's own name for it, and is what `Game.play` takes.
 * Squares are a file letter and a rank number, such as `e2` or, in xiangqi and janggi, `h10`.
 */
export type Move =
	| {
			kind: 'move';
			uci: string;
			from: string;
			to: string;
			/** A piece letter such as `q`, or `+` when a shogi piece promotes. */
			promotion?: string;
	  }
	/** Shogi: a captured piece put back on the board. */
	| { kind: 'drop'; uci: string; piece: string; to: string }
	/** Janggi: skipping a turn. ffish writes it as the king staying where it is. */
	| { kind: 'pass'; uci: string; square: string };

export type EndReason =
	| 'checkmate'
	/** No legal move, and not in check. Who wins depends on the variant. */
	| 'stalemate'
	/** Atomic: a king was caught in an explosion. */
	| 'king-exploded'
	/** Antichess: a side has given away every piece, and wins. */
	| 'no-pieces'
	/** Janggi: the kings faced each other and the other side passed. Points decide. */
	| 'facing-kings'
	/** Janggi: both sides passed in a row. Points decide. */
	| 'both-passed'
	/** Neither side has enough left to win. Janggi decides this on points, the rest draw. */
	| 'insufficient-material'
	/** Too many moves without progress. Janggi decides this on points, the rest draw. */
	| 'move-limit'
	/**
	 * The same position came up too often. Usually a draw. If there is a winner, janggi
	 * decided it on points, or the side forcing the repeat was punished.
	 */
	| 'repetition';

/** Every way a game can end. ffish knows nothing of the last three, so the page or server says so. `too-long` is in games/limit.ts. */
export type Ending = EndReason | 'time' | 'resigned' | 'too-long';

export interface Result {
	/** Null for a draw. */
	winner: Side | null;
	reason: Ending;
}

export type Status =
	| { over: false; turn: Side; check: boolean }
	| { over: true; winner: Side | null; reason: EndReason; check: boolean };

/** Atomic: what the last capture blew up. */
export interface Blast {
	/** The square where the capture happened. */
	centre: string;
	/** Every square that lost its piece, including where the capturing piece came from. */
	emptied: string[];
}

/** Pieces in hand, as lower case letters, one per piece. Only shogi has them. */
export type Hands = Record<Side, string[]>;
