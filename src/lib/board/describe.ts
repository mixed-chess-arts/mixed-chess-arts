import type { Move, Side, VariantId } from '#lib/rules/index.ts';
import { piecesIn } from '#lib/rules/position.ts';
import type { Text } from '#lib/text/en.ts';
import { pieceName } from '#lib/text/pieces.ts';

/** Says a move in words, for people who can't see the board. `before` and `after` are FENs. */
export function describeMove(text: Text, variant: VariantId, move: Move, before: string, after: string): string {
	const say = text.moves;
	const name = (letter: string) => pieceName(text, variant, letter);
	const side: Side = before.split(' ')[1] === 'w' ? 'white' : 'black';
	if (move.kind === 'pass') return say.pass(side);
	if (move.kind === 'drop') return say.drop(side, name(move.piece), move.to);

	const { from, to } = move;
	const [old, now] = [piecesIn(before), piecesIn(after)];
	const letter = old.get(from)!;
	const files = Math.abs(from.charCodeAt(0) - to.charCodeAt(0));
	if (letter.toLowerCase() === 'k' && files === 2) return say.castle(side, to);

	// En passant takes the pawn beside the one that moves, not one on the square it lands on.
	const beside = to[0] + from.slice(1);
	const passed = letter.toLowerCase() === 'p' && files > 0 && !now.has(beside) ? old.get(beside) : undefined;
	const taken = old.get(to) ?? passed;
	const words = [taken ? say.take(side, name(letter), from, name(taken), to) : say.move(side, name(letter), from, to)];

	const result = now.get(to);
	if (move.promotion && result) words.push(say.becomes(name(result)));
	if (variant === 'atomic' && taken) {
		const lost = [...old].filter(([square]) => !now.has(square) && square !== from && square !== to && !(passed && square === beside));
		words.push(say.explode(lost.map(([square, each]) => say.piece(each === each.toUpperCase() ? 'white' : 'black', name(each), square))));
	}
	return words.join(' ');
}
