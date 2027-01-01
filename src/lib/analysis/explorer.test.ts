import { describe, expect, it } from 'vitest';
import { variantIds, type VariantId } from '#lib/rules/index.ts';
import { rules, withGame } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { Explorer } from './explorer.svelte.ts';
import { emptyGame, readPasted } from './open.ts';

/** Whole games. They have shogi drops, janggi passes, atomic explosions, castling and promotions. */
const games: Record<VariantId, string> = {
	chess: 'e2e4 e7e5 f1c4 b8c6 g1f3 g8f6 e1g1 f6e4 d2d4 e5d4 f3d4 c6d4 d1d4 e4f6 d4e5',
	antichess: 'e2e3 b7b5 f1b5 c8a6 b5d7 d8d7 d1g4 d7d2 c1d2 a6f1 g4g7 f8g7 e1f1 g7b2',
	atomic: 'g1f3 a7a6 f3g5 a6a5 g5f7',
	chaturanga: 'g1h3 h7h6 h3f4 c8e6 f4e6 g8f6 e6g7',
	xiangqi: 'h3h5 h8h1 b3e3 b8b7 e3e7 a10a9 h5e5',
	janggi: 'e2e2 e9e10 i1i2 d10d9 i2f2 e10d10 a4a5 d10d10 e2e2',
	shogi: 'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 B@b4 h6h5 b4e7+'
};

function explore(variant: VariantId, moves: string, use: (explorer: Explorer) => void): void {
	const explorer = new Explorer(en, rules, moves ? readPasted(rules, moves, variant).record : emptyGame(variant));
	try {
		use(explorer);
	} finally {
		explorer.dispose();
	}
}

/** Every position of a game, straight from the rules. */
const positions = (variant: VariantId, moves: readonly string[]) =>
	withGame(variant, undefined, (game) => [game.fen(), ...moves.map((move) => (expect(game.play(move), move).toBe(true), game.fen()))]);

describe('looking through a game', () => {
	it.each(variantIds)('%s: every position matches, forwards, backwards and after trying other moves', (variant) => {
		explore(variant, games[variant], (explorer) => {
			const moves = games[variant].split(' ');
			expect(explorer.moves).toEqual(moves);
			const right = positions(variant, moves);
			const check = (n: number) => {
				explorer.go(n);
				expect([explorer.at, explorer.now.fen]).toEqual([n, right[n]]);
			};
			for (let n = moves.length; n >= 0; n--) check(n);
			for (let n = 0; n <= moves.length; n++) check(n);

			// From each position, play the last legal move that is not the game's, then come back.
			for (let n = 0; n < moves.length; n++) {
				check(n);
				const other = explorer.now.moves.findLast(({ uci }) => uci !== moves[n])?.uci;
				if (!other) continue;
				expect(explorer.play(other)).toBe(true);
				expect([explorer.branch, explorer.at, explorer.game]).toEqual([n, n + 1, moves]);
				expect(explorer.now.fen).toBe(positions(variant, [...moves.slice(0, n), other])[n + 1]);
				explorer.back();
				expect([explorer.branch, explorer.at, explorer.moves, explorer.now.fen]).toEqual([null, n, moves, right[n]]);
			}
			for (let n = moves.length; n >= 0; n--) check(n);
		});
	});

	it('keeps the game when the other moves go on, and goes back to where they left it', () =>
		explore('chess', games.chess, (explorer) => {
			explorer.go(2);
			for (const move of ['g1f3', 'b8c6', 'd2d4']) explorer.play(move);
			expect([explorer.branch, explorer.at]).toEqual([2, 5]);
			explorer.go(1);
			explorer.back();
			expect([explorer.at, explorer.moves.join(' ')]).toEqual([1, games.chess]);
		}));

	it('can play on after the end, as another line', () =>
		explore('chess', 'e2e4 e7e5', (explorer) => {
			explorer.play('g1f3');
			expect([explorer.branch, explorer.game.length]).toEqual([2, 2]);
			explorer.back();
			expect(explorer.moves).toEqual(['e2e4', 'e7e5']);
		}));

	it('names the moves on show, and leaves a pass for the page to name', () => {
		explore('chess', games.chess, (explorer) => expect(explorer.names.slice(0, 7)).toEqual(['e4', 'e5', 'Bc4', 'Nc6', 'Nf3', 'Nf6', 'O-O']));
		explore('janggi', games.janggi, (explorer) => expect(explorer.names.slice(0, 2)).toEqual([null, 'Ke10']));
	});
});

describe('starting from an empty board', () => {
	it('the moves you play become the game, and trying others keeps them', () =>
		explore('chess', '', (explorer) => {
			for (const move of ['e2e4', 'e7e5', 'g1f3']) explorer.play(move);
			expect([explorer.branch, explorer.game]).toEqual([null, ['e2e4', 'e7e5', 'g1f3']]);
			explorer.go(1);
			explorer.play('c7c5');
			expect([explorer.branch, explorer.game.length]).toEqual([1, 3]);
			explorer.back();
			expect(explorer.moves).toHaveLength(3);
		}));
});

describe('following a line from the engine', () => {
	it('plays its first move, holds the rest ready, and never becomes part of the game', () =>
		explore('chess', '', (explorer) => {
			explorer.play('e2e4');
			explorer.follow(['e7e5', 'g1f3', 'b8c6']);
			expect([explorer.at, explorer.moves.length, explorer.branch, explorer.game]).toEqual([2, 4, 1, ['e2e4']]);
			explorer.go(4);
			expect(explorer.now.lastMove?.uci).toBe('b8c6');
			explorer.back();
			expect([explorer.at, explorer.moves]).toEqual([1, ['e2e4']]);
		}));

	it('stays in the game if the line is what was played', () =>
		explore('chess', games.chess, (explorer) => {
			explorer.go(0);
			explorer.follow(['e2e4', 'e7e5']);
			expect([explorer.at, explorer.branch]).toEqual([1, null]);
		}));
});
