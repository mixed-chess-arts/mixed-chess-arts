import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { describe, expect, it } from 'vitest';
import approved from '../../../puzzles/approved.json' with { type: 'json' };
import { openings } from '#lib/puzzles/openings.ts';
import { solve, winningMoves, winsNow } from './prove.ts';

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
});

describe('puzzles/approved.json', () => {
	it('has no puzzle twice', () => expect(new Set(approved.map(({ id }) => id)).size).toBe(approved.length));

	it.each(approved)('$id has one right first move, no quicker win, and a legal set-up', ({ variant, position, solution, setup }) => {
		at(variant, position, (board) => expect(solve(board, Math.ceil(solution.length / 2), solution)).toEqual(solution));
		const before = new ffish.Board(variant, setup.position);
		before.push(setup.move);
		expect(before.fen()).toBe(position);
		before.delete();
	}, 30_000);
});
