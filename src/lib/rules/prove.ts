/**
 * Proves that a position is won, by asking ffish about every move and every reply. For finding and
 * checking puzzles. The site itself does not use it.
 */
import type { Board } from 'ffish-es6';

export type Position = Pick<Board, 'legalMoves' | 'numberLegalMoves' | 'push' | 'pop' | 'result' | 'turn' | 'isCheck'>;

const movesIn = (board: Position) => board.legalMoves().split(' ').filter(Boolean);

/** Whether the game has just ended in a win for White (`true`) or Black. Otherwise null. */
function winner(board: Position): boolean | null {
	if (board.numberLegalMoves() > 0) return null;
	const result = board.result(true);
	return result === '1-0' ? true : result === '0-1' ? false : null;
}

/** Plays a move, looks, and takes it back. */
function after<T>(board: Position, uci: string, look: () => T): T {
	board.push(uci);
	try {
		return look();
	} finally {
		board.pop();
	}
}

/** Moves that win at once, or in antichess, that leave every reply handing over the win. */
export const winsNow = (board: Position): string[] => winningMoves(board, 1);

interface Search {
	me: boolean;
	/** Count only checkmate as a win, not stalemate, points or an exploded king. */
	mateOnly: boolean;
	/** A reply that saved the game against one move often saves it against the next, so try it first. */
	killers: string[];
}
const newSearch = (board: Position, mateOnly = false): Search => ({ me: board.turn(), mateOnly, killers: [] });

/** Whether `uci` wins within `moves` of the mover's own moves, whatever the other side replies. */
export function forces(board: Position, uci: string, moves: number, mateOnly = false): boolean {
	const search = newSearch(board, mateOnly);
	return after(board, uci, () => holds(board, moves - 1, search));
}

const isWon = (board: Position, { me, mateOnly }: Search) => winner(board) === me && (!mateOnly || board.isCheck());

/**
 * The other side is to move. Does every reply still lose within `moves`? With none left, a reply can
 * still lose at once: in antichess, by taking the last piece.
 */
function holds(board: Position, moves: number, search: Search): boolean {
	const replies = movesIn(board);
	if (replies.length === 0) return isWon(board, search);
	const killer = search.killers[moves];
	if (killer && replies.includes(killer)) replies.unshift(...replies.splice(replies.indexOf(killer), 1));
	for (const reply of replies) {
		const lost = after(board, reply, () => isWon(board, search) || (moves > 0 && someWin(board, moves, search)));
		if (lost) continue;
		search.killers[moves] = reply;
		return false;
	}
	return true;
}

function someWin(board: Position, moves: number, search: Search): boolean {
	const own = movesIn(board);
	if (own.some((uci) => after(board, uci, () => holds(board, 0, search)))) return true;
	return moves > 1 && own.some((uci) => after(board, uci, () => holds(board, moves - 1, search)));
}

/** Every first move that wins within `moves`. Stops early once there are more than `limit`. */
export function winningMoves(board: Position, moves: number, limit = Infinity): string[] {
	const search = newSearch(board);
	const found: string[] = [];
	for (const uci of movesIn(board)) {
		if (after(board, uci, () => holds(board, moves - 1, search))) found.push(uci);
		if (found.length > limit) break;
	}
	return found;
}

/** The reply that ends the game, if the winning move did not. Only antichess has these. */
function lastReply(board: Position, win: string, preferred?: string): string[] {
	return after(board, win, () => {
		const replies = movesIn(board);
		return replies.length ? [preferred && replies.includes(preferred) ? preferred : replies[0]] : [];
	});
}

/**
 * The line to show, or null if this is not a fair puzzle. Fair means no quicker win, and exactly one
 * right move each time except the last, where any win will do. Of the replies that allow that, it
 * takes `preferred`, then the one that leaves the fewest ways to finish.
 */
export function solve(board: Position, moves: number, preferred: string[] = []): string[] | null {
	if (moves > 1 && winningMoves(board, moves - 1, 0).length) return null;
	const first = winningMoves(board, moves, 1);
	if (first.length !== 1) return null;
	if (moves === 1) return [first[0], ...lastReply(board, first[0], preferred[1])];
	const rest = after(board, first[0], () => {
		let best: { line: string[]; score: number } | null = null;
		for (const reply of movesIn(board)) {
			const end = after(board, reply, () => finish(board, moves - 1, preferred.slice(2)));
			if (!end) continue;
			const score = end.ways - (reply === preferred[1] ? 1000 : 0);
			if (!best || score < best.score) best = { line: [reply, ...end.line], score };
		}
		return best?.line ?? null;
	});
	return rest && [first[0], ...rest];
}

/** The rest of the line after a reply, and how many moves would do next. */
function finish(board: Position, moves: number, preferred: string[]): { line: string[]; ways: number } | null {
	if (moves > 1) {
		const line = solve(board, moves, preferred);
		return line && { line, ways: 1 };
	}
	const wins = winsNow(board);
	if (!wins.length) return null;
	const win = wins.includes(preferred[0]) ? preferred[0] : wins[0];
	return { line: [win, ...lastReply(board, win, preferred[1])], ways: wins.length };
}
