import type { Hands } from './types.ts';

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

/** Reads the captured pieces from a shogi FEN, which lists them in brackets. Capitals are White's. */
export function handsIn(fen: string): Hands {
	const letters = [...(/\[(.*)\]/.exec(fen)?.[1] ?? '')];
	return {
		white: letters.filter((letter) => /[A-Z]/.test(letter)).map((letter) => letter.toLowerCase()),
		black: letters.filter((letter) => /[a-z]/.test(letter))
	};
}
