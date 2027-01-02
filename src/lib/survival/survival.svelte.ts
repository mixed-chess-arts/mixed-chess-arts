import { describeMove } from '#lib/board/describe.ts';
import { forgetEngine, isCancelled, loadEngine, pickMove } from '#lib/engine/index.ts';
import { timeLeft } from '#lib/games/clock.ts';
import { gameFinished, gameStarted } from '#lib/games/finished.ts';
import { openRecord, RecordError } from '#lib/games/record.ts';
import { snapshot, type Snapshot } from '#lib/play/snapshot.ts';
import { loadRules, type Game, type Result, type Side, type VariantId } from '#lib/rules/index.ts';
import { otherSide } from '#lib/rules/types.ts';
import { forget, keep, recall } from '#lib/saving/index.ts';
import type { Text } from '#lib/text/en.ts';
import { ladder } from './ladder.ts';
import {
	finish, newRun, played, readBests, readRun, score, startClock, startGame, stop, stopClock, timeIsUp, todaysRun, withScore, writeBests,
	writeRun, type Bests, type Choice, type Run
} from './run.ts';

const runKey = 'survival-run';
const bestsKey = 'survival-bests';

/** The challenger takes about a second, so it feels like someone is there. Longer after a blast, so you can watch it. */
const pace = (blast: boolean) => (blast ? 1600 : 800) + Math.random() * 400;
/** Time for a piece to finish sliding before any heavy work starts. */
const slide = 250;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** The game on the board. It stays there after it ends, until you tap to go on. */
interface Table {
	variant: VariantId;
	side: Side;
	/** Which challenger, and which round, counted from 1. */
	step: number;
	round: number;
	/** Undefined while the rules load. */
	now?: Snapshot;
	result: Result | null;
}

/**
 * A run on a page. The rules of survival are in run.ts: this adds the board, the engine, the time and
 * saving. After every move the whole run is saved, so closing the page changes nothing.
 */
export class Survival {
	readonly #text: Text;
	readonly #channel = new BroadcastChannel('mca-survival');
	#game: Game | undefined;
	/** Cancelled when the challenger's answer is no longer wanted, which also stops the engine. */
	#thinking = new AbortController();
	#ticking: ReturnType<typeof setInterval> | undefined;
	#closed = false;

	run: Run | null = $state.raw(null);
	bests: Bests = $state.raw({});
	table: Table | null = $state.raw(null);
	/** Milliseconds you have left, or null with no clock. */
	left: number | null = $state(null);
	/** The engine is loading. */
	preparing = $state(false);
	/** The challenger could not reply, or the rules did not load. `retry()` tries again. */
	stuck = $state(false);
	failed = $state(false);
	/** False once the browser has refused to save. */
	saved = $state(true);
	/** Another tab has taken over. Two tabs playing one run would undo each other's moves. */
	elsewhere = $state(false);

