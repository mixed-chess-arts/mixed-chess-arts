import type { RulesPage } from './types.ts';

/**
 * The positions come from design/rules/antichess.js.
 * antichess.test.ts checks with ffish that each one shows what the words say.
 */
export const antichess: RulesPage<'antichess'> = {
	videoId: 'InpO7-DfApU',
	cover: {
		fen: 'rnbqkbnr/p1pppppp/8/1p6/4P3/8/PPPP1PPP/RNBQKBNR w - - 0 1',
		marks: { line: ['f1', 'b5'], rings: ['b5'] }
	},
	groups: [
		{
			examples: [
				{
					id: 'mustCapture',
					fen: 'rnbqkbnr/p1pppppp/8/1p6/4P3/8/PPPP1PPP/RNBQKBNR w - - 0 1',
					marks: { line: ['f1', 'b5'], rings: ['b5'] }
				},
				{ id: 'choose', fen: '8/3n4/8/8/3R2b1/8/1P6/8 w - - 0 1', marks: { rings: ['d7', 'g4'] } },
				{ id: 'offer', fen: '8/6p1/8/1p6/R7/8/6P1/8 b - - 0 1', marks: { rings: ['a4'] } },
				{ id: 'king', fen: '8/4r3/8/8/8/4K3/1P6/8 b - - 0 1', marks: { line: ['e7', 'e3'], rings: ['e3'] } },
				{ id: 'promotion', fen: '8/1P6/8/8/8/6p1/8/8 w - - 0 1', marks: { dots: ['b8'] } },
				{ id: 'win', fen: '8/4r3/8/8/4P3/8/8/8 b - - 0 1', marks: { line: ['e7', 'e4'], rings: ['e4'] } },
				{ id: 'stuck', fen: '8/8/8/2p5/2P5/8/8/8 w - - 0 1', marks: { rings: ['c4'] } }
			]
		}
	]
};
