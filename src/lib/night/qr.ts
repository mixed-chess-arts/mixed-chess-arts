/**
 * A QR code for a link, as rows of dark and light squares. Only what a link to a night needs: plain text of
 * up to 213 bytes, with the middle level of repair, which still reads with 15% of it covered. qr.test.ts
 * compares it with codes made by another program.
 */

/** For versions 1 to 10: repair bytes in each block, then how many blocks there are of each length of data. */
type Blocks = [repair: number, ...groups: [count: number, data: number][]];
const blocks: Blocks[] = [
	[10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]], [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]
];
/** Where the small squares go, for versions 1 to 10. */
const small = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

// Numbers for the repair bytes: powers of 2 in a field of 256, and back.
const power: number[] = [];
const log: number[] = [];
for (let n = 0, value = 1; n < 255; n++) {
	power[n] = value;
	log[value] = n;
	value = value & 128 ? (value << 1) ^ 0x11d : value << 1;
}
const times = (a: number, b: number): number => (a && b ? power[(log[a] + log[b]) % 255] : 0);

function repairFor(data: number[], count: number): number[] {
	let divisor = [1];
	for (let n = 0; n < count; n++) divisor = [...divisor, 0].map((value, i) => value ^ times(divisor[i - 1] ?? 0, power[n]));
	const rest = [...data, ...Array<number>(count).fill(0)];
	for (let n = 0; n < data.length; n++) {
		const lead = rest[n];
		divisor.forEach((value, i) => (rest[n + i] ^= times(value, lead)));
	}
	return rest.slice(data.length);
}

/** True is dark. There is no light edge around it, so leave four squares of white. Only the tests choose the mask. */
export function qrCode(text: string, only?: number): boolean[][] {
	const bytes = [...new TextEncoder().encode(text)];
	const room = (index: number) => {
		const [, ...groups] = blocks[index];
		return groups.reduce((sum, [count, data]) => sum + count * data, 0);
	};
	const index = blocks.findIndex((_, n) => bytes.length + (n < 9 ? 2 : 3) <= room(n));
	if (index < 0) throw new Error('Too long for a QR code');
	const all = interleave(pack(bytes, index + 1, room(index)), blocks[index]);

	const size = 21 + 4 * index;
	const dark = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
	/** Squares that are not part of the message. */
	const fixed = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
	const set = (x: number, y: number, value: boolean) => {
		if (x < 0 || y < 0 || x >= size || y >= size) return;
		dark[y][x] = value;
		fixed[y][x] = true;
	};

	for (let n = 0; n < size; n++) {
		set(n, 6, n % 2 === 0);
		set(6, n, n % 2 === 0);
	}
	for (const [cx, cy] of [[3, 3], [size - 4, 3], [3, size - 4]]) {
		for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) {
			const ring = Math.max(Math.abs(x), Math.abs(y));
			set(cx + x, cy + y, ring !== 2 && ring !== 4);
		}
	}
	const last = size - 7;
	for (const cx of small[index]) for (const cy of small[index]) {
		if ((cx === 6 && cy === 6) || (cx === 6 && cy === last) || (cx === last && cy === 6)) continue;
		for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) set(cx + x, cy + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
	}
	writeVersion(index + 1, size, set);
	writeFormat(0, size, set); // keeps its place. The real one comes with the mask.

	let bit = 0;
	for (let right = size - 1; right > 0; right -= 2) {
		if (right === 6) right = 5; // the column with the dotted line
		for (let step = 0; step < size; step++) {
			const upwards = ((right + 1) & 2) === 0;
			const y = upwards ? size - 1 - step : step;
			for (const x of [right, right - 1]) {
				if (fixed[y][x]) continue;
				dark[y][x] = ((all[bit >> 3] ?? 0) >> (7 - (bit & 7))) % 2 === 1;
				bit++;
			}
		}
	}

	// Each mask turns some squares around. The one that leaves the fewest confusing patterns is used.
	let best: { score: number; code: boolean[][] } | undefined;
	for (const [number, mask] of masks.entries()) {
		if (only !== undefined && number !== only) continue;
		const code = dark.map((row, y) => row.map((value, x) => (fixed[y][x] ? value : value !== mask(x, y))));
		writeFormat(number, size, (x, y, value) => (code[y][x] = value));
		const score = confusion(code);
		if (!best || score < best.score) best = { score, code };
	}
	return best!.code;
}

