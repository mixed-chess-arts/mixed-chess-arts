/** Piece shapes and board patterns, copied from design/screens/Board.dc.html. */

import type { Side } from '#lib/rules/index.ts';

export const boardVariants = ['chess', 'antichess', 'atomic', 'chaturanga', 'xiangqi', 'janggi', 'shogi'] as const;
export type BoardVariant = (typeof boardVariants)[number];

type Shape = [outline: string, detail: string];

const base = ' M11.5 33.5h22v5h-22Z';
const shapes = {
	pawn: ['M22.5 10a5.6 5.6 0 0 1 3.7 9.8L29.5 31h-14l3.3-11.2A5.6 5.6 0 0 1 22.5 10Z' + base, ''],
	rook: ['M12 9h5v4h3.2V9h4.6v4H28V9h5v9.5h-3L31 31H14l1-12.500h-3Z' + base, 'M16 19h13'],
	bishop: ['M22.500 6C29.500 12 31.500 18 28 23l2 8H15l2-8C13.500 18 15.500 12 22.500 6Z' + base, 'M22.500 13v7M19 16.500h7'],
	knight: ['M14 31c0-7 6.500-9 6.500-13.500L14 21.500l-3.500-4L17 9.500 18.500 5l4 4C30.500 10 33.500 19 32 31Z' + base, 'M20 12.500h.01'],
	queen: ['M8.500 12.500 15 20l2.500-12 5 11 5-11L30 20l6.500-7.500L32 31H13Z' + base, 'M16 27h13'],
	king: ['M21 4h3v3h3v3h-3v4.200c8-1.200 12.500 4.300 9.500 9.800L30 31H15l-3.500-7C8.500 18.500 13 13 21 14.200V10h-3V7h3Z' + base, 'M22.500 18.500V27'],
	elephant: ['M22.500 7.500c3.500 0 5.500 1.800 6 4.300 6-3 9.500 2 7.500 8.200-1.500 5-5 5.500-7.500 3.500L28 31H17l-.5-7.500c-2.500 2-6 1.500-7.500-3.500-2-6.200 1.500-11.200 7.500-8.200.5-2.500 2.500-4.300 6-4.300Z' + base, 'M20.500 18v9M24.500 18v9M17.500 14.500h.01M27.500 14.500h.01'],
	minister: ['M12.500 15.500 19 21l3.500-11L26 21l6.500-5.500L29.500 31h-14Z' + base, '']
} satisfies Record<string, Shape>;

const western: Record<string, Shape> = {
	p: shapes.pawn, r: shapes.rook, b: shapes.bishop, n: shapes.knight, q: shapes.queen, k: shapes.king
};
/** Keyed by ffish's letters, which are b for the elephant and q for the minister. */
const chaturanga: Record<string, Shape> = { ...western, b: shapes.elephant, q: shapes.minister };

/** Pictures that sit inside a token. The rest of a token's pictures are pieces from above. */
const glyphs = {
	crown: ['M8.5 13 16 20.5 22.5 8 29 20.5 36.5 13 33.5 37h-22Z', 'M14 31.5h17'],
	shield: ['M22.5 7 35 11.5V22c0 8-5.500 13-12.500 16C15.500 35 10 30 10 22V11.500Z', 'M22.500 13.500v18'],
	cannon: ['M7 19.500 30.500 7 36 17 18 27.500ZM19 21a8.500 8.500 0 1 0 .01 0Z', 'M19 25.500a4 4 0 1 0 .01 0Z'],
	spear: ['M22.500 4 29.500 17.500 25 20v19.500h-5V20l-4.500-2.500Z', ''],
	sun: ['M22.5 7.0 26.1 13.7 33.5 11.5 31.3 18.9 38.0 22.5 31.3 26.1 33.5 33.5 26.1 31.3 22.5 38.0 18.9 31.3 11.5 33.5 13.7 26.1 7.0 22.5 13.7 18.9 11.5 11.5 18.9 13.7Z', 'M22.500 17a5.500 5.500 0 1 0 .01 0Z'],
	moon: ['M27.500 7.500A15.500 15.500 0 1 0 37.500 28 12.500 12.500 0 0 1 27.500 7.500Z', '']
} satisfies Record<string, Shape>;

