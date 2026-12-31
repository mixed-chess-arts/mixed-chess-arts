/** Helpers for the rules tests. Not used by the site. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { expect } from 'vitest';
import { loadRules, type Game, type Status, type VariantId } from './index.ts';

const wasmPath = createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm');
export const rules = await loadRules(readFileSync(wasmPath));

/** A piece letter, then x from the left and y from the top, as in design/rules/check_*.py. */
export type Piece = [letter: string, x: number, y: number];
export type Cell = [x: number, y: number];

interface Setup {
	side?: 'w' | 'b';
	castling?: string;
	/** Shogi pieces in hand. Capitals are White's. */
	hand?: string;
}

const files = 'abcdefghi';

function size(variant: VariantId): { width: number; height: number } {
	if (variant === 'xiangqi' || variant === 'janggi') return { width: 9, height: 10 };
	if (variant === 'shogi') return { width: 9, height: 9 };
	return { width: 8, height: 8 };
}

export function square(variant: VariantId, x: number, y: number): string {
	return files[x] + String(size(variant).height - y);
}

export function fenOf(variant: VariantId, pieces: Piece[], setup: Setup = {}): string {
	const { width, height } = size(variant);
	const grid = Array.from({ length: height }, () => Array<string>(width).fill(''));
	for (const [letter, x, y] of pieces) grid[y][x] = letter;
	const placement = grid
		.map((row) => row.map((cell) => cell || '1').join('').replace(/1+/g, (gap) => String(gap.length)))
		.join('/');
	const hand = variant === 'shogi' ? `[${setup.hand ?? ''}]` : '';
	return `${placement}${hand} ${setup.side ?? 'w'} ${setup.castling ?? '-'} - 0 1`;
}

/** Runs `use` on a game, and always frees it afterwards. */
export function withGame<T>(variant: VariantId, fen: string | undefined, use: (game: Game) => T): T {
	const game = rules.newGame(variant, fen);
	try {
		return use(game);
	} finally {
		game.dispose();
	}
}

/** Every legal move in a position, as ffish writes it. */
export function movesIn(variant: VariantId, fen: string): string[] {
	return withGame(variant, fen, (game) => game.legalMoves().map((move) => move.uci));
}

export function sorted(cells: Cell[]): string[] {
	return [...new Set(cells.map(([x, y]) => `${x},${y}`))].sort();
}

/** Where the piece on x, y can go. Compare with `sorted([...])`. */
export function reach(
	variant: VariantId,
	pieces: Piece[],
	x: number,
	y: number,
	setup?: Setup
): string[] {
	return withGame(variant, fenOf(variant, pieces, setup), (game) => {
		expect(game.status().over, 'the position must still be in play').toBe(false);
		const cells: Cell[] = [];
		for (const move of game.legalMoves()) {
			if (move.kind !== 'move' || move.from !== square(variant, x, y)) continue;
			cells.push([files.indexOf(move.to[0]), size(variant).height - Number(move.to.slice(1))]);
		}
		return sorted(cells);
	});
}

export function statusOf(variant: VariantId, fen: string, moves = ''): Status {
	return withGame(variant, fen, (game) => {
		playAll(game, moves);
		return game.status();
	});
}

/** Plays moves separated by spaces. Every one must be legal. */
export function playAll(game: Game, moves: string): void {
	for (const move of moves.split(' ').filter(Boolean)) {
		expect(game.play(move), `${move} should be legal`).toBe(true);
	}
}

/** Goes round a loop of moves until the game ends. Returns how many moves that took. */
export function repeatUntilOver(game: Game, loop: string, limit = 40): number {
	const moves = loop.split(' ');
	let played = 0;
	while (!game.status().over && played < limit) {
		playAll(game, moves[played % moves.length]);
		played++;
	}
	return played;
}

export const straight: Cell[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
export const diagonal: Cell[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

/** Squares along lines from x, y to the edge of an empty board, or `steps` away. */
export function ray(variant: VariantId, x: number, y: number, directions: Cell[], steps = 9): Cell[] {
	const { width, height } = size(variant);
	const cells: Cell[] = [];
	for (const [dx, dy] of directions) {
		for (let n = 1; n <= steps; n++) {
			const a = x + dx * n;
			const b = y + dy * n;
			if (a < 0 || a >= width || b < 0 || b >= height) break;
			cells.push([a, b]);
		}
	}
	return cells;
}

export function row(y: number, from: number, to: number): Cell[] {
	return Array.from({ length: to - from + 1 }, (_, i): Cell => [from + i, y]);
}

export function column(x: number, from: number, to: number): Cell[] {
	return Array.from({ length: to - from + 1 }, (_, i): Cell => [x, from + i]);
}
