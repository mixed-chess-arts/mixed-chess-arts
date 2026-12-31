import type { Blast, Game, Move, Rules, Side, Status, VariantId } from '#lib/rules/index.ts';

export interface Snapshot {
	fen: string;
	turn: Side;
	status: Status;
	/** What the person at the screen may play. Empty while the computer is thinking. */
	moves: Move[];
	lastMove: Move | null;
	/** Antichess: the person at the screen has to capture. */
	mustCapture: boolean;
	/** Set only just after an explosion, so taking a move back does not replay an old one. */
	blast: Blast | null;
	/** Whether a person has played a move that can be taken back. */
	canUndo: boolean;
}

export interface Computer {
	side: Side;
	/** Read what you need from `game` before waiting for anything. It may change or go away. */
	choose: (game: Game) => string | Promise<string>;
}

/** Time for a piece to finish sliding before any heavy work starts. */
const slide = 250;
/** The least time before the computer replies, so you can see what your own move did. */
const thinkingTime = 600;
const thinkingTimeAfterBlast = 1400;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * A game a page can show. `Game` is a plain object that Svelte cannot watch, so after every
 * change this copies what the page needs into `now`, which it can. Files that use $state outside
 * a component must end in `.svelte.ts`.
 */
export class Match {
	readonly #rules: Rules;
	readonly #variant: VariantId;
	readonly #choose: Computer['choose'] | undefined;
	#game: Game;
	/** Goes up with every change, so a reply to an older position can be ignored. */
	#change = 0;
	/** The side the computer plays, if any. */
	computer: Side | undefined = $state();
	now: Snapshot = $state.raw()!;
	/** The computer could not reply. `retry()` asks it again. */
	stuck = $state(false);

	constructor(rules: Rules, variant: VariantId, computer?: Computer) {
		this.#rules = rules;
		this.#variant = variant;
		this.#choose = computer?.choose;
		this.computer = computer?.side;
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
		if (!this.now.canUndo || !this.#game.undo()) return;
		// Against the computer, go back to your own last turn.
		if (this.#game.turn() === this.computer) this.#game.undo();
		this.#refresh(this.#game.lastMove());
	}

	/** Starts again, with the computer on another side if you say so. */
	restart(computer = this.computer): void {
		this.#game.dispose();
		this.computer = computer;
		this.#game = this.#rules.newGame(this.#variant);
		this.#refresh();
	}

	retry(): void {
		if (this.stuck) this.#reply(0);
	}

	dispose(): void {
		this.#change++;
		this.#game.dispose();
	}

	#refresh(lastMove: Move | null = null, blast: Blast | null = null): void {
		const game = this.#game;
		const status = game.status();
		const waiting = !status.over && status.turn === this.computer;
		const moves = waiting ? [] : game.legalMoves();
		const canUndo = game.history().length > (this.computer === 'white' ? 1 : 0);
		const mustCapture = !waiting && game.mustCapture();
		this.now = { fen: game.fen(), turn: game.turn(), status, moves, lastMove, mustCapture, blast, canUndo };

		this.#change++;
		this.stuck = false;
		if (waiting) this.#reply(blast ? thinkingTimeAfterBlast : thinkingTime);
	}

	async #reply(pause: number): Promise<void> {
		const change = ++this.#change;
		this.stuck = false;
		try {
			await wait(Math.min(slide, pause));
			if (change !== this.#change) return;
			const [uci] = await Promise.all([this.#choose!(this.#game), wait(pause - slide)]);
			if (change !== this.#change) return;
			if (!this.play(uci)) throw new Error(`The computer chose an illegal move: ${uci}`);
		} catch (error) {
			if (change !== this.#change) return;
			console.error(error);
			this.stuck = true;
		}
	}
}
