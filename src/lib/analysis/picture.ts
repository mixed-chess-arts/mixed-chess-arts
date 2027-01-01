/** Draws the board as a picture for a video, in the style of the site. */
import { arrow as arrowTo, blastBurst, blastRing, boardPictures, circle, pieceVar, type BoardVariant } from '#lib/board/shapes.ts';
import { boards, corner, handOrder } from '#lib/board/boards.ts';
import { handsIn, piecesIn } from '#lib/rules/position.ts';
import type { Blast, Move, Side } from '#lib/rules/index.ts';

export const pictureShapes = { wide: { width: 1920, height: 1080 }, tall: { width: 1080, height: 1920 } } as const;
export type PictureShape = keyof typeof pictureShapes;

export interface View {
	variant: BoardVariant;
	fen: string;
	orientation: Side;
	/** For traditional pieces. */
	characters?: Record<string, string>;
	lastMove?: Move | null;
	blast?: Blast | null;
	arrow?: Move | null;
	/** The side in check. */
	check?: Side | null;
}

interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

/** Room for captured pieces above and below the board, in squares. */
const handRoom = 1.15;

/** The biggest board that fits in a box, with its captured pieces. In the middle, and in whole pixels. */
export function fit(variant: BoardVariant, box: Box): Box & { cell: number; hands: number } {
	const { width, height, hands } = boards[variant];
	const extra = hands ? handRoom : 0;
	const cell = Math.floor(Math.min(box.width / width, box.height / (height + 2 * extra)));
	const size = { width: cell * width, height: cell * height };
	return { ...size, x: Math.round(box.x + (box.width - size.width) / 2), y: Math.round(box.y + (box.height - size.height) / 2), cell, hands: cell * extra };
}

/** The pictures come as CSS, `url("data:image/svg+xml,...")`. This takes one out and gives it a place. */
function placed(css: string, x: number, y: number, width: number, height = width): string {
	const svg = decodeURIComponent(css.slice('url("data:image/svg+xml,'.length, -2));
	return svg.replace('<svg ', `<svg x="${x}" y="${y}" width="${width}" height="${height}" `);
}

/** The board as SVG, one unit for each square. Captured pieces are above and below it. */
export function boardSvg(view: View): string {
	const { variant, fen, orientation, characters, lastMove, blast, arrow, check } = view;
	const size = boards[variant];
	const pictures = boardPictures(variant, orientation, characters);
	const place = (square: string) => {
		const { x, y } = corner(square, size);
		return orientation === 'white' ? { x, y } : { x: size.width - 1 - x, y: size.height - 1 - y };
	};
	const middle = (square: string) => {
		const { x, y } = place(square);
		return { x: x + 0.5, y: y + 0.5 };
	};
	const mark = (path: string) =>
		`<g fill="none" stroke-linecap="round"><path d="${path}" stroke="#fff" stroke-width=".22"/><path d="${path}" stroke="#000" stroke-width=".09"/></g>`;

	const parts = [placed(pictures['--board'], 0, 0, size.width, size.height)];
	const pieces = piecesIn(fen);
	for (const [square, letter] of pieces) {
		const { x, y } = place(square);
		parts.push(placed(pictures[pieceVar(letter)], x, y, 1));
	}
	const moved = !lastMove || lastMove.kind === 'pass' ? [] : lastMove.kind === 'drop' ? [lastMove.to] : blast ? [lastMove.from] : [lastMove.from, lastMove.to];
	for (const square of moved) parts.push(placed(pictures['--mark-last'], place(square).x, place(square).y, 1));
	const king = check && [...pieces].find(([, letter]) => letter === (check === 'white' ? 'K' : 'k'))?.[0];
	if (king) parts.push(placed(pictures['--mark-check'], place(king).x - 0.2, place(king).y - 0.2, 1.4));
	if (arrow?.kind === 'move') parts.push(mark(arrowTo(middle(arrow.from), middle(arrow.to))));
	else if (arrow) {
		const { x, y } = middle(arrow.kind === 'drop' ? arrow.to : arrow.square);
		parts.push(mark(circle(x, y, 0.56)));
	}
	if (blast) parts.push(`<g transform="translate(${middle(blast.centre).x} ${middle(blast.centre).y})">${mark(blastRing + blastBurst)}</g>`);

	if (size.hands) {
		for (const side of ['white', 'black'] as const) {
			const y = side === orientation ? size.height + (handRoom - 1) : -handRoom;
			for (const { letter, x } of handPlaces(fen, side)) parts.push(placed(pictures[pieceVar(side === 'white' ? letter.toUpperCase() : letter)], x, y, 1));
		}
	}
	return parts.join('');
}

