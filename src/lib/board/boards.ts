import type { BoardVariant } from './shapes.ts';

export interface BoardSize {
	/** Files across. On boards where pieces sit on the lines, this counts lines. */
	width: number;
	height: number;
	/** Pieces sit where the lines cross, not in the squares. */
	onLines?: boolean;
	/** Captured pieces are kept beside the board, and can come back. */
	hands?: boolean;
}

const western = { width: 8, height: 8 };

/** `start` is shown until ffish has loaded. A test checks that ffish agrees. */
export const boards: Record<BoardVariant, BoardSize & { start: string }> = {
	chess: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
	antichess: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
	atomic: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
	chaturanga: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
	xiangqi: { width: 9, height: 10, onLines: true, start: 'rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR' },
	janggi: { width: 9, height: 10, onLines: true, start: 'rnba1abnr/4k4/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/4K4/RNBA1ABNR' },
	shogi: { width: 9, height: 9, hands: true, start: 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL[]' }
};

export const files = 'abcdefghi';

/** Captured pieces are always shown in this order, by ffish's letters. */
export const handOrder = 'rbgsnlp';

/** The top left corner of a square such as `e4` or `h10`, counted in squares, with White at the bottom. */
export const corner = (square: string, { height }: BoardSize) => ({
	x: files.indexOf(square[0]),
	y: height - Number(square.slice(1))
});

/** CSS variables that give a board its shape. */
export const boardShape = ({ width, height }: BoardSize) => `--cols:${width};--rows:${height}`;
