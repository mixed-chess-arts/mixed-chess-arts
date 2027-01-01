import type { GameRecord } from '#lib/games/record.ts';
import { Timeline } from '#lib/play/timeline.svelte.ts';
import type { Rules } from '#lib/rules/index.ts';
import type { Text } from '#lib/text/en.ts';
import { moveNames } from './names.ts';
import { openGame } from './open.ts';

/**
 * A game you can step through and try other moves in. `Timeline` holds the moves on show. This
 * remembers the game itself, so there is always a way back to it.
 */
export class Explorer {
	readonly record: GameRecord;
	readonly #rules: Rules;
	readonly #timeline: Timeline;
	/** It came with moves, so nothing may be added to it. An empty board's game grows as you play. */
	readonly #fixed: boolean;
	/** The game's own moves, whatever is being tried. */
	game: readonly string[] = $state.raw([]);
	/** How many of the moves on show are the game's own, or null if they all are. */
	branch = $derived.by(() => {
		const at = this.moves.findIndex((move, index) => move !== this.game[index]);
		return at < 0 ? null : at;
	});
	/** As people write them. Null for a pass. */
	names = $derived.by(() => moveNames(this.#rules, this.record.variant, this.record.start, this.moves));

	/** Throws an `OpenError` if the record can't be opened. */
	constructor(text: Text, rules: Rules, record: GameRecord) {
		this.record = record;
		this.#rules = rules;
		this.#timeline = new Timeline(text, openGame(rules, record));
		this.#fixed = record.moves.length > 0;
		this.game = this.#timeline.moves;
	}

	/** The moves on show: the game's own, or some of them and then others. */
	get moves(): readonly string[] {
		return this.#timeline.moves;
	}

	get at(): number {
		return this.#timeline.at;
	}

	get now(): Timeline['now'] {
		return this.#timeline.now;
	}

	go(to: number): void {
		this.#timeline.go(to);
	}

	/** Returns false, and changes nothing, if the move is not legal here. */
	play(uci: string): boolean {
		const grows = !this.#fixed && this.branch === null && this.at === this.moves.length;
		if (!this.#timeline.play(uci)) return false;
		if (grows) this.game = this.moves;
		return true;
	}

	/** Puts a line of moves after this position and plays the first, so you can step through the rest. */
	follow(line: readonly string[]): void {
		const from = this.at;
		for (const move of line) if (!this.#timeline.play(move)) break;
		this.#timeline.go(from + 1);
	}

	/** Back to the game itself, at the place where the other moves left it. */
	back(): void {
		if (this.branch === null) return;
		this.#timeline.go(Math.min(this.at, this.branch));
		this.#timeline.moves = this.game;
	}

	dispose(): void {
		this.#timeline.dispose();
	}
}
