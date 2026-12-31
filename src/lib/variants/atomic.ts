import type { Marks } from '#lib/board/marks.ts';
import type { en } from '#lib/text/en.ts';

interface Example {
	/** Which words go with it, in en.ts. */
	id: keyof typeof en.atomicRules.steps;
	fen: string;
	marks: Marks;
}

/** The rules video on the Mixed Chess Arts YouTube channel. */
export const atomicVideoId = 'q-BrlAWd2ZA';

/**
 * The rules in order, with the positions from design/rules/atomic.js.
 * atomic.test.ts checks with ffish that each one shows what the words say.
 */
export const atomicExamples: Example[] = [
	{
		id: 'blast',
		fen: '7k/8/2b1r3/2pnN3/4P3/8/8/3R3K w - - 0 1',
		marks: { line: ['d1', 'd5'], blast: 'd5', gone: ['c6', 'd1', 'd5', 'e5', 'e6'] }
	},
	{ id: 'pawns', fen: '7k/8/8/2p5/4P3/8/8/7K b - - 0 1', marks: { rings: ['c5', 'e4'] } },
	{
		id: 'kingCapture',
		fen: 'k7/8/8/8/5n2/4K3/P7/8 w - - 0 1',
		marks: { crosses: ['f4'] }
	},
	{
		id: 'win',
		fen: 'rnbqkbnr/pppppppp/8/6N1/8/8/PPPPPPPP/RNBQKB1R w KQkq - 0 1',
		marks: { blast: 'f7', gone: ['e8', 'f7', 'f8', 'g5', 'g8'] }
	},
	{
		id: 'ownKing',
		fen: '7k/8/8/8/8/R3n3/4K3/8 w - - 0 1',
		marks: { line: ['a3', 'e3'], crosses: ['c3'] }
	},
	{
		id: 'touching',
		fen: '8/8/8/4k3/r3K3/8/7P/8 w - - 0 1',
		marks: { line: ['a4', 'e4'], crosses: ['c4'] }
	},
	{
		id: 'checkmate',
		fen: '3R2k1/5ppp/8/8/8/8/8/6K1 b - - 0 1',
		marks: { line: ['d8', 'g8'], crosses: ['f8', 'h8'] }
	}
];
