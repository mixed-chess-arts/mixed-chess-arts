import type { Blast, Game, Move, Rules, Side, Status, VariantId } from '#lib/rules/index.ts';

export interface Snapshot {
	fen: string;
	turn: Side;
	status: Status;
	moves: Move[];
	lastMove: Move | null;
	/** Set only just after an explosion, so taking a move back does not replay an old one. */
	blast: Blast | null;
}

/**
 * A game a page can show. `Game` is a plain object that Svelte cannot watch, so after every
 * change this copies what the page needs into `now`, which it can. Files that use $state outside
 * a component must end in `.svelte.ts`.
 */
export class Match {
	readonly #rules: Rules;
	readonly #variant: VariantId;
	#game: Game;
	now: Snapshot = $state.raw()!;

	constructor(rules: Rules, variant: VariantId) {
		this.#rules = rules;
		this.#variant = variant;
		this.#game = rules.newGame(variant);
		this.#refresh();
	}

	play(uci: string): boolean {
		const move = this.#game.legalMoves().find((legal) => legal.uci === uci);
		if (!move || !this.#game.play(uci)) return false;
		this.#refresh(move, this.#game.lastBlast());
		return true;
	}

	undo(): void {
		if (!this.#game.undo()) return;
		this.#refresh(this.#game.lastMove());
	}

	restart(): void {
		this.#game.dispose();
		this.#game = this.#rules.newGame(this.#variant);
		this.#refresh();
	}

	dispose(): void {
		this.#game.dispose();
	}

	#refresh(lastMove: Move | null = null, blast: Blast | null = null): void {
		const game = this.#game;
		this.now = { fen: game.fen(), turn: game.turn(), status: game.status(), moves: game.legalMoves(), lastMove, blast };
	}
}
