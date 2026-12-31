import type { RulesPage } from './types.ts';

/**
 * The positions follow design/rules/chess.js, with kings added where it left them out.
 * chess.test.ts checks with ffish that each one shows what the words say.
 */
export const chess: RulesPage<'chess'> = {
	videoId: 'PS3HObuszII',
	cover: {
		fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
		marks: {}
	},
	groups: [
		{
			title: 'pieces',
			examples: [
				{ id: 'setup', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', marks: {} },
				{
					id: 'rook',
					fen: 'k7/8/8/8/8/2R3n1/7K/8 w - - 0 1',
					marks: { dots: ['a3', 'b3', 'd3', 'e3', 'f3', 'c1', 'c2', 'c4', 'c5', 'c6', 'c7', 'c8'], rings: ['g3'] }
				},
				{
					id: 'bishop',
					fen: '6k1/8/8/8/8/3B4/P7/7K w - - 0 1',
					marks: { dots: ['b1', 'c2', 'e4', 'f5', 'g6', 'h7', 'f1', 'e2', 'c4', 'b5', 'a6'] }
				},
				{
					id: 'queen',
					fen: '5k2/8/8/8/3Q4/8/7K/8 w - - 0 1',
					marks: {
						dots: [
							...['a4', 'b4', 'c4', 'e4', 'f4', 'g4', 'h4', 'd1', 'd2', 'd3', 'd5', 'd6', 'd7', 'd8'],
							...['a1', 'b2', 'c3', 'e5', 'f6', 'g7', 'h8', 'a7', 'b6', 'c5', 'e3', 'f2', 'g1']
						]
					}
				},
				{
					id: 'knight',
					fen: '7k/8/8/2ppp3/2PNP3/2PPP3/8/7K w - - 0 1',
					marks: { dots: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'] }
				},
				{
					id: 'king',
					fen: '7k/3r4/8/8/8/8/4K3/8 w - - 0 1',
					marks: { dots: ['e1', 'e3', 'f1', 'f2', 'f3'], crosses: ['d1', 'd2', 'd3'] }
				},
				{ id: 'pawn', fen: '7k/8/8/8/8/8/4P3/7K w - - 0 1', marks: { dots: ['e3', 'e4'] } },
				{ id: 'pawnCapture', fen: '7k/8/8/4np2/4P3/8/8/7K w - - 0 1', marks: { rings: ['f5'], crosses: ['e5'] } }
			]
		},
		{
			title: 'special',
			examples: [
				{ id: 'promotion', fen: 'k7/5P2/8/8/8/8/8/7K w - - 0 1', marks: { dots: ['f8'] } },
				{ id: 'castling', fen: '4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1', marks: { dots: ['c1', 'g1'] } },
				{
					id: 'noCastling',
					fen: '2k5/5r2/8/8/8/8/8/4K2R w K - 0 1',
					marks: { line: ['f7', 'f1'], crosses: ['f1'] }
				},
				{ id: 'enPassant', fen: '7k/8/8/3pP3/8/8/8/7K w - d6 0 2', marks: { dots: ['d6'], rings: ['d5'] } }
			]
		},
		{
			title: 'endings',
			examples: [
				{
					id: 'check',
					fen: 'k7/4r2R/8/8/8/2B5/8/4K3 w - - 0 1',
					marks: { line: ['e7', 'e1'], dots: ['d1', 'd2', 'e5', 'f1', 'f2'], rings: ['e7'] }
				},
				{
					id: 'checkmate',
					fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1',
					marks: { line: ['d8', 'g8'], crosses: ['f8', 'h8'] }
				},
				{ id: 'stalemate', fen: '7k/8/6Q1/8/8/8/8/1K6 b - - 0 1', marks: { crosses: ['g7', 'g8', 'h7'] } },
				{ id: 'draws', fen: '8/5k2/8/8/8/8/2KB4/8 w - - 0 1', marks: {} }
			]
		}
	]
};
