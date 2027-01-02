/** Draws the badge as a picture to share, and shares it. Runs in the browser, and nothing is sent to us. */
import logo from '#lib/assets/favicon.svg';
import { symbols } from '#lib/variants/symbols.ts';
import { fillOf, sides, type Badge } from './badge.ts';
import { dot, lines, sideAt, symbolAt, symbolSize } from './shape.ts';

const size = 1080;
const margin = 80;

export interface PictureWords {
	/** One big line, such as "3 of 7." */
	title: string;
	/** What each kind of side means. */
	states: { solid: string; outline: string };
	site: string;
}

/** A square PNG. */
export async function drawBadge(badge: Badge, words: PictureWords): Promise<Blob> {
	const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
	const pen = canvas.getContext('2d')!;
	const family = getComputedStyle(document.body).fontFamily;
	await document.fonts.load(`700 40px ${family}`, Object.values(words.states).join('') + words.title + words.site);
	const use = (px: number, weight: number) => {
		pen.font = `${weight} ${px}px ${family}`;
		pen.fontStretch = weight === 700 ? 'semi-expanded' : 'normal';
	};
	pen.fillStyle = '#fff';
	pen.fillRect(0, 0, size, size);

	const pictures = await Promise.all([...sides.map((id) => load(symbols[id])), load(logo)]);
	const scale = 7;
	const left = (size - 100 * scale) / 2;
	const top = 30;
	const stroke = (from: [number, number], to: [number, number], width: number, colour: string) => {
		pen.beginPath();
		pen.moveTo(...from);
		pen.lineTo(...to);
		pen.lineWidth = width;
		pen.strokeStyle = colour;
		pen.stroke();
	};
	sides.forEach((variant, n) => {
		const fill = fillOf(badge, variant);
		for (const { width, gap, colour } of fill === 'empty' ? [lines.empty] : fill === 'solid' ? [lines.solid] : [lines.solid, lines.inside]) {
			const { x1, y1, x2, y2 } = sideAt(n, gap);
			stroke([left + x1 * scale, top + y1 * scale], [left + x2 * scale, top + y2 * scale], width * scale, colour);
		}
		const { x, y } = symbolAt(n);
		pen.drawImage(pictures[n], left + (x - symbolSize / 2) * scale, top + (y - symbolSize / 2) * scale, symbolSize * scale, symbolSize * scale);
	});
	pen.fillStyle = '#000';
	pen.beginPath();
	pen.arc(left + dot.x * scale, top + dot.y * scale, dot.radius * scale, 0, 2 * Math.PI);
	pen.fill();

	pen.textBaseline = 'middle';
	/** Makes the letters smaller until they fit. */
	const write = (text: string, x: number, y: number, px: number, weight: number, room: number) => {
		for (use(px, weight); pen.measureText(text).width > room && px > 20; use(px, weight)) px -= 2;
		pen.fillText(text, x, y);
	};
	write(words.title, margin, 800, 92, 700, 380);
	const counts = { solid: sides.filter((id) => fillOf(badge, id) === 'solid').length, outline: sides.filter((id) => fillOf(badge, id) === 'outline').length };
	(['solid', 'outline'] as const).filter((kind) => counts[kind]).forEach((kind, row, shown) => {
		const y = 800 + (row - (shown.length - 1) / 2) * 60;
		stroke([500, y], [570, y], 30, '#000');
		if (kind === 'outline') stroke([507, y], [563, y], 16, '#fff');
		write(`${words.states[kind]}: ${counts[kind]}`, 594, y, 36, 500, size - margin - 594);
	});
	pen.drawImage(pictures.at(-1)!, margin, 940, 72, 72);
	write(words.site, margin + 92, 978, 42, 700, size - 2 * margin - 92);
	return new Promise((done, fail) => canvas.toBlob((blob) => (blob ? done(blob) : fail(new Error('No picture'))), 'image/png'));
}

async function load(address: string): Promise<HTMLImageElement> {
	const image = new Image();
	image.src = address;
	await image.decode();
	return image;
}

/** Opens the phone's share window, or saves the picture where there is none. */
export async function shareBadge(badge: Badge, words: PictureWords, url: string): Promise<'shared' | 'saved'> {
	const blob = await drawBadge(badge, words);
	const file = new File([blob], 'mixed-chess-arts-badge.png', { type: 'image/png' });
	if (navigator.canShare?.({ files: [file] })) {
		try {
			await navigator.share({ files: [file], text: `${words.title} ${url}` });
		} catch (error) {
			// Closing the share window counts as an error too.
			if (!(error instanceof DOMException && error.name === 'AbortError')) throw error;
		}
		return 'shared';
	}
	const address = URL.createObjectURL(blob);
	Object.assign(document.createElement('a'), { href: address, download: file.name }).click();
	setTimeout(() => URL.revokeObjectURL(address), 10_000);
	return 'saved';
}
