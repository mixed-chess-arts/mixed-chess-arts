import type { Move } from './types.ts';

const drop = /^([A-Z])@([a-i]\d+)$/;
const boardMove = /^([a-i]\d+)([a-i]\d+)([a-z+])?$/;

/** Turns ffish's text for a move, such as `e7e8q`, `P@e5` or `e2e2`, into a `Move`. */
export function parseMove(uci: string): Move {
	const dropped = drop.exec(uci);
	if (dropped) return { kind: 'drop', uci, piece: dropped[1].toLowerCase(), to: dropped[2] };

	const moved = boardMove.exec(uci);
	if (!moved) throw new Error(`Cannot read move "${uci}"`);

	const [, from, to, promotion] = moved;
	if (from === to) return { kind: 'pass', uci, square: from };
	return promotion ? { kind: 'move', uci, from, to, promotion } : { kind: 'move', uci, from, to };
}
