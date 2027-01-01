import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { describe, expect, it } from 'vitest';
import { openings } from '#lib/puzzles/openings.ts';
import { forces, solve, winningMoves, winsNow } from './prove.ts';

const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();

function at<T>(variant: string, fen: string, use: (board: InstanceType<typeof ffish.Board>) => T): T {
	const board = new ffish.Board(variant, fen);
	try {
		const result = use(board);
		expect(board.fen(), 'the board is put back as it was').toBe(fen);
		return result;
	} finally {
		board.delete();
	}
}

describe('the prover', () => {
	it.each(Object.entries(openings))('agrees with the %s opening', (_, { variant, position, solution }) => {
		const moves = (solution.length + 1) / 2;
		at(variant, position, (board) => {
			expect(winningMoves(board, moves)).toEqual([solution[0]]);
			if (moves > 1) expect(winsNow(board)).toEqual([]);
			expect(solve(board, moves, solution)).toEqual(solution);
		});
	});

	it('finds an antichess win that the other side has to finish', () => {
		// White's only piece steps in front of a pawn, which must take it.
		at('antichess', '8/8/8/3p4/8/2P5/8/8 w - - 0 1', (board) => {
			expect(winsNow(board)).toEqual(['c3c4']);
			expect(solve(board, 1)).toEqual(['c3c4', 'd5c4']);
		});
	});

	it('says no when two moves win, when there is a quicker win, and when there is none', () => {
		// Either rook gives checkmate on the back rank.
		at('chess', '7k/8/6K1/8/8/8/8/RR6 w - - 0 1', (board) => {
			expect(winsNow(board).sort()).toEqual(['a1a8', 'b1b8']);
			expect(solve(board, 1)).toBeNull();
			expect(solve(board, 2)).toBeNull();
		});
		at('chess', 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', (board) => expect(solve(board, 2)).toBeNull());
	});

	it('can count only checkmate, and not janggi points', () => {
		// The generals face each other. White has more points, so passing wins, but it is not checkmate.
		at('janggi', '4k4/9/9/9/9/9/9/9/4K4/R8 w - - 0 1', (board) => {
			const pass = board.legalMoves().split(' ').find((uci) => uci === 'e2e2')!;
			expect(forces(board, pass, 1)).toBe(true);
			expect(forces(board, pass, 1, true)).toBe(false);
		});
	});
});