/** Where each kind of captured piece goes, and how many there are. */
export function handPlaces(fen: string, side: Side): { letter: string; x: number; count: number }[] {
	const held = handsIn(fen)[side];
	return [...handOrder]
		.map((letter) => ({ letter, count: held.filter((each) => each === letter).length }))
		.filter(({ count }) => count > 0)
		.map((each, index) => ({ ...each, x: index * 1.28 }));
}

export interface PictureWords {
	title: string;
	/** Whose move it is, or who won. */
	caption: string;
	site: string;
	/** The variant's symbol, and the site's logo. */
	symbol: string;
	logo: string;
}

/** Breaks words into lines that fit. Chinese and Japanese have no spaces, so they break between characters. */
export function wrap(text: string, fits: (line: string) => boolean): string[] {
	const parts = text.includes(' ') ? text.split(/(?<= )/) : [...text];
	const lines = [''];
	for (const part of parts) {
		const longer = lines[lines.length - 1] + part;
		if (fits(longer.trim()) || !lines[lines.length - 1]) lines[lines.length - 1] = longer;
		else lines.push(part);
	}
	return lines.map((line) => line.trim());
}

/** Runs in the browser. Gives a PNG of exactly 1920 by 1080, or 1080 by 1920. */
export async function drawPicture(view: View, shape: PictureShape, words: PictureWords): Promise<Blob> {
	const { width, height } = pictureShapes[shape];
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const pen = canvas.getContext('2d')!;
	const family = getComputedStyle(document.body).fontFamily;
	/** Canvas has only named widths. This is the nearest to the site's headings, where browsers have it. */
	const use = (size: number, weight: number, wide = true) => {
		pen.font = `${weight} ${size}px ${family}`;
		if ('fontStretch' in pen) pen.fontStretch = wide ? 'semi-expanded' : 'normal';
	};
	await document.fonts.load(`700 40px ${family}`, words.title + words.caption + words.site);

	pen.fillStyle = '#fff';
	pen.fillRect(0, 0, width, height);
	const tall = shape === 'tall';
	const board = fit(view.variant, tall ? { x: 40, y: 400, width: 1000, height: 1240 } : { x: 860, y: 50, width: 1010, height: 980 });
	const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><g transform="translate(${board.x} ${board.y}) scale(${board.cell})">${boardSvg(view)}</g></svg>`;
	const [picture, symbol, logo] = await Promise.all([load(`data:image/svg+xml,${encodeURIComponent(svg)}`), load(words.symbol), load(words.logo)]);
	pen.drawImage(picture, 0, 0, width, height);

	pen.fillStyle = '#000';
	pen.textBaseline = 'middle';
	// How many of each captured piece, beside it. Drawn here, as text inside an SVG can't use the site's font.
	use(board.cell * 0.34, 700, false);
	if (board.hands) {
		for (const side of ['white', 'black'] as const) {
			const y = side === view.orientation ? board.y + board.height + board.hands - board.cell / 2 : board.y - board.hands + board.cell / 2;
			for (const { x, count } of handPlaces(view.fen, side)) if (count > 1) pen.fillText(String(count), board.x + (x + 0.98) * board.cell, y + board.cell * 0.3);
		}
	}

	const left = tall ? 60 : 90;
	const room = tall ? width - 2 * left : board.x - left - 60;
	const icon = tall ? 120 : 150;
	let size = tall ? 92 : 104;
	const titleRoom = tall ? room - icon - 32 : room;
	for (use(size, 700); pen.measureText(words.title).width > titleRoom && size > 40; use(size, 700)) size -= 4;
	if (tall) {
		pen.drawImage(symbol, left, 130, icon, icon);
		pen.fillText(words.title, left + icon + 32, 130 + icon / 2);
	} else {
		pen.drawImage(symbol, left, 90, icon, icon);
		pen.fillText(words.title, left, 320);
	}
	const line = tall ? 60 : 62;
	use(tall ? 44 : 46, 500, false);
	wrap(words.caption, (text) => pen.measureText(text).width <= room)
		.slice(0, 3)
		.forEach((text, index) => pen.fillText(text, left, (tall ? 310 : 430) + index * line));

	const foot = tall ? 1810 : 985;
	pen.drawImage(logo, left, foot - 36, 72, 72);
	use(42, 700);
	pen.fillText(words.site, left + 92, foot);

	return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The browser could not make the picture'))), 'image/png'));
}

async function load(address: string): Promise<HTMLImageElement> {
	const image = new Image();
	image.src = address;
	await image.decode();
	return image;
}
