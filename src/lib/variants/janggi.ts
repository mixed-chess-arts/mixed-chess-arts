import type { RulesPage } from './types.ts';

const start = 'rnba1abnr/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4K4/RNBA1ABNR w - - 0 1';
const palace: [string, string] = ['d1', 'f3'];
const enemyPalace: [string, string] = ['d8', 'f10'];

/**
 * The positions follow design/rules/janggi.js, with kings added where it left them out.
 * janggi.test.ts checks with ffish that each one shows what the words say.
 */
export const janggi: RulesPage<'janggi'> = {
	videoId: 'PS_ATmOBLMA',
	cover: { fen: start, marks: {} },
	groups: [
		{
			title: 'board',
			examples: [
				{ id: 'setup', fen: start, marks: {} },
				{ id: 'palace', fen: '3a1a3/4k4/9/9/9/9/9/9/4K4/3A1A3 w - - 0 1', marks: { boxes: [palace, enemyPalace] } },
				{
					id: 'chooseSetup',
					fen: 'rnba1abnr/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4K4/RBNA1ABNR w - - 0 1',
					marks: { rings: ['b1', 'c1'] }
				}
			]
		},
		{
			title: 'pieces',
			examples: [
				{
					id: 'king',
					fen: '3k5/9/9/9/9/9/P8/9/4K4/9 w - - 0 1',
					marks: { boxes: [palace], dots: ['d1', 'd2', 'd3', 'e1', 'e3', 'f1', 'f2', 'f3'] }
				},
				{
					id: 'guard',
					fen: '5k3/9/9/9/9/9/P8/3A5/9/4K4 w - - 0 1',
					marks: { boxes: [palace], dots: ['d2', 'e2', 'e3'] }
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
					id: 'rookPalace',
					fen: '4ka3/9/3R5/9/9/9/9/9/9/5K3 w - - 0 1',
					marks: { boxes: [enemyPalace], line: ['d8', 'f10'], rings: ['f10'] }
				},
				{
					id: 'horse',
					fen: '3k5/9/9/9/9/9/P3N4/9/9/5K3 w - - 0 1',
					marks: { dots: ['c3', 'c5', 'd2', 'd6', 'f2', 'f6', 'g3', 'g5'] }
				},
				{
					id: 'horseBlocked',
					fen: '3k5/9/9/9/9/4P4/4N4/9/9/5K3 w - - 0 1',
					marks: { dots: ['c3', 'c5', 'd2', 'f2', 'g3', 'g5'], crosses: ['d6', 'f6'] }
				},
				{
					id: 'elephant',
					fen: '3k5/9/9/9/9/9/P3B4/9/9/5K3 w - - 0 1',
					marks: { dots: ['b2', 'b6', 'c1', 'c7', 'g1', 'g7', 'h2', 'h6'] }
				},
				{
					id: 'elephantBlocked',
					fen: '3k5/9/9/9/5p3/9/P3B4/9/9/5K3 w - - 0 1',
					marks: { dots: ['b2', 'b6', 'c1', 'c7', 'g1', 'h2', 'h6'], crosses: ['g7'] }
				},
				{
					id: 'cannon',
					fen: '3k5/9/2n6/9/9/9/2P6/9/4K4/2C6 w - - 0 1',
					marks: { dots: ['c5', 'c6', 'c7'], rings: ['c8'] }
				},
				{
					id: 'cannonLimits',
					fen: '3k5/9/6p2/9/9/6c2/9/9/1c2P1C2/5K3 w - - 0 1',
					marks: { dots: ['c2', 'd2'], crosses: ['b2', 'g8'] }
				},
				{ id: 'soldier', fen: '3k5/9/9/9/9/9/4P4/9/9/5K3 w - - 0 1', marks: { dots: ['d4', 'e5', 'f4'] } },
				{
					id: 'soldierPalace',
					fen: '5k3/9/3P5/9/9/9/9/9/9/4K4 w - - 0 1',
					marks: { boxes: [enemyPalace], dots: ['c8', 'd9', 'e8', 'e9'] }
				}
			]
		},
		{
			title: 'points',
			examples: [
				{ id: 'pass', fen: '9/3k5/9/8r/9/9/P8/9/4K4/9 w - - 0 1', marks: { rings: ['e2'] } },
				{
					id: 'facingKings',
					fen: '8r/4k4/9/5N3/9/9/9/9/4K4/R8 b - - 0 1',
					marks: { line: ['e2', 'e9'], dots: ['d10', 'd9', 'f10', 'f8', 'f9'] }
				},
				{
					id: 'points',
					fen: '3k5/9/2R6/2C6/2N6/2B6/2A6/2P6/9/5K3 w - - 0 1',
					marks: { labels: [['d8', '13'], ['d7', '7'], ['d6', '5'], ['d5', '3'], ['d4', '3'], ['d3', '2']] }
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
				{ id: 'noDraws', fen: 'r3k4/9/9/9/9/9/9/9/9/3K4R w - - 0 1', marks: {} },
				{
					id: 'endlessChecks',
					fen: '4k3R/9/9/9/9/9/9/9/9/3K5 b - - 0 1',
					marks: { line: ['i10', 'e10'], dots: ['e9'] }
				}
			]
		}
	]
};
