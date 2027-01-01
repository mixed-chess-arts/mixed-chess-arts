/** Proves each puzzle again, by asking ffish about every move and every reply. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { expect, it } from 'vitest';
import { forces, solve } from '#lib/rules/prove.ts';
import { endsInMate, mateIn, puzzles } from './index.ts';

const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();

// Checkmate in three in chess takes too long to prove on every run. It was done once, when they were picked.
const quick = puzzles.filter((puzzle) => puzzle.variant !== 'chess' || mateIn(puzzle) < 3);

it.each(quick)('$id has one right first move, and no quicker win', (puzzle) => {
	const board = new ffish.Board(puzzle.variant, puzzle.position);
	expect(solve(board, mateIn(puzzle), puzzle.solution)).toEqual(puzzle.solution);
	if (endsInMate(puzzle)) expect(forces(board, puzzle.solution[0], mateIn(puzzle), true)).toBe(true);
	board.delete();
}, 60_000);