/** The kind of text, its length, the text, and then filling. */
function pack(bytes: number[], version: number, room: number): number[] {
	let bits = '0100' + bytes.length.toString(2).padStart(version < 10 ? 8 : 16, '0') + bytes.map((byte) => byte.toString(2).padStart(8, '0')).join('');
	bits += '0'.repeat(Math.min(4, room * 8 - bits.length));
	bits = bits.padEnd(Math.ceil(bits.length / 8) * 8, '0');
	const data = bits.match(/.{8}/g)!.map((byte) => parseInt(byte, 2));
	for (let n = 0; data.length < room; n++) data.push(n % 2 ? 0x11 : 0xec);
	return data;
}

/** Splits the data into blocks, adds the repair bytes, and takes one byte from each in turn. */
function interleave(data: number[], [repair, ...groups]: Blocks): number[] {
	let from = 0;
	const parts = groups.flatMap(([count, length]) => Array.from({ length: count }, () => data.slice(from, (from += length))));
	const repairs = parts.map((part) => repairFor(part, repair));
	const inTurn = (lists: number[][]) => Array.from({ length: Math.max(...lists.map(({ length }) => length)) }, (_, n) => lists.flatMap((list) => list[n] ?? [])).flat();
	return [...inTurn(parts), ...inTurn(repairs)];
}

const masks: ((x: number, y: number) => boolean)[] = [
	(x, y) => (x + y) % 2 === 0,
	(_, y) => y % 2 === 0,
	(x) => x % 3 === 0,
	(x, y) => (x + y) % 3 === 0,
	(x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
	(x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
	(x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
	(x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0
];

/** Adds check bits to a number, for the two small notes that say how to read the code. */
function withCheck(value: number, divisor: number, bits: number): number {
	let rest = value << bits;
	for (let n = 31 - Math.clz32(rest); rest && n >= bits; n = 31 - Math.clz32(rest)) rest ^= divisor << (n - bits);
	return (value << bits) | rest;
}

/** Which mask, and how much repair. It is there twice. */
function writeFormat(mask: number, size: number, set: (x: number, y: number, value: boolean) => void): void {
	const bits = withCheck(mask, 0x537, 10) ^ 0x5412; // the middle level of repair is 00
	const on = (n: number) => (bits >> n) % 2 === 1;
	for (let n = 0; n < 15; n++) {
		// Down the left and along the top, past the dotted lines.
		const near = n < 6 ? n : n < 8 ? n + 1 : 0;
		if (n < 8) set(8, near, on(n));
		else set(n === 8 ? 7 : 14 - n, 8, on(n));
		if (n < 8) set(size - 1 - n, 8, on(n));
		else set(8, size - 15 + n, on(n));
	}
	set(8, size - 8, true);
}

/** Larger codes say how large they are. */
function writeVersion(version: number, size: number, set: (x: number, y: number, value: boolean) => void): void {
	if (version < 7) return;
	const bits = withCheck(version, 0x1f25, 12);
	for (let n = 0; n < 18; n++) {
		const value = (bits >> n) % 2 === 1;
		const [a, b] = [size - 11 + (n % 3), Math.floor(n / 3)];
		set(a, b, value);
		set(b, a, value);
	}
}

/** Lower is easier to read: fewer long lines, blocks, false corners, and about half of it dark. */
function confusion(code: boolean[][]): number {
	const size = code.length;
	let score = 0;
	const lines = [...code, ...code.map((_, x) => code.map((row) => row[x]))].map((line) => line.map((dark) => (dark ? '1' : '0')).join(''));
	for (const line of lines) {
		for (const run of line.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2;
		for (const corner of ['10111010000', '00001011101']) for (let at = line.indexOf(corner); at >= 0; at = line.indexOf(corner, at + 1)) score += 40;
	}
	for (let y = 1; y < size; y++) for (let x = 1; x < size; x++) if (code[y][x] === code[y - 1][x] && code[y][x] === code[y][x - 1] && code[y][x] === code[y - 1][x - 1]) score += 3;
	const dark = code.flat().filter(Boolean).length / size ** 2;
	return score + Math.floor(Math.abs(dark * 100 - 50) / 5) * 10;
}
