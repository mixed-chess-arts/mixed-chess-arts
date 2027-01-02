/**
 * Whether a game has gone on for too long, which makes it a draw. ffish has no such limit in shogi, where both
 * kings can reach the far side and neither can be caught. This is Article 9.6 of the Japan Shogi Association's
 * rules: https://www.shogi.or.jp/match/taikyoku_rules/
 *
 * If the move that reaches the limit gives check, play goes on until that side makes a move that does not. Every
 * second move after the limit is theirs, so only those can end it. Ask after each move, and only if ffish says
 * the game is not over: a checkmate still wins.
 */
export const isTooLong = (moves: number, check: boolean, limit: number | undefined): boolean =>
	limit !== undefined && moves >= limit && (moves - limit) % 2 === 0 && !check;