	constructor(text: Text) {
		this.#text = text;
		this.#channel.onmessage = () => {
			this.#leaveTable();
			this.elsewhere = true;
		};
		this.open();
	}

	/** Carries on with whatever was saved, even in the middle of a game. */
	open(): void {
		this.#channel.postMessage('mine');
		this.elsewhere = false;
		this.bests = readBests(recall(bestsKey));
		this.run = readRun(recall(runKey));
		if (this.run?.playing) this.#sitDown();
	}

	start(choice: Choice): void {
		this.#change(newRun(choice, crypto.randomUUID(), this.bests));
	}

	startToday(timed: boolean): void {
		this.#change(todaysRun(timed, Date.now(), this.bests));
	}

	/** Starts the next game. `start` is for janggi, where you may swap your horses and elephants. */
	play(side: Side, start?: string): void {
		this.#change(startGame(this.run!, side, start));
		this.#sitDown();
	}

	move(uci: string): void {
		if (this.#checkTime() || this.table?.now?.turn !== this.table?.side) return;
		// Your first move is the game's first, or the second if the challenger began.
		const first = (this.#game?.history().length ?? 2) < 2;
		if (this.#push(uci) && first) gameStarted({ variant: this.table!.variant, from: 'survival' });
	}

	resign(): void {
		const { table } = this;
		if (table && !table.result && this.run?.playing) this.#finish({ winner: otherSide(table.side), reason: 'resigned' });
	}

	/** Leaves a finished game, for the next challenger or the result. */
	onward(): void {
		this.#leaveTable();
	}

	stop(): void {
		this.#change(stop(this.run!));
	}

	/** Puts a finished run away. */
	clear(): void {
		this.run = null;
		forget(runKey);
	}

	retry(): void {
		if (this.failed) this.#sitDown();
		else if (this.stuck) this.#reply(0);
	}

	/** Call when the page is hidden, shown or about to close. No time passes while nobody can see it. */
	seen(visible: boolean): void {
		if (!this.run?.playing || this.elsewhere) return;
		if (visible && !this.#game) return;
		this.#change(visible ? startClock(this.run, Date.now()) : stopClock(this.run, Date.now()));
	}

	dispose(): void {
		this.#closed = true;
		this.#leaveTable();
		this.#channel.close();
	}

	async #sitDown(): Promise<void> {
		const run = this.run!;
		const { record, side } = run.playing!;
		const level = record.players[otherSide(side)];
		const table: Table = { variant: record.variant, side, step: level.kind === 'computer' ? level.level : 1, round: run.bouts.length + 1, result: null };
		this.#leaveTable();
		this.table = table;
		// Starts the download now, so that the first reply is not late. #reply deals with it if this fails.
		loadEngine().catch(() => {});
		try {
			const rules = await loadRules();
			if (this.#closed || this.table !== table) return;
			this.#game = openRecord(rules, record);
		} catch (error) {
			if (this.#closed || this.table !== table) return;
			console.error(error);
			if (error instanceof RecordError) {
				// The saved game makes no sense, so there is nothing to go back to.
				this.#leaveTable();
				this.clear();
			} else this.failed = true;
			return;
		}
		// The page may have closed just after the last move, before the end was saved.
		const status = this.#game.status();
		this.#show();
		if (status.over) return this.#finish(status);
		if (document.visibilityState === 'visible') this.#change(startClock(this.run!, Date.now()));
		if (run.timed) this.#ticking = setInterval(() => this.#checkTime(), 100);
		if (this.#game.turn() !== side) this.#reply(pace(false));
	}

	/** Frees ffish's memory and stops the engine's search. */
	#leaveTable(): void {
		this.#clearAway();
		this.table = null;
		this.left = null;
		this.failed = false;
	}

	#clearAway(): void {
		this.#thinking.abort();
		clearInterval(this.#ticking);
		this.#game?.dispose();
		this.#game = undefined;
		this.stuck = false;
		this.preparing = false;
	}

	/** Returns whether your time is up. Then the game is over. */
	#checkTime(): boolean {
		const clock = this.run?.playing?.clock;
		if (!clock || !this.table) return false;
		this.left = timeLeft(clock, this.table.side, Date.now());
		if (!timeIsUp(this.run!, Date.now())) return false;
		this.#finish({ winner: otherSide(this.table.side), reason: 'time' });
		return true;
	}

	#push(uci: string): boolean {
		const game = this.#game;
		const move = game?.legalMoves().find((legal) => legal.uci === uci);
		if (!game || !move) return false;
		const before = game.fen();
		game.play(uci);
		const blast = game.lastBlast();
		this.#show(describeMove(this.#text, game.variant, move, before, game.fen()), blast);
		let run = played(this.run!, uci, Date.now());
		if (document.visibilityState !== 'visible') run = stopClock(run, Date.now());
		const status = game.status();
		if (status.over) this.#finish(status, run);
		else {
			this.#change(run);
			this.#checkTime();
			if (status.turn !== this.table!.side) this.#reply(pace(!!blast));
		}
		return true;
	}

	#show(news = '', blast: Snapshot['blast'] = null): void {
		const game = this.#game!;
		const waiting = game.turn() !== this.table!.side;
		this.table = { ...this.table!, now: snapshot(game, { news, blast, waiting, lastMove: game.lastMove() }) };
	}

	#finish({ winner, reason }: Result, run = this.run!): void {
		const ended = finish(run, { winner, reason });
		this.table = { ...this.table!, result: { winner, reason } };
		gameFinished({ variant: this.table.variant, result: this.table.result!, you: this.table.side, from: 'survival' });
		this.bests = withScore(this.bests, ended);
		// The best goes first. If the page closed in between, the run would still have its last game to finish.
		if (score(ended) > score(run)) this.saved = keep(bestsKey, writeBests(this.bests)) && this.saved;
		this.#change(ended);
		this.#clearAway();
	}

	#change(run: Run): void {
		this.run = run;
		this.saved = keep(runKey, writeRun(run, Date.now()));
	}

	async #reply(pause: number): Promise<void> {
		this.#thinking.abort();
		const { signal } = (this.#thinking = new AbortController());
		this.stuck = false;
		try {
			await wait(Math.min(slide, pause));
			if (signal.aborted) return;
			const [uci] = await Promise.all([this.#choose(signal), wait(pause - slide)]);
			if (signal.aborted) return;
			if (!this.#push(uci)) throw new Error(`The challenger chose an illegal move: ${uci}`);
		} catch (error) {
			if (signal.aborted) return;
			if (!isCancelled(error)) forgetEngine();
			console.error(error);
			this.stuck = true;
		}
	}

	async #choose(signal: AbortSignal): Promise<string> {
		const game = this.#game!;
		const { variant, step } = this.table!;
		const position = { variant, start: game.start, history: game.history(), legal: game.legalMoves().map((move) => move.uci) };
		this.preparing = true;
		const engine = await loadEngine();
		if (!signal.aborted) this.preparing = false;
		const steps = ladder[variant];
		return pickMove(engine, position, steps[Math.min(step, steps.length) - 1], { signal });
	}
}