interface TokenSet {
	/** The shape every piece sits on, and perhaps a thin line inside it. */
	outline: string;
	rim?: string;
	scale: number;
	/** Pieces that are not the usual size. */
	scales?: Record<string, number>;
	glyphScale: number;
	/** How big a character is, out of 45. */
	characterSize: number;
	/** How far down the picture is centred, if not in the middle. */
	glyphY?: number;
	/** The shape points forward, so the far side's pieces are upside down. */
	points?: boolean;
	/** Letters of the pieces that can promote and stay on the board, as in shogi. */
	promotes?: string;
	/** Keyed by ffish's letters. `middle` is the height each picture is centred on. */
	roles: Record<string, { shape: Shape; middle: number }>;
}

const glyph = (shape: Shape) => ({ shape, middle: 22.5 });
const piece = (shape: Shape) => ({ shape, middle: 23 });

const xiangqiRoles = {
	k: glyph(glyphs.crown), a: glyph(glyphs.shield), c: glyph(glyphs.cannon), b: piece(shapes.elephant),
	n: piece(shapes.knight), r: piece(shapes.rook), p: piece(shapes.pawn)
};

const tokens: Partial<Record<BoardVariant, TokenSet>> = {
	xiangqi: {
		outline: 'M22.500 3a19.500 19.500 0 1 0 .01 0Z',
		rim: 'M22.500 6.500a16 16 0 1 0 .01 0Z',
		scale: 0.9,
		glyphScale: 0.66,
		characterSize: 25,
		roles: xiangqiRoles
	},
	janggi: {
		outline: 'M14.500 3.500h16l11 11v16l-11 11h-16l-11-11v-16Z',
		scale: 0.92,
		scales: { k: 1.04, a: 0.76, p: 0.76 },
		glyphScale: 0.74,
		characterSize: 28,
		roles: xiangqiRoles
	},
	shogi: {
		outline: 'M22.500 2.500 35.500 9 40 42.500H5L9.500 9Z',
		scale: 0.9,
		scales: { k: 0.96, p: 0.84 },
		glyphScale: 0.68,
		characterSize: 27,
		glyphY: 25.5,
		points: true,
		promotes: 'rbsnlp',
		roles: {
			k: glyph(glyphs.crown), g: glyph(glyphs.sun), s: glyph(glyphs.moon), l: glyph(glyphs.spear),
			r: piece(shapes.rook), b: piece(shapes.bishop), n: piece(shapes.knight), p: piece(shapes.pawn)
		}
	}
};

const svg = (viewBox: string, body: string) =>
	`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${body}</svg>`;

/** The design draws pieces 1.12 times the size of a 45-unit square, so show 45 / 1.12 units of it. */
const pieceBox = '2.41 2.41 40.18 40.18';

/** Characters for traditional pieces, keyed by ffish's letter. See characters.ts. */
type CharacterSet = Record<string, string>;

/** `letter` is as in a FEN: a capital for White, with a plus if promoted. `near` is the side at the bottom. */
function pieceSvg(variant: BoardVariant, letter: string, near: Side, characters?: CharacterSet): string {
	const set = tokens[variant];
	if (set) return tokenSvg(set, letter, near, characters);
	const [outline, detail] = (variant === 'chaturanga' ? chaturanga : western)[letter.toLowerCase()];
	const isWhite = letter === letter.toUpperCase();
	const fill = isWhite ? '#fff' : '#000';
	const ink = isWhite ? '#000' : '#fff';
	return svg(
		pieceBox,
		`<path d="${outline}" fill="${fill}" stroke="${ink}" stroke-width="3.6" stroke-linejoin="round" paint-order="stroke"/>` +
			`<path d="${detail}" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round"/>`
	);
}

/** Not in the design: a promoted piece has a bar across its wide end, and a smaller picture to make room. */
const promotedBar = 'M10.500 37.500H34.500';

