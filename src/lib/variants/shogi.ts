import type { RulesPage } from './types.ts';

const start = 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL[] w - - 0 1';
const zone: [string, string] = ['a7', 'i9'];

/**
 * The positions follow design/rules/shogi.js, with kings added where it left them out.
 * shogi.test.ts checks with ffish that each one shows what the words say.
 */
export const shogi: RulesPage<'shogi'> = {
	videoId: 'E-0SfI_NfUE',
	cover: { fen: start, marks: {} },
	groups: [
		{
			title: 'board',
			examples: [
				{ id: 'setup', fen: start, marks: {} },
				{ id: 'direction', fen: '4k4/9/3sgs3/9/9/9/3SGS3/9/4K4[] w - - 0 1', marks: {} }
			]
		},
		{
			title: 'pieces',
			examples: [
				{
					id: 'king',
					fen: 'k8/9/9/9/9/9/4K4/9/9[] w - - 0 1',
					marks: { dots: ['d2', 'd3', 'd4', 'e2', 'e4', 'f2', 'f3', 'f4'] }
				},
				{
					id: 'rook',
					fen: 'k8/9/9/9/9/2R3s2/9/9/8K[] w - - 0 1',
					marks: {
						dots: ['a4', 'b4', 'd4', 'e4', 'f4', 'c1', 'c2', 'c3', 'c5', 'c6', 'c7', 'c8', 'c9'],
						rings: ['g4']
					}
				},
				{
					id: 'bishop',
					fen: 'k8/9/9/9/9/4B4/9/9/8K[] w - - 0 1',
					marks: { dots: ['a8', 'b7', 'c6', 'd5', 'f5', 'g6', 'h7', 'i8', 'b1', 'c2', 'd3', 'f3', 'g2', 'h1'] }
				},
				{
					id: 'gold',
					fen: 'k8/9/9/9/9/4G4/9/9/8K[] w - - 0 1',
					marks: { dots: ['d4', 'd5', 'e3', 'e5', 'f4', 'f5'] }
				},
				{
					id: 'silver',
					fen: 'k8/9/9/9/9/4S4/9/9/8K[] w - - 0 1',
					marks: { dots: ['d3', 'd5', 'e5', 'f3', 'f5'] }
				},
				{ id: 'knight', fen: 'k8/9/9/9/9/4P4/4N4/9/8K[] w - - 0 1', marks: { dots: ['d5', 'f5'] } },
				{
					id: 'lance',
					fen: 'k8/9/9/9/9/9/9/4L4/8K[] w - - 0 1',
					marks: { dots: ['e3', 'e4', 'e5', 'e6', 'e7', 'e8', 'e9'] }
				},
				{ id: 'pawn', fen: 'k8/9/9/9/4p4/4P4/9/9/8K[] w - - 0 1', marks: { rings: ['e5'] } }
			]
		},
		{
			title: 'promotion',
			examples: [
				{
					id: 'zone',
					fen: 'k8/9/9/4S4/9/9/9/9/8K[] w - - 0 1',
					marks: { boxes: [zone], dots: ['d5', 'd7', 'e7', 'f5', 'f7'] }
				},
				{ id: 'forced', fen: 'k8/4P4/9/9/9/9/9/9/8K[] w - - 0 1', marks: { boxes: [zone], dots: ['e9'] } },
				{
					id: 'becomesGold',
					fen: 'k8/9/9/9/4+S4/9/9/9/8K[] w - - 0 1',
					marks: { dots: ['d5', 'd6', 'e4', 'e6', 'f5', 'f6'] }
				},
				{
					id: 'dragon',
					fen: 'k8/9/9/9/4+R4/9/9/9/8K[] w - - 0 1',
					marks: {
						dots: [
							...['a5', 'b5', 'c5', 'd5', 'f5', 'g5', 'h5', 'i5'],
							...['e1', 'e2', 'e3', 'e4', 'e6', 'e7', 'e8', 'e9'],
							...['d4', 'd6', 'f4', 'f6']
						]
					}
				},
				{
					id: 'dragonHorse',
					fen: '1k7/9/9/9/4+B4/9/9/9/7K1[] w - - 0 1',
					marks: {
						dots: [
							...['a1', 'b2', 'c3', 'd4', 'f6', 'g7', 'h8', 'i9'],
							...['a9', 'b8', 'c7', 'd6', 'f4', 'g3', 'h2', 'i1'],
							...['d5', 'e4', 'e6', 'f5']
						]
					}
				}
			]
		},
		{
			title: 'drops',
			examples: [
				{ id: 'capture', fen: '4k4/9/9/6s2/9/9/6R2/9/8K[P] w - - 0 1', marks: { line: ['g3', 'g6'], rings: ['g6'] } },
				{ id: 'drop', fen: '4k4/9/9/6R2/9/9/9/9/8K[PS] w - - 0 1', marks: { dots: ['d7'] } },
				{
					id: 'twoPawns',
					fen: '4k4/9/9/9/9/9/2P6/9/8K[P] w - - 0 1',
					marks: { crosses: ['c1', 'c2', 'c4', 'c5', 'c6', 'c7', 'c8', 'c9'] }
				},
				{
					id: 'stuck',
					fen: '4k4/9/9/9/9/9/9/9/8K[NLP] w - - 0 1',
					marks: { crosses: ['a9', 'b9', 'c9', 'd9', 'f9', 'g9', 'h9', 'i9'] }
				},
				{ id: 'pawnMate', fen: '3lkl3/9/4G4/9/9/9/9/9/8K[P] w - - 0 1', marks: { crosses: ['e8'] } }
			]
		},
		{
			title: 'endings',
			examples: [
				{
					id: 'checkmate',
					fen: '4k4/4G4/4P4/9/9/9/9/9/8K[] b - - 0 1',
					marks: { crosses: ['d8', 'd9', 'f8', 'f9'] }
				},
				{ id: 'noMoves', fen: 'k8/2G6/1G7/9/9/9/9/9/8K[] b - - 0 1', marks: { crosses: ['a8', 'b8', 'b9'] } },
				{
					id: 'repetition',
					fen: '4k3R/9/9/9/9/9/9/9/4K4[] b - - 0 1',
					marks: { line: ['i9', 'e9'], dots: ['d8', 'e8', 'f8'] }
				}
			]
		}
	]
};
