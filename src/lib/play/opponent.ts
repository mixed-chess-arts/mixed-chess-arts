import { piecesIn } from '#lib/rules/position.ts';
import type { Game, Side } from '#lib/rules/index.ts';

/** How often it forgets to look at your next move. Higher is easier to beat. */
const carelessness = 0.25;
/** How many moves it weighs up before picking one. */
const considered = 3;

const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/**
 * A simple opponent for the home page, meant to lose to beginners. It wins if it can this move,
 * usually avoids losing on the next one, and otherwise picks the best of a few random moves.
 * It tries moves on `game` itself and takes them back, so the game ends up as it was.
 */
export function chooseMove(game: Game, random: () => number = Math.random): string {
	const me = game.turn();
	const you: Side = me === 'white' ? 'black' : 'white';
	const moves = shuffle(game.legalMoves().map((move) => move.uci), random);
	if (moves.length === 0) throw new Error('There is no move to choose');

	const after = <T>(uci: string, look: () => T): T => {
		game.play(uci);
		try {
			return look();
		} finally {
			game.undo();
		}
	};
	const wonBy = (side: Side) => {
		const status = game.status();
		return status.over && status.winner === side;
	};
	const isSafe = (uci: string) =>
		after(uci, () => !wonBy(you) && !game.legalMoves().some((reply) => after(reply.uci, () => wonBy(you))));

	const win = moves.find((uci) => after(uci, () => wonBy(me)));
	if (win) return win;

	let choices = moves.slice(0, considered);
	if (random() >= carelessness) {
		const safe: string[] = [];
		for (const uci of moves) {
			if (isSafe(uci)) safe.push(uci);
			if (safe.length === considered) break;
		}
		if (safe.length) choices = safe;
	}

	const scores = choices.map((uci) => after(uci, () => material(game.fen(), me)));
	return choices[scores.indexOf(Math.max(...scores))];
}

/** How far ahead `side` is, counting pieces. */
function material(fen: string, side: Side): number {
	let total = 0;
	for (const letter of piecesIn(fen).values()) {
		const value = values[letter.toLowerCase()] ?? 0;
		total += (letter === letter.toUpperCase()) === (side === 'white') ? value : -value;
	}
	return total;
}

function shuffle(items: string[], random: () => number): string[] {
	const shuffled = [...items];
	for (let i = shuffled.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
	}
	return shuffled;
}
