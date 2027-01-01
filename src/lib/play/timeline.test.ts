import { describe, expect, it } from 'vitest';
import { openRecord } from '#lib/games/record.ts';
import { janggiStart, variantIds, type VariantId } from '#lib/rules/index.ts';
import { rules, withGame } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { Timeline } from './timeline.svelte.ts';

/** Runs `use` on a timeline of these moves, and always frees it afterwards. */
function withTimeline(variant: VariantId, moves: string, use: (timeline: Timeline) => void, start?: string): void {
	const person = { kind: 'person' } as const;
	const record = { variant, start, moves: moves.split(' ').filter(Boolean), result: null, players: { white: person, black: person }, from: 'analysis' } as const;
	// These games may have ended, so let the record say how.
	const result = withGame(variant, start, (game) => {
		for (const move of record.moves) expect(game.play(move), move).toBe(true);
		const status = game.status();
		return status.over ? { winner: status.winner, reason: status.reason } : null;
	});
	const timeline = new Timeline(en, openRecord(rules, { ...record, moves: [...record.moves], result }));
	try {
		use(timeline);
	} finally {
		timeline.dispose();
	}
}

const games: Record<VariantId, string> = {
	chess: 'e2e4 e7e5 g1f3 g8f6 f1c4 f8c5 e1g1 c5f2',
	antichess: 'b1a3 a7a5 a3b5 b7b6 b5c7 d8c7',
	atomic: 'g1f3 a7a6 f3g5 a6a5 g5f7',
	chaturanga: 'g1h3 h7h6 h3f4 c8e6 f4e6 g8f6 e6g7',
	xiangqi: 'h3h5 h8h1 b3e3 b8b7 e3e7 a10a9 h5e5',
	janggi: 'e2e2 e9e10 i1i2 d10d9 i2f2 e10d10',
	shogi: 'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 B@b4'
};

describe('stepping through a game', () => {
	it.each(variantIds)('%s: each position is the same forwards, backwards and in jumps', (variant) => {
		const moves = games[variant].split(' ');
		const positions = withGame(variant, undefined, (game) => [game.fen(), ...moves.map((move) => (game.play(move), game.fen()))]);
		withTimeline(variant, games[variant], (timeline) => {
			expect(timeline.at).toBe(moves.length);
			const last = timeline.now;
			for (let n = moves.length; n >= 0; n--) {
				timeline.go(n);
				expect([timeline.at, timeline.now.fen, timeline.now.lastMove?.uci]).toEqual([n, positions[n], moves[n - 1]]);
			}
			expect(timeline.now.news).toBe('');
			for (let n = 0; n <= moves.length; n++) {
				timeline.go(n);
				expect(timeline.now.fen).toBe(positions[n]);
			}
			for (const n of [2, moves.length, 0, 3]) {
				timeline.go(n);
				expect(timeline.now.fen).toBe(positions[n]);
			}
			timeline.go(-5);
			expect(timeline.at).toBe(0);
			timeline.go(999);
			expect(timeline.now).toEqual({ ...last, blast: null });
			expect(timeline.moves).toEqual(moves);
		});
	});

	it('shows an explosion only when stepping onto it', () =>
		withTimeline('atomic', games.atomic, (timeline) => {
			expect(timeline.now.blast).toBe(null);
			timeline.go(4);
			timeline.go(5);
			expect(timeline.now.blast?.centre).toBe('f7');
			expect(timeline.now.status).toMatchObject({ over: true, winner: 'white' });
			timeline.go(0);
			timeline.go(5);
			expect(timeline.now.blast).toBe(null);
		}));

	it('plays on from any point, and refuses what is not legal there', () =>
		withTimeline('chess', games.chess, (timeline) => {
			timeline.go(1);
			expect(timeline.play('e2e4')).toBe(false);
			expect(timeline.moves).toHaveLength(8);
			// The move that was played anyway only steps forward.
			expect(timeline.play('e7e5')).toBe(true);
			expect([timeline.at, timeline.moves.length]).toEqual([2, 8]);
			expect(timeline.play('d2d4')).toBe(true);
			expect([timeline.at, timeline.moves]).toEqual([3, ['e2e4', 'e7e5', 'd2d4']]);
			expect(timeline.now.news).toBe('White pawn, d2 to d4.');
		}));

	it('works from a janggi setup the players chose', () => {
		const start = janggiStart({ white: { a: true, i: false }, black: { a: false, i: false } });
		withTimeline('janggi', 'a4a5 a7a6', (timeline) => {
			timeline.go(0);
			expect(timeline.now.fen).toBe(start);
		}, start);
	});
});
