import type { Board, FairyStockfish } from 'ffish-es6';
import { janggiPoints } from './janggi.ts';
import { parseMove } from './moves.ts';
import { piecesIn } from './position.ts';
import type { Blast, EndReason, Hands, Move, Side, Status, VariantId } from './types.ts';

/**
 * One game. Every ruling comes from ffish: this class only asks questions and names the answers.
 * Call `dispose()` when finished, because ffish's memory is not cleaned up by the browser.
 */
export class Game {
	readonly variant: VariantId;
	/** The position it began from, if not the usual one. */
	readonly start: string | undefined;
	readonly #ffish: FairyStockfish;
	readonly #board: Board;
	readonly #played: string[] = [];
	#disposed = false;

	/** Use `rules.newGame()` rather than calling this directly. */
	constructor(ffish: FairyStockfish, variant: VariantId, fen?: string) {
		if (fen !== undefined && ffish.validateFen(fen, variant) !== 1) {
			throw new Error(`Not a valid ${variant} position: ${fen}`);
		}
		this.variant = variant;
		this.start = fen;
		this.#ffish = ffish;
		this.#board = fen === undefined ? new ffish.Board(variant) : new ffish.Board(variant, fen);
	}

	/** The moves available now. Empty once the game is over. */
	legalMoves(): Move[] {
		return this.#legalUci().map(parseMove);
	}

