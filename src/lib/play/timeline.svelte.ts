import { describeMove } from '#lib/board/describe.ts';
import type { Game } from '#lib/rules/index.ts';
import type { Text } from '#lib/text/en.ts';
import { snapshot, type Snapshot } from './snapshot.ts';

/**
 * A game you can step through. Show `now` in `GameScreen.svelte`. A move played part way through
 * replaces the ones that came after it, so keep the game's record if you need the way back.
 */
export class Timeline {
	readonly #text: Text;
	readonly #game: Game;
	/** Every move, including those after the position on show. */
	moves: readonly string[] = $state.raw([]);
	/** How many moves have been played in the position on show. 0 is the start. */
	at = $state(0);
	now: Snapshot = $state.raw()!;

	/** Takes over a game from `openRecord` or `newGame`, and shows its last position. `dispose()` frees it. */
	constructor(text: Text, game: Game) {
		this.#text = text;
		this.#game = game;
		this.moves = game.history();
		this.#show(false);
	}

	/** Goes to the position after this many moves. Anything past either end stops there. */
	go(to: number): void {
		const target = Math.max(0, Math.min(this.moves.length, to));
		const from = this.at;
		if (target === from) return;
		for (let n = from; n > target; n--) this.#game.undo();
		for (const move of this.moves.slice(from, target)) this.#game.play(move);
		this.#show(target === from + 1);
	}

	/** Returns false, and changes nothing, if the move is not legal here. */
	play(uci: string): boolean {
		if (uci !== this.moves[this.at]) {
			if (!this.#game.play(uci)) return false;
			this.moves = this.#game.history();
			this.#show(true);
		} else this.go(this.at + 1);
		return true;
	}

	dispose(): void {
		this.#game.dispose();
	}

	/** An explosion is shown only when its move has just been played. */
	#show(forward: boolean): void {
		const game = this.#game;
		const lastMove = game.lastMove();
		this.at = game.history().length;
		let news = '';
		if (lastMove) {
			const after = game.fen();
			game.undo();
			const before = game.fen();
			game.play(lastMove.uci);
			news = describeMove(this.#text, game.variant, lastMove, before, after);
		}
		this.now = snapshot(game, { news, lastMove, blast: forward ? game.lastBlast() : null });
	}
}
