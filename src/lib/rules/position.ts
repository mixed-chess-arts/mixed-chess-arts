/**
 * Reads where the pieces are from a FEN. Capitals are White's, and a shogi piece that has
 * promoted starts with `+`.
 */
export function piecesIn(fen: string): Map<string, string> {
	const placement = fen.split(' ')[0].replace(/\[.*\]$/, '');
	const rows = placement.split('/');
	const pieces = new Map<string, string>();
	rows.forEach((row, y) => {
		let x = 0;
		for (const [token] of row.matchAll(/\d+|\+?[A-Za-z]/g)) {
			if (/\d/.test(token)) x += Number(token);
			else pieces.set('abcdefghi'[x++] + String(rows.length - y), token);
		}
	});
	return pieces;
}
