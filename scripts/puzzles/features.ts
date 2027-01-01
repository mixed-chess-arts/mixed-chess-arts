/** What a puzzle is like, and whether it is worth showing anyone. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { parseMove } from '../../src/lib/rules/moves.ts';
import { handsIn, piecesIn } from '../../src/lib/rules/position.ts';

const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();

export interface Found {
	variant: string;
	position: string;
	solution: string[];
	source: string;
	setup: { position: string; move: string };
	elo: number;
	/** From second.ts. */
	second?: number | null;
}

const chess = { p: 1, n: 3, b: 3, r: 5, q: 9 };
/** Rough worth of each piece, by ffish's letters. */
const values: Record<string, Record<string, number>> = {
	atomic: chess,
	antichess: chess,
	chaturanga: { p: 1, n: 3, b: 1.5, r: 5, q: 1.5 },
	xiangqi: { p: 1, a: 2, b: 2, n: 4, c: 4.5, r: 9 },
	janggi: { p: 2, a: 3, b: 3, n: 5, c: 7, r: 13 },
	shogi: { p: 1, l: 3, n: 3, s: 5, g: 5, b: 8, r: 10, '+p': 5, '+l': 5, '+n': 5, '+s': 5, '+b': 10, '+r': 12 }
};
const isWhite = (letter: string) => letter === letter.toUpperCase();

/** How far ahead the solver is, counting pieces on the board and in hand. */
function lead(variant: string, fen: string, white: boolean): number {
	const worth = (letter: string) => values[variant][letter.toLowerCase()] ?? 0;
	let total = 0;
	for (const letter of piecesIn(fen).values()) total += worth(letter) * (isWhite(letter) === white ? 1 : -1);
	const hands = handsIn(fen);
	for (const letter of hands.white) total += worth(letter) * (white ? 1 : -1);
	for (const letter of hands.black) total -= worth(letter) * (white ? 1 : -1);
	return total;
}

/** Where a move goes, and the piece that makes it. */
function read(uci: string, pieces: Map<string, string>): { to: string; piece: string } {
	const move = parseMove(uci);
	if (move.kind === 'pass') return { to: move.square, piece: 'pass' };
	return { to: move.to, piece: move.kind === 'drop' ? `${move.piece}@` : pieces.get(move.from)!.toLowerCase() };
}

export function features({ variant, position, solution, source }: Found) {
	const white = position.split(' ')[1] === 'w';
	const pieces = piecesIn(position);
	const own = Math.ceil(solution.length / 2);
	const board = new ffish.Board(variant, position);
	const capture = board.isCapture(solution[0]);
	const choices = board.numberLegalMoves();
	const inCheck = board.isCheck();
	board.push(solution[0]);
	const check = board.isCheck();
	const replies = board.numberLegalMoves();
	const gain = lead(variant, board.fen(), white) - lead(variant, position, white);
	board.push(solution[1]);
	// What the other side can take for nothing shows up in their best reply.
	const given = lead(variant, board.fen(), white) - lead(variant, position, white);
	// Shogi problems by tradition check on every move.
	let allChecks = check;
	for (let n = 2; n < solution.length; n++) {
		board.push(solution[n]);
		if (n % 2 === 0 && !board.isCheck()) allChecks = false;
	}
	board.delete();

	const ahead = lead(variant, position, white);
	const mine = [...pieces.values()].filter((letter) => isWhite(letter) === white).length;
	const quiet = !check && !capture;
	const { piece: first, to } = read(solution[0], pieces);
	const last = parseMove(solution[2 * own - 2]);
	const end = last.kind === 'pass' ? '' : last.to;

	let unfit: string | null = null;
	let points: number;
	let copies: string[];
	if (variant === 'antichess') {
		// Captures are forced, so a position with one has little to think about.
		if (capture || choices < 8) unfit = 'hardly any choice';
		else if (mine < 3 || pieces.size < 10) unfit = 'nearly empty board';
		points = (own - 2) * 3 + (replies > 1 ? 1 : 0) + (choices > 14 ? 1 : 0);
		copies = [[own, first, to, end].join(' ')];
	} else {
		// A checkmate that starts by taking something big for nothing finds itself.
		const { r: rook } = values[variant];
		// In shogi a captured piece changes sides, so it counts twice.
		if (gain / (variant === 'shogi' ? 2 : 1) >= rook * 0.6) unfit = 'grabs a loose piece';
		// Whoever can force checkmate is often far ahead. Being behind makes a better puzzle, not a worse one.
		else if (source === 'self-play' ? ahead > rook * 3 : Math.abs(ahead) > rook * 1.4) unfit = 'one-sided';
		else if (choices < 8 || inCheck) unfit = 'hardly any choice';
		// Long, quiet and generous moves are harder to see. So is one with many replies to think about.
		points = (own - 2) * 2 + (quiet ? 2 : 0) + (given <= rook * -0.6 ? 1 : 0) + (replies > 10 ? 1 : 0);
		const king = [...pieces].find(([, letter]) => letter === (white ? 'k' : 'K'))![0];
		copies = [[own, first, to, king].join(' '), [king, end].join(' ')];
	}
	const difficulty = points <= 1 ? 1 : points <= 3 ? 2 : 3;
	return { unfit, difficulty, copies, own, quiet, choices, replies, given, first, mine, allChecks, ahead: ahead / values[variant].r, count: pieces.size };
}