	/** Antichess: whether the side to move can capture, which means it has to. */
	mustCapture(): boolean {
		if (this.variant !== 'antichess') return false;
		const moves = this.#legalUci();
		return moves.length > 0 && moves.every((uci) => this.#board.isCapture(uci));
	}

	/** Janggi: the kings face each other, and the side to move may still pass. ffish also calls this check. */
	facingKings(): boolean {
		if (this.variant !== 'janggi' || !this.#live().isBikjang()) return false;
		return this.legalMoves().some((move) => move.kind === 'pass');
	}

	/** Janggi: what each side's pieces add up to. Null in every other variant. */
	points(): Record<Side, number> | null {
		return this.variant === 'janggi' ? janggiPoints(this.fen()) : null;
	}

	/** Plays a move. Returns false, and changes nothing, if it is not legal. */
	play(uci: string): boolean {
		const board = this.#live();
		// Only this move is tested as a pawn drop. Testing them all makes replaying a long shogi game very slow.
		if (this.#isOver() || !board.legalMoves().split(' ').includes(uci) || !uci) return false;
		if (this.variant === 'shogi' && this.#isLosingPawnDrop(uci)) return false;
		board.push(uci);
		this.#played.push(uci);
		return true;
	}

	/** How people write a legal move, such as `Nf3` or `P@e5`, with `+` for check and `#` for checkmate. */
	san(uci: string): string {
		return this.#live().sanMove(uci);
	}

	/** Takes back the last move. Returns false if there is none. */
	undo(): boolean {
		const board = this.#live();
		if (this.#played.length === 0) return false;
		board.pop();
		this.#played.pop();
		return true;
	}

	/** Moves played so far, oldest first. */
	history(): string[] {
		this.#live();
		return [...this.#played];
	}

	/** The last move played, or null at the start. */
	lastMove(): Move | null {
		const last = this.history().at(-1);
		return last === undefined ? null : parseMove(last);
	}

	/**
	 * Atomic: what the last move blew up, or null if it was not a capture. Found by comparing
	 * ffish's position before and after the move, so pawns that survive are already left out.
	 */
	lastBlast(): Blast | null {
		const board = this.#live();
		const last = this.#played.at(-1);
		if (this.variant !== 'atomic' || last === undefined) return null;

		const after = piecesIn(board.fen());
		board.pop();
		const wasCapture = board.isCapture(last);
		const before = piecesIn(board.fen());
		board.push(last);
		if (!wasCapture) return null;

		const move = parseMove(last);
		if (move.kind !== 'move') return null;
		return { centre: move.to, emptied: [...before.keys()].filter((square) => !after.has(square)) };
	}

	turn(): Side {
		return this.#live().turn() ? 'white' : 'black';
	}

	fen(): string {
		return this.#live().fen();
	}

	hands(): Hands {
		const board = this.#live();
		return { white: [...board.pocket(true)], black: [...board.pocket(false)] };
	}

	status(): Status {
		const board = this.#live();
		const check = board.isCheck();
		if (!this.#isOver()) return { over: false, turn: this.turn(), check };
		return { over: true, winner: this.#winner(), reason: this.#reason(), check };
	}

	/** Frees ffish's memory. The game cannot be used afterwards. */
	dispose(): void {
		if (this.#disposed) return;
		this.#disposed = true;
		this.#board.delete();
	}

	#live(): Board {
		if (this.#disposed) throw new Error('This game has been disposed');
		return this.#board;
	}

	#legalUci(): string[] {
		const board = this.#live();
		if (this.#isOver()) return [];
		const moves = board.legalMoves().split(' ').filter(Boolean);
		return this.variant === 'shogi' ? moves.filter((uci) => !this.#isLosingPawnDrop(uci)) : moves;
	}

	/**
	 * Shogi forbids dropping a pawn to give checkmate. ffish offers the drop, then scores it as a
	 * loss for whoever made it. So try each pawn drop, and leave out any that ffish scores that way.
	 */
	#isLosingPawnDrop(uci: string): boolean {
		if (!uci.startsWith('P@')) return false;
		const board = this.#board;
		const lost = board.turn() ? '0-1' : '1-0';
		board.push(uci);
		const forbidden = board.numberLegalMoves() === 0 && board.result() === lost;
		board.pop();
		return forbidden;
	}

	/**
	 * `true` asks ffish to claim draws. Without it, ffish lets a game run on past
	 * repetitions and move limits.
	 */
	#isOver(): boolean {
		return this.#live().isGameOver(true);
	}

	#winner(): Side | null {
		const board = this.#board;
		const onPoints = this.variant === 'janggi' && board.isInsufficientMaterial();
		const result = onPoints ? this.#resultAfterPassing() : board.result(true);
		if (result === '1-0') return 'white';
		if (result === '0-1') return 'black';
		if (result === '1/2-1/2') return null;
		throw new Error(`Unexpected result "${result}"`);
	}

	/**
	 * Tournament janggi has no draws, but ffish calls one when neither side can force a win.
	 * It does count the points once both sides pass, so try that and take the moves back.
	 */
	#resultAfterPassing(): string {
		const board = this.#board;
		let passes = 0;
		while (passes < 2) {
			const pass = board.legalMoves().split(' ').find((uci) => uci && parseMove(uci).kind === 'pass');
			if (!pass) break;
			board.push(pass);
			passes++;
		}
		const result = board.result(true);
		for (; passes > 0; passes--) board.pop();
		return result;
	}

	/** ffish gives a result but no reason, so work it out from its other answers. */
	#reason(): EndReason {
		const board = this.#board;

		if (board.numberLegalMoves() === 0) {
			if (board.isCheck()) return 'checkmate';
			if (this.variant === 'atomic' && !this.#bothKingsOnBoard()) return 'king-exploded';
			if (this.variant === 'antichess' && !this.#bothSidesHavePieces()) return 'no-pieces';
			if (this.variant === 'janggi' && this.#lastMoveWasPass()) {
				return board.isBikjang() ? 'facing-kings' : 'both-passed';
			}
			return 'stalemate';
		}

		if (board.isInsufficientMaterial()) return 'insufficient-material';
		return this.#isOverWithoutHistory() ? 'move-limit' : 'repetition';
	}

	/**
	 * Sets up the same position with no past. The move counter is part of the position, so a
	 * move limit still ends the game there. A repetition does not.
	 */
	#isOverWithoutHistory(): boolean {
		const fresh = new this.#ffish.Board(this.variant, this.#board.fen());
		try {
			return fresh.isGameOver(true);
		} finally {
			fresh.delete();
		}
	}

	#placement(): string {
		return this.#board.fen().split(' ')[0];
	}

	#bothKingsOnBoard(): boolean {
		const placement = this.#placement();
		return placement.includes('K') && placement.includes('k');
	}

	#bothSidesHavePieces(): boolean {
		const placement = this.#placement();
		return /[A-Z]/.test(placement) && /[a-z]/.test(placement);
	}

	#lastMoveWasPass(): boolean {
		const last = this.#played.at(-1);
		return last !== undefined && parseMove(last).kind === 'pass';
	}
}
