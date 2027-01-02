/** Where everything on the badge goes, in a box of 100 by 100. The sizes are from design/screens/Badge.dc.html. */
const centre = { x: 50, y: 51.5 };
const radius = 44;

const at = (turn: number, distance: number) => {
	const angle = (turn * 2 * Math.PI) / 7;
	return { x: centre.x + distance * Math.sin(angle), y: centre.y - distance * Math.cos(angle) };
};

/** Side `n` of seven, clockwise from the top. `gap` is how far it stops short of each corner. */
export function sideAt(n: number, gap: number): { x1: number; y1: number; x2: number; y2: number } {
	const [a, b] = [at(n, radius), at(n + 1, radius)];
	const part = gap / Math.hypot(b.x - a.x, b.y - a.y);
	const along = (t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
	const [start, end] = [along(part), along(1 - part)];
	return { x1: start.x, y1: start.y, x2: end.x, y2: end.y };
}

/** The middle of a variant's symbol, just inside its side. */
export const symbolAt = (n: number) => at(n + 0.5, 27);
export const symbolSize = 11;

/** How thick each kind of side is. An outline is a thick black line with a white one inside it. */
export const lines = { empty: { width: 2, gap: 3, colour: '#8c8c8c' }, solid: { width: 7, gap: 3, colour: '#000' }, inside: { width: 3.6, gap: 4.7, colour: '#fff' } } as const;

export const dot = { ...centre, radius: 9 };
