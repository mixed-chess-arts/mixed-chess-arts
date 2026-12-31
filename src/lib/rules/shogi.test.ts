import { describe, expect, it } from 'vitest';
import * as t from './testing.ts';
import type { Piece } from './testing.ts';

const v = 'shogi';
const kings: Piece[] = [['k', 0, 0], ['K', 8, 8]];

describe('shogi pieces', () => {
	it('king', () => {
		expect(t.reach(v, [['K', 4, 6], ['k', 0, 0]], 4, 6)).toEqual(
			t.sorted(t.ray(v, 4, 6, [...t.straight, ...t.diagonal], 1))
		);
	});
	it('rook', () => {
		expect(t.reach(v, [...kings, ['R', 2, 5], ['s', 6, 5]], 2, 5)).toEqual(
			t.sorted([...t.row(5, 0, 1), ...t.row(5, 3, 6), ...t.column(2, 0, 4), ...t.column(2, 6, 8)])
		);
	});
	it('bishop', () => {
		expect(t.reach(v, [...kings, ['B', 4, 5]], 4, 5)).toEqual(t.sorted(t.ray(v, 4, 5, t.diagonal)));
	});
	it('gold and silver', () => {
		expect(t.reach(v, [...kings, ['G', 4, 6]], 4, 6)).toEqual(
			t.sorted([[3, 5], [4, 5], [5, 5], [3, 6], [5, 6], [4, 7]])
		);
		expect(t.reach(v, [...kings, ['S', 4, 6]], 4, 6)).toEqual(
			t.sorted([[3, 5], [4, 5], [5, 5], [3, 7], [5, 7]])
		);
	});
	it('knight, lance and pawn only go forward', () => {
		expect(t.reach(v, [...kings, ['N', 4, 6]], 4, 6)).toEqual(t.sorted([[3, 4], [5, 4]]));
		expect(t.reach(v, [...kings, ['L', 4, 7]], 4, 7)).toEqual(t.sorted(t.column(4, 0, 6)));
		expect(t.reach(v, [...kings, ['P', 4, 5], ['p', 4, 4]], 4, 5)).toEqual(t.sorted([[4, 4]]));
	});
	it('promoted silver moves like a gold', () => {
		expect(t.reach(v, [...kings, ['+S', 3, 2]], 3, 2)).toEqual(
			t.sorted([[2, 1], [3, 1], [4, 1], [2, 2], [4, 2], [3, 3]])
		);
	});
	it('dragon and dragon horse', () => {
		expect(t.reach(v, [...kings, ['+R', 4, 4]], 4, 4)).toEqual(
			t.sorted([...t.ray(v, 4, 4, t.straight), ...t.ray(v, 4, 4, t.diagonal, 1)])
		);
		expect(t.reach(v, [['k', 1, 0], ['K', 7, 8], ['+B', 4, 4]], 4, 4)).toEqual(
			t.sorted([...t.ray(v, 4, 4, t.diagonal), ...t.ray(v, 4, 4, t.straight, 1)])
		);
	});
});

describe('shogi promotion', () => {
	it('is a choice when a silver enters the zone', () => {
		const moves = t.movesIn(v, t.fenOf(v, [...kings, ['S', 3, 3]]));
		expect(moves).toEqual(expect.arrayContaining(['d6d7', 'd6d7+']));
	});
	it('is forced when a pawn could never move again', () => {
		const moves = t.movesIn(v, t.fenOf(v, [...kings, ['P', 4, 1]]));
		expect(moves.filter((m) => m.startsWith('e8'))).toEqual(['e8e9+']);
	});
});

describe('shogi drops', () => {
	it('a captured piece joins your hand, unpromoted, and can be dropped', () => {
		t.withGame(v, t.fenOf(v, [...kings, ['R', 6, 6], ['+s', 6, 3]]), (game) => {
			t.playAll(game, 'g3g6');
			expect(game.hands()).toEqual({ white: ['s'], black: [] });
			t.playAll(game, 'a9a8');
			expect(game.legalMoves()).toContainEqual({ kind: 'drop', uci: 'S@e5', piece: 's', to: 'e5' });
			t.playAll(game, 'S@e5');
			expect(game.hands()).toEqual({ white: [], black: [] });
		});
	});
	it('no second unpromoted pawn in a column, and none on the last row', () => {
		const drops = t.movesIn(v, t.fenOf(v, [...kings, ['P', 2, 6]], { hand: 'P' })).filter((m) => m.startsWith('P@'));
		expect(drops).toContain('P@g5');
		expect(drops.filter((m) => m.startsWith('P@c'))).toEqual([]);
		expect(drops.filter((m) => m.endsWith('9'))).toEqual([]);
	});
	it('the pawn drop limit applies to Black too', () => {
		const net: Piece[] = [['K', 4, 8], ['L', 3, 8], ['L', 5, 8], ['g', 4, 6], ['k', 0, 0]];
		const drops = t.movesIn(v, t.fenOf(v, net, { side: 'b', hand: 'p' }));
		expect(drops).toContain('P@e5');
		expect(drops).not.toContain('P@e2');
	});
	it('a pawn drop that is only check is fine', () => {
		expect(t.movesIn(v, t.fenOf(v, [['k', 4, 0], ['K', 8, 8]], { hand: 'P' }))).toContain('P@e8');
	});
	it('a pawn drop may not give checkmate, but another piece may', () => {
		const net: Piece[] = [['k', 4, 0], ['l', 3, 0], ['l', 5, 0], ['G', 4, 2], ['K', 8, 8]];
		const drops = t.movesIn(v, t.fenOf(v, net, { hand: 'PS' }));
		expect(drops).not.toContain('P@e8');
		expect(drops).toContain('S@e8');
		t.withGame(v, t.fenOf(v, net, { hand: 'P' }), (game) => {
			const before = game.fen();
			expect(game.play('P@e8')).toBe(false);
			expect(game.fen()).toBe(before);
			expect(game.play('P@e5')).toBe(true);
		});
		// The same pawn on the board really is mate, so the drop is refused for that reason.
		expect(t.statusOf(v, t.fenOf(v, [...net, ['P', 4, 1]], { side: 'b' }))).toMatchObject({ reason: 'checkmate' });
		const goldDrop: Piece[] = [['k', 4, 0], ['P', 4, 2], ['K', 8, 8]];
		expect(t.statusOf(v, t.fenOf(v, goldDrop, { hand: 'G' }), 'G@e8')).toMatchObject({
			winner: 'white', reason: 'checkmate'
		});
	});
});

describe('shogi endings', () => {
	it('a full game, with drops and promotions', () => {
		const moves =
			'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 B@b4 d9e8 c3i9+ a7a6 L@h8 e7e6 i9h9 a9a8 N@c2 e8e7 h9f7 g6g5 b4e7 g9h8 G@d9';
		t.withGame(v, undefined, (game) => {
			t.playAll(game, moves);
			expect(game.status()).toEqual({ over: true, winner: 'white', reason: 'checkmate', check: true });
		});
	});
	it('the same position four times is a draw, not three', () => {
		t.withGame(v, t.fenOf(v, kings), (game) => {
			expect(t.repeatUntilOver(game, 'i1i2 a9a8 i2i1 a8a9')).toBe(12);
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
	});
	it('checking for ever loses', () => {
		t.withGame(v, t.fenOf(v, [['k', 4, 0], ['R', 8, 4], ['K', 4, 8]]), (game) => {
			t.playAll(game, 'i5i9 e9e8');
			t.repeatUntilOver(game, 'i9i8 e8e9 i8i9 e9e8');
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
	});
});
