import { describeMove } from '#lib/board/describe.ts';
import { gameFinished, gameStarted } from '#lib/games/finished.ts';
import { recordOf, type GameRecord } from '#lib/games/record.ts';
import type { Text } from '#lib/text/en.ts';
import type { Blast, Game, Move, Rules, Side, VariantId } from '#lib/rules/index.ts';
import { otherSide } from '#lib/rules/types.ts';
import { snapshot, type Snapshot } from './snapshot.ts';

interface MatchSnapshot extends Snapshot {
	/** Whether a person has played a move that can be taken back. */
	canUndo: boolean;
}

export interface Computer {
	side: Side;
	/**
	 * Read what you need from `game` before waiting for anything. It may change or go away.
	 * `signal` says when the answer is no longer wanted.
	 */
	choose: (game: Game, signal: AbortSignal) => string | Promise<string>;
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
	readonly #text: Text;
	readonly #rules: Rules;
	readonly #variant: VariantId;
	readonly #choose: Computer['choose'] | undefined;
	#game: Game;
	/** Where each game begins, if not in the usual place. */
	#start: string | undefined;
	/** Cancelled by every change, so a reply to an older position is stopped and ignored. */
	#thinking = new AbortController();
	/** Whether this game has finished before. Taking a move back and ending it again doesn't count twice. */
	#finished = false;
	/** The same for its first move. */
	#started = false;
	/** The side the computer plays, if any. */
	computer: Side | undefined = $state();
	now: MatchSnapshot = $state.raw()!;
	/** The computer could not reply. `retry()` asks it again. */
	stuck = $state(false);

	constructor(text: Text, rules: Rules, variant: VariantId, computer?: Computer) {
		this.#text = text;
		this.#rules = rules;
		this.#variant = variant;
		this.#choose = computer?.choose;
		this.computer = computer?.side;
		this.#game = rules.newGame(variant);
		this.#refresh();
	}

	play(uci: string): boolean {
		const move = this.#game.legalMoves().find((legal) => legal.uci === uci);
		const before = this.#game.fen();
		if (!move || !this.#game.play(uci)) return false;
		this.#refresh(describeMove(this.#text, this.#variant, move, before, this.#game.fen()), move, this.#game.lastBlast());
		return true;
	}

	undo(): void {
		if (!this.now.canUndo || !this.#game.undo()) return;
		// Against the computer, go back to your own last turn.
		if (this.#game.turn() === this.computer) this.#game.undo();
		this.#refresh(this.#text.moves.takenBack, this.#game.lastMove());
	}

	/** Starts again, with the computer on another side or from another position if you say so. */
	restart(computer = this.computer, start = this.#start): void {
		this.#game.dispose();
		this.computer = computer;
		this.#start = start;
		this.#finished = false;
		this.#started = false;
		this.#game = this.#rules.newGame(this.#variant, start);
		this.#refresh(this.#text.moves.newGame);
	}

	retry(): void {
		if (this.stuck) this.#reply(0);
	}

	/** The game so far, as plain data. */
	record(details: Pick<GameRecord, 'players' | 'from'>): GameRecord {
		return recordOf(this.#game, details);
	}

	dispose(): void {
		this.#thinking.abort();
		this.#game.dispose();
	}

	#refresh(news = '', lastMove: Move | null = null, blast: Blast | null = null): void {
		const game = this.#game;
		const status = game.status();
		const waiting = !status.over && status.turn === this.computer;
		const canUndo = game.history().length > (this.computer === 'white' ? 1 : 0);
		this.now = { ...snapshot(game, { news, lastMove, blast, waiting }), canUndo };

		this.#thinking.abort();
		this.stuck = false;
		// The computer may move first. The game only counts once a person has moved.
		if (canUndo && !this.#started) {
			this.#started = true;
			gameStarted({ variant: this.#variant, from: this.computer ? 'computer' : 'friend' });
		}
		if (status.over && !this.#finished) {
			this.#finished = true;
			const { winner, reason } = status;
			gameFinished({ variant: this.#variant, result: { winner, reason }, you: this.computer ? otherSide(this.computer) : null, from: this.computer ? 'computer' : 'friend' });
		}
		if (waiting) this.#reply(blast ? thinkingTimeAfterBlast : thinkingTime);
	}

	async #reply(pause: number): Promise<void> {
		this.#thinking.abort();
		const { signal } = (this.#thinking = new AbortController());
		this.stuck = false;
		try {
			await wait(Math.min(slide, pause));
			if (signal.aborted) return;
			const [uci] = await Promise.all([this.#choose!(this.#game, signal), wait(pause - slide)]);
			if (signal.aborted) return;
			if (!this.play(uci)) throw new Error(`The computer chose an illegal move: ${uci}`);
		} catch (error) {
			if (signal.aborted) return;
			console.error(error);
			this.stuck = true;
		}
	}
}
