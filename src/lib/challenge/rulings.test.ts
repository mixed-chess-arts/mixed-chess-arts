/**
 * What ffish says when a game goes round in circles or the janggi kings face each other. The game server
 * ends games on these rulings, so they are written down here. ../rules/*.test.ts covers every other ending.
 */
import { describe, expect, it } from 'vitest';
import type { Side, VariantId } from '#lib/rules/index.ts';
import * as t from '#lib/rules/testing.ts';
import type { Piece } from '#lib/rules/testing.ts';

describe('going back and forth from the first move', () => {
	const knights = 'g1f3 g8f6 f3g1 f6g8';
	const rooks = 'a1a2 a10a9 a2a1 a9a10';
	const cases: [VariantId, loop: string, moves: number, winner: Side | null][] = [
		['chess', knights, 8, null],
		['antichess', knights, 8, null],
		['atomic', knights, 8, null],
		['chaturanga', knights, 8, null],
		['xiangqi', rooks, 8, null],
		['shogi', 'h2g2 b8c8 g2h2 c8b8', 12, null],
		// Points decide, and Black has 1.5 extra for moving second.
		['janggi', rooks, 8, 'black']
	];
	it.each(cases)('%s', (variant, loop, moves, winner) => {
		t.withGame(variant, undefined, (game) => {
			expect(t.repeatUntilOver(game, loop)).toBe(moves);
			expect(game.status()).toMatchObject({ over: true, winner, reason: 'repetition' });
		});
	});
});

describe('xiangqi', () => {
	it('chasing the same unprotected piece for ever loses', () => {
		const pieces: Piece[] = [['k', 4, 0], ['R', 8, 5], ['K', 3, 9], ['c', 0, 3]];
		t.withGame('xiangqi', t.fenOf('xiangqi', pieces), (game) => {
			t.playAll(game, 'i5i7');
			t.repeatUntilOver(game, 'a7a6 i7i6 a6a7 i6i7');
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
	});
});

describe('janggi', () => {
	it('checking for ever loses, even for the side ahead on points', () => {
		const pieces: Piece[] = [['k', 4, 0], ['R', 8, 5], ['K', 3, 9]];
		t.withGame('janggi', t.fenOf('janggi', pieces), (game) => {
			t.playAll(game, 'i5i10 e10e9');
			t.repeatUntilOver(game, 'i10i9 e9e10 i9i10 e10e9');
			expect(game.points()).toEqual({ white: 13, black: 1.5 });
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
	});

	it('when the kings face, you must break it or pass, and passing ends the game on points', () => {
		t.withGame('janggi', undefined, (game) => {
			t.playAll(game, 'e4d4 e7d7');
			expect(game.status()).toMatchObject({ over: false, turn: 'white' });
			expect(game.facingKings()).toBe(true);
			expect(game.legalMoves().map((move) => move.uci).sort()).toEqual(['c1e4', 'd4e4', 'e2d2', 'e2d3', 'e2e2', 'e2f2', 'e2f3', 'g1e4']);
			t.playAll(game, 'e2e2');
			expect(game.status()).toMatchObject({ over: true, winner: 'black', reason: 'facing-kings' });
		});
	});

	it('if both pass on their first turn, the game is over and Black wins', () => {
		t.withGame('janggi', undefined, (game) => {
			t.playAll(game, 'e2e2 e9e9');
			expect(game.status()).toMatchObject({ over: true, winner: 'black', reason: 'both-passed' });
		});
	});
});
