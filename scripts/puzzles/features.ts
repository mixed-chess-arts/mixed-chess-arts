/** What a puzzle is like, and whether it is worth showing anyone. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { piecesIn } from '../../src/lib/rules/position.ts';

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

const values: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const isWhite = (letter: string) => letter === letter.toUpperCase();

/** How far ahead the solver is, counting pieces. */
function lead(fen: string, white: boolean): number {
	let total = 0;
	for (const letter of piecesIn(fen).values()) total += (values[letter.toLowerCase()] ?? 0) * (isWhite(letter) === white ? 1 : -1);
	return total;
}

export function features({ variant, position, solution }: Found) {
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
	const gain = lead(board.fen(), white) - lead(position, white);
	board.push(solution[1]);
	// What the other side can take for nothing shows up in their best reply.
	const given = lead(board.fen(), white) - lead(position, white);
	board.delete();

	const ahead = lead(position, white);
	const mine = [...pieces.values()].filter((letter) => isWhite(letter) === white).length;
	const quiet = !check && !capture;
	const first = pieces.get(solution[0].slice(0, 2))!.toLowerCase();
	const last = solution[2 * own - 2].slice(2, 4);

	let unfit: string | null = null;
	let points: number;
	let copies: string[];
	if (variant === 'antichess') {
		// Captures are forced, so a position with one has little to think about.
		if (capture || choices < 8) unfit = 'hardly any choice';
		else if (mine < 3 || pieces.size < 10) unfit = 'nearly empty board';
		points = (own - 2) * 3 + (replies > 1 ? 1 : 0) + (choices > 14 ? 1 : 0);
		copies = [[own, first, solution[0].slice(2, 4), last].join(' ')];
	} else {
		if (gain >= 3) unfit = 'grabs a loose piece';
		else if (Math.abs(ahead) > 7) unfit = 'one-sided';
		else if (choices < 8 || inCheck) unfit = 'hardly any choice';
		// Long, quiet and generous moves are harder to see. So is one with many replies to think about.
		points = (own - 2) * 2 + (quiet ? 2 : 0) + (given <= -3 ? 1 : 0) + (replies > 10 ? 1 : 0);
		const king = [...pieces].find(([, letter]) => letter === (white ? 'k' : 'K'))![0];
		copies = [[own, first, solution[0].slice(2, 4), king].join(' '), [king, last].join(' ')];
	}
	const difficulty = points <= 1 ? 1 : points <= 3 ? 2 : 3;
	return { unfit, difficulty, copies, own, quiet, choices, replies, given, first, mine, count: pieces.size };
}
