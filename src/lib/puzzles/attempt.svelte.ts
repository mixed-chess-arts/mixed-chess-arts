import { describeMove } from '#lib/board/describe.ts';
import type { Text } from '#lib/text/en.ts';
import type { Blast, Game, Move, Rules, Side } from '#lib/rules/index.ts';
import { parseMove } from '#lib/rules/moves.ts';
import { piecesIn } from '#lib/rules/position.ts';
import type { Puzzle } from './index.ts';

/** What an attempt needs to know about a puzzle. */
type Task = Pick<Puzzle, 'variant' | 'position' | 'solution' | 'setup'>;

export interface Snapshot {
	fen: string;
	turn: Side;
	/** Empty unless it is the solver's turn. */
	moves: Move[];
	lastMove: Move | null;
	check: boolean;
	/** Atomic: the explosion the last move caused. */
	blast: Blast | null;
	/** What just happened, in words, for people who can't see the board. */
	news: string;
}

/** `waiting` is while a move is being shown. `solved` and `shown` are the two ways to finish. */
export type Phase = 'waiting' | 'solving' | 'showing' | 'solved' | 'shown';
export type Message = 'watch' | 'start' | 'wrong' | 'right' | 'next' | 'hint' | 'showing' | 'solved' | 'shown';

/** Time to see each move before the next one. */
const pause = 1000;

/** One go at a puzzle. */
export class Attempt {
	readonly solver: Side;
	readonly #text: Text;
	readonly #rules: Rules;
	readonly #puzzle: Task;
	readonly #answer: string[];
	#game: Game;
	/** Which move of the answer comes next. */
	#next = 0;
	#timer: ReturnType<typeof setTimeout> | undefined;
	#news = '';
	now: Snapshot = $state.raw()!;
	phase: Phase = $state('waiting');
	message: Message = $state('watch');
	wrong = $state(0);
	hinted = $state(false);
	/** The piece to move, once a hint has been asked for. A piece to drop has no square. */
	hint: { square: string | null; piece: string } | null = $state.raw(null);

	constructor(text: Text, rules: Rules, puzzle: Task) {
		this.#text = text;
		this.#rules = rules;
		this.#puzzle = puzzle;
		this.#answer = puzzle.solution;
		this.solver = puzzle.position.split(' ')[1] === 'w' ? 'white' : 'black';
		this.#game = this.#newGame();
		this.#begin();
	}

	play(uci: string): void {
		if (this.phase !== 'solving' || !this.#push(uci)) return;
		this.hint = null;
		const last = this.#answer.length - this.#next <= 2;
		// At the end any win will do. Before that, only one move is right.
		const right = uci === this.#answer[this.#next] || (last && this.#hasWon());
		if (!right) {
			this.wrong++;
			this.#show('waiting', 'wrong');
			this.#later(() => {
				this.#game.undo();
				this.#news = this.#text.moves.takenBack;
				this.#show('solving', 'wrong');
			});
			return;
		}
		this.#next++;
		if (last && this.#game.status().over) return this.#show('solved', 'solved');
		this.#show('waiting', 'right');
		this.#later(() => {
			if (last) {
				// Antichess: the reply takes the last piece. After a different win, any reply does.
				this.#play(uci === this.#answer[this.#next - 1] ? this.#answer[this.#next] : this.#game.legalMoves()[0].uci);
				return this.#show('solved', 'solved');
			}
			this.#playAnswer();
			this.#show('solving', 'next');
		});
	}

	/** Whether the solver has won, or wins whatever the reply. */
	#hasWon(): boolean {
		const won = () => {
			const status = this.#game.status();
			return status.over && status.winner === this.solver;
		};
		if (this.#game.status().over) return won();
		return this.#game.legalMoves().every((reply) => {
			this.#game.play(reply.uci);
			const lost = won();
			this.#game.undo();
			return lost;
		});
	}

	askHint(): void {
		if (this.phase !== 'solving') return;
		const move = parseMove(this.#answer[this.#next]);
		if (move.kind === 'pass') return;
		this.hint = move.kind === 'drop' ? { square: null, piece: move.piece } : { square: move.from, piece: piecesIn(this.#game.fen()).get(move.from)! };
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
		this.#game = this.#newGame();
		this.#begin();
	}

	dispose(): void {
		clearTimeout(this.#timer);
		this.#game.dispose();
	}

	/** Starts one move early if we know the opponent's last move, so it can be shown. */
	#newGame(): Game {
		const { variant, position, setup } = this.#puzzle;
		return this.#rules.newGame(variant, setup?.position ?? position);
	}

	#begin(): void {
		this.#next = 0;
		this.wrong = 0;
		this.hinted = false;
		this.hint = null;
		this.#news = '';
		const { setup } = this.#puzzle;
		if (!setup) return this.#show('solving', 'start');
		this.#show('waiting', 'watch');
		this.#later(() => {
			this.#play(setup.move);
			this.#show('solving', 'start');
		});
	}

	#playAnswer(): void {
		this.#play(this.#answer[this.#next++]);
	}

	#play(uci: string): void {
		if (!this.#push(uci)) throw new Error(`Not a legal move in this puzzle: ${uci}`);
	}

	#push(uci: string): boolean {
		const before = this.#game.fen();
		if (!this.#game.play(uci)) return false;
		this.#news = describeMove(this.#text, this.#puzzle.variant, this.#game.lastMove()!, before, this.#game.fen());
		return true;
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
			check: game.status().check,
			blast: game.lastBlast(),
			news: this.#news
		};
	}
}
