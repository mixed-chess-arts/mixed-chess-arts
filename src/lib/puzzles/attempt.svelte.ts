import type { Game, Move, Rules, Side } from '#lib/rules/index.ts';
import { piecesIn } from '#lib/rules/position.ts';
import type { Puzzle } from './index.ts';

export interface Snapshot {
	fen: string;
	turn: Side;
	/** Empty unless it is the solver's turn. */
	moves: Move[];
	lastMove: Move | null;
	check: boolean;
}

/** `waiting` is while a move is being shown. `solved` and `shown` are the two ways to finish. */
export type Phase = 'waiting' | 'solving' | 'showing' | 'solved' | 'shown';
export type Message = 'watch' | 'start' | 'wrong' | 'right' | 'next' | 'hint' | 'showing' | 'solved' | 'shown';

/** Time to see each move before the next one. */
const pause = 1000;

/** One go at a puzzle. */
export class Attempt {
	readonly solver: Side;
	readonly #rules: Rules;
	readonly #answer: string[];
	readonly #fen: string;
	#game: Game;
	/** Which move of the answer comes next. */
	#next = 0;
	#timer: ReturnType<typeof setTimeout> | undefined;
	now: Snapshot = $state.raw()!;
	phase: Phase = $state('waiting');
	message: Message = $state('watch');
	wrong = $state(0);
	hinted = $state(false);
	/** The piece to move, once a hint has been asked for. */
	hint: { square: string; piece: string } | null = $state.raw(null);

	constructor(rules: Rules, puzzle: Puzzle) {
		this.#rules = rules;
		this.#fen = puzzle.fen;
		this.#answer = puzzle.moves.split(' ');
		this.#game = rules.newGame('chess', puzzle.fen);
		this.solver = this.#game.turn() === 'white' ? 'black' : 'white';
		this.#begin();
	}

	play(uci: string): void {
		if (this.phase !== 'solving' || !this.#game.play(uci)) return;
		this.hint = null;
		const last = this.#next === this.#answer.length - 1;
		const status = this.#game.status();
		// At the end any checkmate will do. Before that there is only one right move.
		const right = uci === this.#answer[this.#next] || (last && status.over && status.reason === 'checkmate');
		if (!right) {
			this.wrong++;
			this.#show('waiting', 'wrong');
			this.#later(() => {
				this.#game.undo();
				this.#show('solving', 'wrong');
			});
			return;
		}
		this.#next++;
		if (last) return this.#show('solved', 'solved');
		this.#show('waiting', 'right');
		this.#later(() => {
			this.#playAnswer();
			this.#show('solving', 'next');
		});
	}

	askHint(): void {
		if (this.phase !== 'solving') return;
		const square = this.#answer[this.#next].slice(0, 2);
		this.hint = { square, piece: piecesIn(this.#game.fen()).get(square)!.toLowerCase() };
		this.hinted = true;
		this.message = 'hint';
	}

	showAnswer(): void {
		if (this.phase !== 'solving') return;
		this.hint = null;
		const step = () => {
			this.#playAnswer();
			if (this.#next === this.#answer.length) return this.#show('shown', 'shown');
			this.#show('showing', 'showing');
			this.#later(step);
		};
		step();
	}

	restart(): void {
		this.dispose();
		this.#game = this.#rules.newGame('chess', this.#fen);
		this.#begin();
	}

	dispose(): void {
		clearTimeout(this.#timer);
		this.#game.dispose();
	}

	#begin(): void {
		this.#next = 0;
		this.wrong = 0;
		this.hinted = false;
		this.hint = null;
		this.#show('waiting', 'watch');
		this.#later(() => {
			this.#playAnswer();
			this.#show('solving', 'start');
		});
	}

	#playAnswer(): void {
		const uci = this.#answer[this.#next++];
		if (!this.#game.play(uci)) throw new Error(`Not a legal move in this puzzle: ${uci}`);
	}

	#later(action: () => void): void {
		this.#timer = setTimeout(action, pause);
	}

	#show(phase: Phase, message: Message): void {
		const game = this.#game;
		this.phase = phase;
		this.message = message;
		this.now = {
			fen: game.fen(),
			turn: game.turn(),
			moves: phase === 'solving' ? game.legalMoves() : [],
			lastMove: game.lastMove(),
			check: game.status().check
		};
	}
}
