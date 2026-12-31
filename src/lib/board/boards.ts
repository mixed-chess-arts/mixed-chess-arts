import type { BoardVariant } from './shapes.ts';

export interface BoardSize {
	/** Files across. On boards where pieces sit on the lines, this counts lines. */
	width: number;
	height: number;
}

const western = { width: 8, height: 8 };

/** `start` is shown until ffish has loaded. A test checks that ffish agrees. */
export const boards: Record<BoardVariant, BoardSize & { start: string }> = {
	chess: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
	antichess: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
	atomic: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' },
	chaturanga: { ...western, start: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR' }
};

export const files = 'abcdefghi';

/** The top left corner of a square such as `e4` or `h10`, counted in squares, with White at the bottom. */
export const corner = (square: string, { height }: BoardSize) => ({
	x: files.indexOf(square[0]),
	y: height - Number(square.slice(1))
});

/** CSS variables that give a board its shape. */
export const boardShape = ({ width, height }: BoardSize) => `--cols:${width};--rows:${height}`;
