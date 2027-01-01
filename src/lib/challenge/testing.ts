/** A full game of each variant, for the tests here, in server/ and in e2e/. From ../rules/*.test.ts. Not used by the site. */
import type { Result, VariantId } from '#lib/rules/types.ts';

const mate: Result = { winner: 'white', reason: 'checkmate' };

export const games: Record<VariantId, { moves: string; result: Result }> = {
	chess: {
		moves:
			'e2e4 e7e5 g1f3 d7d6 d2d4 c8g4 d4e5 g4f3 d1f3 d6e5 f1c4 g8f6 f3b3 d8e7 b1c3 c7c6 c1g5 ' +
			'b7b5 c3b5 c6b5 c4b5 b8d7 e1c1 a8d8 d1d7 d8d7 h1d1 e7e6 b5d7 f6d7 b3b8 d7b8 d1d8',
		result: mate
	},
	antichess: {
		moves:
			'b1a3 a7a5 a3b5 b7b6 b5c7 d8c7 a2a3 c7h2 h1h2 c8b7 h2h7 b7g2 h7g7 g2f1 g7f7 f1e2 f7e7 f8e7 ' +
			'd1e2 e7a3 a1a3 h8h3 e2e8 h3a3 e8g8 a3b3 c2b3 b8c6 g8a8 c6d4 a8a5 d4b3 a5b6 b3d2 e1d2 d7d6 b6d6',
		result: { winner: 'black', reason: 'no-pieces' }
	},
	atomic: { moves: 'g1f3 a7a6 f3g5 a6a5 g5f7', result: { winner: 'white', reason: 'king-exploded' } },
	chaturanga: { moves: 'g1h3 h7h6 h3f4 c8e6 f4e6 g8f6 e6g7', result: mate },
	xiangqi: { moves: 'h3h5 h8h1 b3e3 b8b7 e3e7 a10a9 h5e5', result: mate },
	janggi: { moves: 'e2d3 e9e10 i1i2 d10d9 i2f2 e10d10 f2f10', result: mate },
	shogi: {
		moves: 'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 B@b4 d9e8 c3i9+ a7a6 L@h8 e7e6 i9h9 a9a8 N@c2 e8e7 h9f7 g6g5 b4e7 g9h8 G@d9',
		result: mate
	}
};
