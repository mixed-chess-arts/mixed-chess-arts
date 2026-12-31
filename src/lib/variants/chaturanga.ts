import type { RulesPage } from './types.ts';

/**
 * The positions follow design/rules/chaturanga.js, with kings added where it left them out.
 * ffish writes the elephant as b and the minister as q.
 * chaturanga.test.ts checks with ffish that each one shows what the words say.
 */
export const chaturanga: RulesPage<'chaturanga'> = {
	videoId: 'eg90yzQbEQQ',
	cover: {
		fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1',
		marks: {}
	},
	groups: [
		{
			title: 'pieces',
			examples: [
				{ id: 'setup', fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1', marks: {} },
				{
					id: 'king',
					fen: 'k7/8/8/8/8/4K3/8/7R w - - 0 1',
					marks: { dots: ['d2', 'd3', 'd4', 'e2', 'e4', 'f2', 'f3', 'f4'] }
				},
				{
					id: 'rook',
					fen: 'k7/8/8/8/8/2R3n1/7K/8 w - - 0 1',
					marks: { dots: ['a3', 'b3', 'd3', 'e3', 'f3', 'c1', 'c2', 'c4', 'c5', 'c6', 'c7', 'c8'], rings: ['g3'] }
				},
				{
					id: 'horse',
					fen: '7k/8/8/2ppp3/2PNP3/2PPP3/8/7K w - - 0 1',
					marks: { dots: ['b3', 'b5', 'c2', 'c6', 'e2', 'e6', 'f3', 'f5'] }
				},
				{
					id: 'elephant',
					fen: '7k/8/8/8/3p1P2/4B3/8/7K w - - 0 1',
					marks: { dots: ['c1', 'c5', 'g1', 'g5'] }
				},
				{ id: 'minister', fen: '7k/8/8/8/8/3Q4/P7/7K w - - 0 1', marks: { dots: ['c2', 'c4', 'e2', 'e4'] } },
				{ id: 'soldier', fen: '7k/8/8/8/5p2/4P3/8/7K w - - 0 1', marks: { dots: ['e4'], rings: ['f4'] } },
				{ id: 'promotion', fen: '7k/2P5/8/8/8/8/8/7K w - - 0 1', marks: { dots: ['c8'] } }
			]
		},
		{
			title: 'endings',
			examples: [
				{
					id: 'checkmate',
					fen: '4k2R/R7/8/8/8/8/8/4K3 b - - 0 1',
					marks: { line: ['h8', 'e8'], crosses: ['d7', 'd8', 'e7', 'f7'] }
				},
				{ id: 'stalemate', fen: 'k7/2K5/1Q6/8/8/8/8/8 b - - 0 1', marks: { crosses: ['a7', 'b7', 'b8'] } },
				{ id: 'loneKing', fen: '8/5k2/8/2R5/8/8/6K1/8 b - - 0 1', marks: { rings: ['f7'] } },
				{ id: 'draws', fen: 'r7/5k2/8/8/8/8/2K5/7R w - - 0 1', marks: {} }
			]
		}
	]
};
