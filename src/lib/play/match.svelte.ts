import { chooseMove } from './opponent.ts';
import type { Blast, Game, Move, Rules, Side, Status, VariantId } from '#lib/rules/index.ts';

export interface Snapshot {
	fen: string;
	turn: Side;
	status: Status;
	/** What the person at the screen may play. Empty while the computer is thinking. */
	moves: Move[];
	lastMove: Move | null;
	/** Set only just after an explosion, so taking a move back does not replay an old one. */
	blast: Blast | null;
}

/** Pauses before the computer replies, so you can see what your own move did. */
const thinkingTime = 600;
const thinkingTimeAfterBlast = 1400;

/**
 * A game a page can show. `Game` is a plain object that Svelte cannot watch, so after every
 * change this copies what the page needs into `now`, which it can. Files that use $state outside
 * a component must end in `.svelte.ts`.
 */
export class Match {
	readonly #rules: Rules;
	readonly #variant: VariantId;
	/** The side the computer plays, if any. */
	readonly computer: Side | undefined;
	#game: Game;
	#reply: ReturnType<typeof setTimeout> | undefined;
	now: Snapshot = $state.raw()!;

	constructor(rules: Rules, variant: VariantId, computer?: Side) {
		this.#rules = rules;
		this.#variant = variant;
		this.computer = computer;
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
		// Against the computer, go back to your own last turn.
		if (this.#game.turn() === this.computer) this.#game.undo();
		this.#refresh(this.#game.lastMove());
	}

	restart(): void {
		this.#game.dispose();
		this.#game = this.#rules.newGame(this.#variant);
		this.#refresh();
	}

	dispose(): void {
		clearTimeout(this.#reply);
		this.#game.dispose();
	}

	#refresh(lastMove: Move | null = null, blast: Blast | null = null): void {
		const game = this.#game;
		const status = game.status();
		const waiting = !status.over && status.turn === this.computer;
		const moves = waiting ? [] : game.legalMoves();
		this.now = { fen: game.fen(), turn: game.turn(), status, moves, lastMove, blast };

		clearTimeout(this.#reply);
		if (waiting) {
			this.#reply = setTimeout(() => this.play(chooseMove(game)), blast ? thinkingTimeAfterBlast : thinkingTime);
		}
	}
}
