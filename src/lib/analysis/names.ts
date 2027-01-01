/** Moves as people write them, such as `Nf3`. ffish does the writing, so the rules stay in one place. */
import type { Game, Rules, VariantId } from '#lib/rules/index.ts';

/** ffish calls chaturanga's elephant B and its minister Q. */
const own = (variant: VariantId, san: string) =>
	variant === 'chaturanga' ? san.replace(/^B/, 'E').replace(/^Q/, 'M').replace('=Q', '=M') : san;

/** A legal move, for showing. Null for a pass, which each language has its own word for. */
export function moveName(game: Game, uci: string): string | null {
	const pass = game.legalMoves().some((move) => move.uci === uci && move.kind === 'pass');
	return pass ? null : own(game.variant, game.san(uci));
}

/** The names of a whole game's moves. Stops at the first that is not legal. */
export function moveNames(rules: Rules, variant: VariantId, start: string | undefined, moves: readonly string[]): (string | null)[] {
	const game = rules.newGame(variant, start);
	try {
		const names: (string | null)[] = [];
		for (const move of moves) {
			const name = moveName(game, move);
			if (!game.play(move)) break;
			names.push(name);
		}
		return names;
	} finally {
		game.dispose();
	}
}

/** Leaves out what people write differently or forget: check marks, comments such as `!?`, `x` and `=`. */
const plain = (name: string) => name.replace(/[+#!?]+$/, '').replace(/^0-0-0$|^o-o-o$/, 'O-O-O').replace(/^0-0$|^o-o$/, 'O-O').replace(/[x=]/g, '');

/** Finds the legal move someone wrote, as `Nf3` or as `g1f3`. Undefined if there is none, or if it could be two. */
export function matchMove(game: Game, text: string): string | undefined {
	const legal = game.legalMoves();
	const exact = legal.find((move) => move.uci === text);
	if (exact) return exact.uci;
	if (/^(?:--|pass)$/i.test(text)) return legal.find((move) => move.kind === 'pass')?.uci;
	const wanted = plain(text);
	const found = legal.filter(({ uci }) => {
		const san = game.san(uci);
		return plain(san) === wanted || plain(own(game.variant, san)) === wanted;
	});
	return found.length === 1 ? found[0].uci : undefined;
}
