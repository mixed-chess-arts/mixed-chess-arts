import type { RulesPage } from './types.ts';

const palace: [string, string] = ['d1', 'f3'];

/**
 * The positions follow design/rules/xiangqi.js, with kings added where it left them out.
 * xiangqi.test.ts checks with ffish that each one shows what the words say.
 */
export const xiangqi: RulesPage<'xiangqi'> = {
	videoId: 'qcFH-f9Llu4',
	cover: { fen: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1', marks: {} },
	groups: [
		{
			title: 'board',
			examples: [
				{ id: 'setup', fen: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w - - 0 1', marks: {} },
				{
					id: 'palace',
					fen: '3ak4/4a4/9/9/9/9/9/9/4A4/3AK4 w - - 0 1',
					marks: { boxes: [palace, ['d8', 'f10']] }
				}
			]
		},
		{
			title: 'pieces',
			examples: [
				{
					id: 'king',
					fen: '4k4/9/9/4p4/9/9/9/9/4K4/9 w - - 0 1',
					marks: { boxes: [palace], dots: ['d2', 'e1', 'e3', 'f2'] }
				},
				{
					id: 'guard',
					fen: '4k4/9/9/9/9/9/P8/9/3KA4/9 w - - 0 1',
					marks: { boxes: [palace], dots: ['d1', 'd3', 'f1', 'f3'] }
				},
				{ id: 'elephant', fen: '4k4/9/9/9/9/9/P8/4B4/9/3K5 w - - 0 1', marks: { dots: ['c1', 'c5', 'g1', 'g5'] } },
				{
					id: 'elephantBlocked',
					fen: '4k4/9/9/9/9/9/P4p3/4B4/9/3K5 w - - 0 1',
					marks: { dots: ['c1', 'c5', 'g1'], crosses: ['g5'] }
				},
				{
					id: 'horse',
					fen: '5k3/9/9/9/9/9/4N4/9/9/3K5 w - - 0 1',
					marks: { dots: ['c3', 'c5', 'd2', 'd6', 'f2', 'f6', 'g3', 'g5'] }
				},
				{
					id: 'horseBlocked',
					fen: '5k3/9/9/9/9/4P4/4N4/9/9/3K5 w - - 0 1',
					marks: { dots: ['c3', 'c5', 'd2', 'f2', 'g3', 'g5'], crosses: ['d6', 'f6'] }
				},
				{
					id: 'rook',
					fen: '4k4/9/9/9/9/9/2R4n1/9/9/5K3 w - - 0 1',
					marks: {
						dots: [
							...['a4', 'b4', 'd4', 'e4', 'f4', 'g4'],
							...['c1', 'c2', 'c3', 'c5', 'c6', 'c7', 'c8', 'c9', 'c10']
						],
						rings: ['h4']
					}
				},
				{
					id: 'cannon',
					fen: '4k4/9/9/9/9/9/P8/7C1/9/5K3 w - - 0 1',
					marks: {
						dots: [
							...['a3', 'b3', 'c3', 'd3', 'e3', 'f3', 'g3', 'i3'],
							...['h1', 'h2', 'h4', 'h5', 'h6', 'h7', 'h8', 'h9', 'h10']
						]
					}
				},
				{
					id: 'cannonCapture',
					fen: '4k2nr/9/7c1/9/9/9/9/7C1/9/5K3 w - - 0 1',
					marks: { line: ['h3', 'h10'], rings: ['h10'] }
				},
				{ id: 'soldier', fen: '5k3/9/9/9/9/9/4P4/9/9/3K5 w - - 0 1', marks: { dots: ['e5'] } },
				{ id: 'soldierCrossed', fen: '5k3/9/9/9/4P4/9/9/9/9/3K5 w - - 0 1', marks: { dots: ['d6', 'e7', 'f6'] } }
			]
		},
		{
			title: 'limits',
			examples: [
				{
					id: 'facingKings',
					fen: '4k4/9/9/9/9/4N4/9/9/9/4K4 w - - 0 1',
					marks: { line: ['e1', 'e10'], crosses: ['c4', 'c6', 'd3', 'd7', 'f3', 'f7', 'g4', 'g6'] }
				},
				{
					id: 'endlessChecks',
					fen: '4k3R/9/9/9/9/9/9/9/9/3K5 b - - 0 1',
					marks: { line: ['i10', 'e10'], dots: ['e9'] }
				}
			]
		},
		{
			title: 'endings',
			examples: [
				{
					id: 'checkmate',
					fen: '4k3R/R8/9/9/9/9/9/9/9/3K5 b - - 0 1',
					marks: { line: ['i10', 'e10'], crosses: ['d10', 'e9', 'f10'] }
				},
				{
					id: 'stalemate',
					fen: '3k5/9/3P5/9/9/9/9/9/9/4K4 b - - 0 1',
					marks: { line: ['e1', 'e10'], crosses: ['d9', 'e10'] }
				},
				{ id: 'draws', fen: 'r3k4/9/9/9/9/9/9/9/9/3K4R w - - 0 1', marks: {} }
			]
		}
	]
};
