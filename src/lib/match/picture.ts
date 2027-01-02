/** Draws the fight card as a picture to share. Runs in the browser. */
import { wrap } from '#lib/analysis/picture.ts';

export const cardSize = { width: 1200, height: 630 };

export interface CardWords {
	host: { name: string; score: string; bans: string };
	guest: { name: string; score: string; bans: string };
	/** One line for each round, such as "Xiangqi: Tom won". */
	rounds: string[];
	title: string;
	site: string;
	logo: string;
}

/** The biggest size, from `most` down to `least`, at which the words take no more than `lines` lines. */
export function sizeFor(text: string, lines: number, most: number, least: number, width: (text: string, size: number) => number, room: number): number {
	let size = most;
	while (size > least && (wrap(text, (line) => width(line, size) <= room).length > lines || text.split(' ').some((word) => width(word, size) > room))) size -= 2;
	return size;
}

export async function drawCard(words: CardWords): Promise<Blob> {
	const { width, height } = cardSize;
	const canvas = document.createElement('canvas');
	canvas.width = width;
	canvas.height = height;
	const pen = canvas.getContext('2d')!;
	const family = getComputedStyle(document.body).fontFamily;
	const use = (size: number, weight: number, wide = true) => {
		pen.font = `${weight} ${size}px ${family}`;
		if ('fontStretch' in pen) pen.fontStretch = wide ? 'semi-expanded' : 'normal';
	};
	await document.fonts.load(`700 40px ${family}`, JSON.stringify(words));
	const middle = width / 2;
	const split = 400;

	pen.fillStyle = '#fff';
	pen.fillRect(0, 0, width, height);
	pen.fillStyle = '#000';
	pen.fillRect(0, 0, middle, split);
	pen.fillRect(0, split - 2, width, 2);
	pen.textBaseline = 'alphabetic';

	for (const [who, x, align, colour] of [[words.host, middle - 40, 'right', '#fff'], [words.guest, middle + 40, 'left', '#000']] as const) {
		pen.fillStyle = colour;
		pen.textAlign = align;
		const room = middle - 90;
		const measure = (text: string, size: number) => (use(size, 700), pen.measureText(text).width);
		const size = sizeFor(who.name, 2, 76, 28, measure, room);
		const fits = (line: string) => measure(line, size) <= room;
		// A name with no spaces can still be too wide at the smallest size, so break it anywhere.
		wrap(who.name, fits).slice(0, 2).forEach((line, index) => pen.fillText(line, x, 50 + size + index * size * 1.1, room));
		use(24, 500, false);
		wrap(who.bans, (line) => pen.measureText(line).width <= room).slice(0, 2).forEach((line, index) => pen.fillText(line, x, 250 + index * 32, room));
		use(110, 700);
		pen.fillText(who.score, x, split - 24);
	}

	pen.fillStyle = '#000';
	pen.textAlign = 'left';
	// A championship can have six: five rounds and a tie-break.
	const [size, step] = words.rounds.length > 3 ? [22, 30] : [28, 42];
	use(size, 600, false);
	words.rounds.slice(0, 6).forEach((line, index) => pen.fillText(line, 50, 445 + index * step, 680));

	const logo = new Image();
	logo.src = words.logo;
	await logo.decode();
	pen.textAlign = 'right';
	use(28, 700);
	pen.fillText(words.title, width - 50, 455, 400);
	pen.fillText(words.site, width - 50, 560, 360);
	pen.drawImage(logo, width - 50 - Math.min(360, pen.measureText(words.site).width) - 58, 528, 44, 44);

	return new Promise((resolve, reject) => canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The browser could not make the picture'))), 'image/png'));
}