function tokenSvg(set: TokenSet, letter: string, near: Side, characters?: CharacterSet): string {
	const { outline, rim = '', scale, scales, glyphScale, characterSize, glyphY = 22.5, points, roles } = set;
	const promoted = letter.startsWith('+');
	const role = letter.replace('+', '').toLowerCase();
	const { shape, middle } = roles[role];
	const isWhite = letter === letter.toUpperCase();
	const [fill, ink] = isWhite ? ['#fff', '#000'] : ['#000', '#fff'];
	const side = 45 / (scales?.[role] ?? scale);
	const edge = 22.5 - side / 2;
	const turn = points && isWhite !== (near === 'white') ? ' transform="rotate(180 22.5 22.5)"' : '';
	const character = characters?.[letter] ?? characters?.[letter.toLowerCase()];
	const [y, size] = promoted ? [glyphY - 3.5, glyphScale * 0.85] : [glyphY, glyphScale];
	return svg(
		`${edge} ${edge} ${side} ${side}`,
		`<g${turn}><path d="${outline}" fill="${fill}" stroke="${ink}" stroke-width="3" stroke-linejoin="round" paint-order="stroke"/>` +
			`<path d="${rim}" fill="none" stroke="${ink}" stroke-width="1.6"/>` +
			(promoted ? `<path d="${promotedBar}" stroke="${ink}" stroke-width="4"/>` : '') +
			(character
				? `<path transform="translate(22.5 ${y}) scale(${(characterSize * size) / glyphScale / 400})" d="${character}" fill="${ink}"/></g>`
				: `<g transform="translate(22.5 ${y}) scale(${size}) translate(-22.5 -${middle})"><path d="${shape[0]}" fill="${ink}"/>` +
					`<path d="${shape[1]}" fill="none" stroke="${fill}" stroke-width="2.4" stroke-linecap="round"/></g></g>`)
	);
}

/** Pieces sit where the lines cross, so the lines run through the middle of each square. */
function lineBoardSvg(river: boolean): string {
	let lines = 'M3.5.5l2 2M5.5.5l-2 2M3.5 7.5l2 2M5.5 7.5l-2 2';
	for (let y = 1; y < 9; y++) lines += `M.5 ${y + 0.5}H8.5`;
	for (let x = 1; x < 8; x++) lines += river ? `M${x + 0.5} .5V4.5M${x + 0.5} 5.5V9.5` : `M${x + 0.5} .5V9.5`;
	return svg(
		'0 0 9 10',
		`<path fill="#fff" d="M0 0h9v10H0Z"/><g fill="none" stroke="#000"><path d="${lines}" stroke-width=".028"/>` +
			'<path d="M.5.5H8.5V9.5H.5Z" stroke-width=".06"/></g>'
	);
}

/** Plain squares, with four dots that mark the corners of the promotion zones. */
function shogiBoardSvg(): string {
	let lines = '';
	for (let i = 1; i < 9; i++) lines += `M${i} 0V9M0 ${i}H9`;
	const dots = [3, 6].flatMap((x) => [3, 6].map((y) => circle(x, y, 0.08))).join('');
	return svg(
		'0 0 9 9',
		`<path fill="#fff" d="M0 0h9v9H0Z"/><g fill="none" stroke="#000"><path d="${lines}" stroke-width=".028"/>` +
			`<path d="M.03.03H8.97V8.97H.03Z" stroke-width=".06"/></g><path d="${dots}"/>`
	);
}

/** The board without pieces. It looks the same from both sides, so flipping needs nothing extra. */
function patternSvg(variant: BoardVariant): string {
	if (variant === 'xiangqi' || variant === 'janggi') return lineBoardSvg(variant === 'xiangqi');
	if (variant === 'shogi') return shogiBoardSvg();
	let hatch = '';
	let lines = '';
	if (variant === 'chaturanga') {
		for (let i = 1; i < 8; i++) lines += `M${i} 0V8M0 ${i}H8`;
		for (const x of [0, 3, 4, 7])
			for (const y of [0, 3, 4, 7]) lines += `M${x} ${y}l1 1M${x + 1} ${y}l-1 1`;
	} else {
		for (let y = 0; y < 8; y++)
			for (let x = 0; x < 8; x++) {
				if ((x + y) % 2 === 0) continue;
				for (let k = 0.125; k < 2; k += 0.25)
					hatch += `M${x + Math.max(0, k - 1)} ${y + Math.min(k, 1)}L${x + Math.min(k, 1)} ${y + Math.max(0, k - 1)}`;
			}
	}
	return svg(
		'0 0 8 8',
		`<path fill="#fff" d="M0 0h8v8H0Z"/><g fill="none" stroke="#000"><path d="${hatch}" stroke-width=".055"/>` +
			`<path d="${lines}" stroke-width=".028"/><path d="M.03.03H7.97V7.97H.03Z" stroke-width=".06"/></g>`
	);
}

