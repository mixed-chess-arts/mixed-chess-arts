import { describe, expect, it } from 'vitest';
import { boards } from '#lib/board/boards.ts';
import { variantIds } from '#lib/rules/index.ts';
import { withGame } from '#lib/rules/testing.ts';
import { piecesIn } from '#lib/rules/position.ts';
import { boardSvg, fit, handPlaces, pictureShapes, wrap } from './picture.ts';
import { forVideo } from './video.ts';

const fenOf = (variant: (typeof variantIds)[number]) => withGame(variant, undefined, (game) => game.fen());
/** Where each picture inside the board sits. */
const places = (svg: string) => [...svg.matchAll(/<svg x="([^"]+)" y="([^"]+)"/g)].map(([, x, y]) => `${x},${y}`);

describe('a picture of the board', () => {
	it.each(variantIds)('%s: has the board and every piece in its place, from both sides', (variant) => {
		const fen = fenOf(variant);
		const { width, height } = boards[variant];
		const white = places(boardSvg({ variant, fen, orientation: 'white' }));
		expect(white).toHaveLength(1 + piecesIn(fen).size);
		expect(white).toContain(`0,${height - 1}`);
		const black = places(boardSvg({ variant, fen, orientation: 'black' }));
		expect(black.slice(1)).toEqual(white.slice(1).map((place) => place.split(',').map(Number)).map(([x, y]) => `${width - 1 - x},${height - 1 - y}`));
	});

	it.each(variantIds)('%s: fits in both shapes, with room for captured pieces', (variant) => {
		for (const { width, height } of Object.values(pictureShapes)) {
			const board = fit(variant, { x: 40, y: 40, width: width - 80, height: height - 80 });
			expect(board.x).toBeGreaterThanOrEqual(40);
			expect(board.y - board.hands).toBeGreaterThanOrEqual(39);
			expect(board.y + board.height + board.hands).toBeLessThanOrEqual(height - 39);
		}
	});

	it('marks the last move, the check, the blast and the arrow', () => {
		const fen = fenOf('chess');
		const move = (from: string, to: string) => ({ kind: 'move' as const, uci: from + to, from, to });
		const plain = boardSvg({ variant: 'chess', fen, orientation: 'white' });
		const marked = boardSvg({ variant: 'chess', fen, orientation: 'white', lastMove: move('e2', 'e4'), check: 'black', arrow: move('g1', 'f3') });
		expect(places(marked)).toHaveLength(places(plain).length + 3);
		expect(marked).toMatch(/<path d="M6\.\d+ 7\.\d+L5\.\d+ 5\.\d+/);
		expect(boardSvg({ variant: 'atomic', fen, orientation: 'black', blast: { centre: 'a1', emptied: [] } })).toContain('translate(7.5 0.5)');
	});

	it('shows captured pieces once, with how many there are', () => {
		const fen = '4k4/9/9/9/9/9/9/9/4K4[PPRp] w - - 0 1';
		expect(handPlaces(fen, 'white')).toEqual([{ letter: 'r', count: 1, x: 0 }, { letter: 'p', count: 2, x: 1.28 }]);
		expect(places(boardSvg({ variant: 'shogi', fen, orientation: 'white' }))).toHaveLength(1 + 2 + 3);
	});

	it('breaks long words into lines', () => {
		const fits = (line: string) => line.length <= 9;
		expect(wrap('White wins. Checkmate.', fits)).toEqual(['White', 'wins.', 'Checkmate.']);
		expect(wrap('轮到白方走轮到白方走', fits)).toEqual(['轮到白方走轮到白方', '走']);
	});
});

it('copies moves in the shape of a puzzle, with an id that never changes', () => {
	const copied = JSON.parse(forVideo('chess', '7k/8/5K2/8/8/8/8/R7 w - - 0 1', ['f6g6', 'h8g8', 'a1a8']));
	expect(copied).toEqual({ id: expect.stringMatching(/^chess-[0-9a-f]{8}$/), variant: 'chess', position: '7k/8/5K2/8/8/8/8/R7 w - - 0 1', solution: ['f6g6', 'h8g8', 'a1a8'] });
	expect(JSON.parse(forVideo(copied.variant, copied.position, copied.solution)).id).toBe(copied.id);
});
