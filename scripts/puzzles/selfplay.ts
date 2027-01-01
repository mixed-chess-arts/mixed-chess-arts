/**
 * Finds checkmate puzzles by having the engine play itself, for the variants with no free game
 * database: xiangqi, janggi, shogi and chaturanga.
 *   node scripts/puzzles/selfplay.ts shogi <seconds> > found.jsonl
 * It looks at every position for its two best moves, so it sees the moment after a mistake when
 * exactly one move wins. Several can run at once, as the games are random.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module, { type Board } from 'ffish-es6';
import { forces, solve, type Position } from '../../src/lib/rules/prove.ts';
import { analyse } from './analyse.ts';

const [variant, seconds] = [process.argv[2], Number(process.argv[3])];
const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();

const stop = Date.now() + seconds * 1000;
const seen = { games: 0, positions: 0, tried: 0, tooLong: 0, unfair: 0, notMate: 0, facing: 0, found: 0 };
const list = (board: Board) => board.legalMoves().split(' ').filter(Boolean);

/** The same board, but it gives up once a proof has taken too long. */
function limited(board: Board, pushes: number): Position {
	let left = pushes;
	return {
		legalMoves: () => board.legalMoves(),
		numberLegalMoves: () => board.numberLegalMoves(),
		pop: () => board.pop(),
		result: (claim?: boolean) => board.result(claim),
		turn: () => board.turn(),
		isCheck: () => board.isCheck(),
		push: (uci: string) => {
			if (left-- <= 0) throw new TooLong();
			return board.push(uci);
		}
	};
}
class TooLong extends Error {}

/** Janggi: can the generals face each other now, or after any move or reply along the answer? */
function canFace(board: Board, solution: string[]): boolean {
	if (variant !== 'janggi') return false;
	const now = () => board.isBikjang() || list(board).some((uci) => {
		board.push(uci);
		const facing = board.isBikjang();
		board.pop();
		return facing;
	});
	let facing = now();
	let played = 0;
	for (const uci of solution) {
		if (facing) break;
		board.push(uci);
		played++;
		facing = now();
	}
	for (; played > 0; played--) board.pop();
	return facing;
}

function look(position: string, mate: number, setup: { position: string; move: string }, second: number): void {
	seen.tried++;
	const board: Board = new ffish.Board(variant, position);
	try {
		const solution = solve(limited(board, 300_000), mate);
		if (!solution) return void seen.unfair++;
		if (!forces(board, solution[0], mate, true)) return void seen.notMate++;
		if (canFace(board, solution)) return void seen.facing++;
		for (const uci of solution) board.push(uci);
		const ends = board.numberLegalMoves() === 0 && board.isCheck();
		for (const _ of solution) board.pop();
		if (!ends) return void seen.notMate++;
		seen.found++;
		console.log(JSON.stringify({ variant, position, solution, source: 'self-play', setup, elo: 2000, second }));
	} catch (error) {
		if (!(error instanceof TooLong)) throw error;
		seen.tooLong++;
	} finally {
		board.delete();
	}
}

while (Date.now() < stop) {
	seen.games++;
	const board: Board = new ffish.Board(variant);
	let setup: { position: string; move: string } | undefined;
	for (let ply = 0; ply < 160 && !board.isGameOver(true) && Date.now() < stop; ply++) {
		const position = board.fen();
		const legal = list(board);
		let move = legal[Math.floor(Math.random() * legal.length)];
		if (ply >= 6) {
			seen.positions++;
			const best = await analyse(variant, position, 'depth 6 movetime 150');
			const [first, second] = best;
			if (first?.mate && first.mate >= 2 && first.mate <= 3 && setup) look(position, first.mate, setup, second?.score ?? -100_000);
			// Mostly good moves, so the position stays level, and sometimes a mistake.
			const luck = Math.random();
			if (luck < 0.72 && first) move = first.move;
			else if (luck < 0.9 && second) move = second.move;
			if (!legal.includes(move)) move = legal[0];
		}
		setup = { position, move };
		board.push(move);
	}
	board.delete();
}
console.error(JSON.stringify(seen));
process.exit(0);