export const circle = (x: number, y: number, r: number) =>
	`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0-${2 * r} 0`;

interface Point {
	x: number;
	y: number;
}

/** An arrow from the middle of one square to another, counted in squares. */
export function arrow(from: Point, to: Point): string {
	const angle = Math.atan2(to.y - from.y, to.x - from.x);
	const at = ({ x, y }: Point, turn: number, r: number) => `${(x + Math.cos(angle + turn) * r).toFixed(3)} ${(y + Math.sin(angle + turn) * r).toFixed(3)}`;
	const tip = at(to, Math.PI, 0.1);
	const barb = (turn: number) => {
		const [x, y] = tip.split(' ').map(Number);
		return at({ x, y }, turn, 0.34);
	};
	return `M${at(from, 0, 0.3)}L${tip}M${barb(Math.PI - 0.6)}L${tip}L${barb(Math.PI + 0.6)}`;
}

/** Marks are black with a white edge, so they show on any square. */
const markSvg = (viewBox: string, d: string, dash = '') =>
	svg(
		viewBox,
		`<g fill="none" stroke-linecap="round"><path d="${d}" stroke="#fff" stroke-width=".22"/>` +
			`<path d="${d}" stroke="#000" stroke-width=".09"${dash}/></g>`
	);

/** Ring marks spill over the square, so their pictures are 1.4 squares wide. See board.css. */
const ringBox = '-.7 -.7 1.4 1.4';
const cornerMarks = 'M.07.25V.07H.25M.75.07H.93V.25M.93.75V.93H.75M.25.93H.07V.75';

/** The blast from the design, one unit per square, centred on 0, 0. */
export const blastRing = circle(0, 0, 1.5);
export const blastBurst = Array.from({ length: 8 }, (_, i) => {
	const [c, s] = [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)];
	const at = (r: number) => `${(c * r).toFixed(3)} ${(s * r).toFixed(3)}`;
	return `M${at(0.16)}L${at(0.4)}`;
}).join('');

const url = (picture: string) => `url("data:image/svg+xml,${encodeURIComponent(picture)}")`;

export const pieceUrl = (variant: BoardVariant, letter: string, near: Side = 'white', characters?: CharacterSet) =>
	url(pieceSvg(variant, letter, near, characters));

/** The CSS variable with a piece's picture. A promoted piece is `+R` in a FEN, but a name can't have a plus, so it is `pR`. */
export const pieceVar = (letter: string) => `--piece-${letter.replace('+', 'p')}`;

/** CSS variables that hold every picture board.css needs. */
export function boardPictures(variant: BoardVariant, near: Side = 'white', characters?: CharacterSet): Record<string, string> {
	const pictures: Record<string, string> = {
		'--board': url(patternSvg(variant)),
		'--mark-selected': url(markSvg(ringBox, circle(0, 0, 0.56))),
		'--mark-check': url(markSvg(ringBox, circle(0, 0, 0.56), ' stroke-dasharray=".12 .17"')),
		// Tokens are wide, so their ring is too.
		'--mark-capture': url(markSvg(ringBox, circle(0, 0, tokens[variant] ? 0.48 : 0.42))),
		'--mark-move': url(svg(ringBox, '<circle r=".18" fill="#fff"/><circle r=".12"/>')),
		'--mark-last': url(
			svg('0 0 1 1', `<g fill="none"><path d="${cornerMarks}" stroke="#fff" stroke-width=".14"/><path d="${cornerMarks}" stroke="#000" stroke-width=".07"/></g>`)
		)
	};
	const set = tokens[variant];
	const letters = [...Object.keys(set?.roles ?? western), ...[...(set?.promotes ?? '')].map((letter) => `+${letter}`)];
	for (const letter of letters.flatMap((each) => [each, each.toUpperCase()])) pictures[pieceVar(letter)] = pieceUrl(variant, letter, near, characters);
	return pictures;
}
