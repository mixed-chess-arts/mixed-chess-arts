import { describeMove } from '#lib/board/describe.ts';
import { forgetEngine, isCancelled, levelsFor, loadEngine, pickMove } from '#lib/engine/index.ts';
import { afterMove, newClock, outOfTime, pause, resume, timeLeft } from '#lib/games/clock.ts';
import { isTooLong } from '#lib/games/limit.ts';
import { gameFinished } from '#lib/games/finished.ts';
import { recordOf } from '#lib/games/record.ts';
import { snapshot, type Snapshot } from '#lib/play/snapshot.ts';
import { janggiStart, type Swaps } from '#lib/rules/janggi.ts';
import type { Game, Result, Rules, Side, VariantId } from '#lib/rules/index.ts';
import { otherSide } from '#lib/rules/types.ts';
import { forget, keep, recall } from '#lib/saving/index.ts';
import type { Text } from '#lib/text/en.ts';
import { ask, began, gameOver, isDue, join, newMatch, open, pickable, settleSides, stageOf, viewFor, type Match } from './match.ts';
import type { MatchView } from './protocol.ts';
import type { Act, Ring, Sitting } from './ring.ts';
import { readPractice, writePractice, type Playing, type Practised } from './saved.ts';
import { clocks, moveLimits } from './settings.ts';

const key = 'match-practice';
/** How long the computer seems to think about a ban or a pick, and about a move. */
const pause1 = 900;
const pace = (blast: boolean) => (blast ? 1600 : 800);
/** Time for a piece to finish sliding before any heavy work starts. */
const slide = 250;
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));
const chance = (outcomes: number) => Math.floor(Math.random() * outcomes);
const any = <T>(list: readonly T[]): T => list[chance(list.length)];
const usual: Swaps = { a: false, i: false };

interface Table {
	variant: VariantId;
	you: Side;
	level: number;
	/** After every change, to save it. */
	changed: (playing: Playing) => void;
	over: (result: Result, game: Game) => void;
}

/** One game against the computer, with a clock for each side. */
export class PracticeGame implements Sitting {
	readonly #text: Text;
	readonly #rules: Rules;
	readonly #table: Table;
	#game: Game;
	#playing: Playing;
	/** Cancelled when the computer's answer is no longer wanted, which also stops the engine. */
	#thinking = new AbortController();
	#ticking: ReturnType<typeof setInterval> | undefined;

	view: NonNullable<Sitting['view']> = $state.raw()!;
	now: Snapshot | undefined = $state.raw();
	left: Record<Side, number> | null = $state.raw(null);
	swaps: Swaps = $state.raw(usual);
	readonly online = true;
	/** The engine is loading. */
	preparing = $state(false);
	/** The computer could not reply. `retry()` asks it again. */
	stuck = $state(false);

	/** Throws if the saved moves are not legal. */
	constructor(text: Text, rules: Rules, table: Table, playing: Playing) {
		this.#text = text;
		this.#rules = rules;
		this.#table = table;
		this.#playing = playing;
		this.#game = rules.newGame(table.variant, playing.start ?? (playing.choosing ? this.#setup() : undefined));
		for (const uci of playing.moves) {
			if (this.#game.play(uci)) continue;
			this.#game.dispose();
			throw new Error(`Saved move ${uci} is not legal`);
		}
		// Starts the download now, so that the first reply is not late. #reply deals with it if this fails.
		loadEngine().catch(() => {});
		this.#ticking = setInterval(() => this.#checkTime(), 100);
		this.#show();
		const ending = this.#ending();
		if (ending) this.#finish(ending);
		else this.#next(pace(false));
	}

	play(uci: string): void {
		if (this.#checkTime() || this.view.result || this.view.choosing || this.#game.turn() !== this.#table.you) return;
		this.#push(uci);
	}

	swap(end: keyof Swaps): void {
		if (!this.view.choosing) return;
		this.swaps = { ...this.swaps, [end]: !this.swaps[end] };
		this.#game.dispose();
		this.#game = this.#rules.newGame(this.#table.variant, this.#setup());
		this.#show();
	}

	ready(): void {
		if (!this.view.choosing) return;
		this.#change({ ...this.#playing, start: this.#setup(), choosing: null });
		this.#show();
		this.#next(pace(false));
	}

	resign(): void {
		if (!this.view.result) this.#finish({ winner: otherSide(this.#table.you), reason: 'resigned' });
	}

	retry(): void {
		if (this.stuck) this.#reply(0);
	}

	/** Call when the page is hidden or shown. No time passes while nobody can see it. */
	seen(visible: boolean): void {
		if (this.view.result) return;
		const now = Date.now();
		this.#change({ ...this.#playing, clock: visible ? resume(this.#playing.clock, now) : pause(this.#playing.clock, now) });
	}

	dispose(): void {
		this.#stop();
		this.#game.dispose();
	}

	#stop(): void {
		this.#thinking.abort();
		clearInterval(this.#ticking);
		this.stuck = false;
		this.preparing = false;
	}

	/** Janggi: your own setup, with the computer's as usual. */
	#setup(): string {
		const { you } = this.#table;
		return janggiStart(you === 'white' ? { white: this.swaps, black: usual } : { white: usual, black: this.swaps });
	}

	#change(playing: Playing): void {
		this.#playing = playing;
		this.#table.changed(playing);
		this.view = { ...this.view, choosing: playing.choosing, clock: playing.clock };
	}

	#show(news = '', blast: Snapshot['blast'] = null): void {
		const game = this.#game;
		const { choosing, clock } = this.#playing;
		this.view = { you: this.#table.you, result: this.view?.result ?? null, choosing, clock };
		const waiting = !!choosing || game.turn() !== this.#table.you;
		this.now = snapshot(game, { news, blast, waiting, lastMove: game.lastMove() });
		this.#tick();
	}

	#tick(): void {
		const now = Date.now();
		const { clock } = this.#playing;
		this.left = { white: timeLeft(clock, 'white', now), black: timeLeft(clock, 'black', now) };
	}

	/** Returns whether someone's time is up. Then the game is over. */
	#checkTime(): boolean {
		if (this.view.result) return false;
		this.#tick();
		const loser = outOfTime(this.#playing.clock, Date.now());
		if (loser) this.#finish({ winner: otherSide(loser), reason: 'time' });
		return !!loser;
	}

	#push(uci: string): boolean {
		const game = this.#game;
		const move = game.legalMoves().find((legal) => legal.uci === uci);
		if (!move) return false;
		const before = game.fen();
		const side = game.turn();
		game.play(uci);
		const blast = game.lastBlast();
		const now = Date.now();
		const clock = afterMove(resume(this.#playing.clock, now), side, now);
		this.#change({ ...this.#playing, moves: [...this.#playing.moves, uci], clock: document.visibilityState === 'visible' ? clock : pause(clock, now) });
		this.#show(describeMove(this.#text, game.variant, move, before, game.fen()), blast);
		const ending = this.#ending();
		if (ending) this.#finish(ending);
		else this.#next(pace(!!blast));
		return true;
	}

	#ending(): Result | null {
		const status = this.#game.status();
		if (status.over) return status;
		const { length } = this.#game.history();
		return isTooLong(length, status.check, moveLimits[this.#table.variant]) ? { winner: null, reason: 'too-long' } : null;
	}

	#finish({ winner, reason }: Result): void {
		this.#stop();
		const result = { winner, reason };
		this.#playing = { ...this.#playing, clock: pause(this.#playing.clock, Date.now()) };
		this.view = { ...this.view, result, choosing: null, clock: this.#playing.clock };
		this.#tick();
		this.#table.over(result, this.#game);
	}

	#next(after: number): void {
		if (!this.#playing.choosing && this.#game.turn() !== this.#table.you) this.#reply(after);
	}

	async #reply(after: number): Promise<void> {
		this.#thinking.abort();
		const { signal } = (this.#thinking = new AbortController());
		this.stuck = false;
		try {
			await wait(Math.min(slide, after));
			if (signal.aborted) return;
			const [uci] = await Promise.all([this.#choose(signal), wait(after - slide)]);
			if (signal.aborted) return;
			if (!this.#push(uci)) throw new Error(`The computer chose an illegal move: ${uci}`);
		} catch (error) {
			if (signal.aborted) return;
			if (!isCancelled(error)) forgetEngine();
			console.error(error);
			this.preparing = false;
			this.stuck = true;
		}
	}

	async #choose(signal: AbortSignal): Promise<string> {
		const game = this.#game;
		const position = { variant: game.variant, start: game.start, history: game.history(), legal: game.legalMoves().map((move) => move.uci) };
		this.preparing = true;
		const engine = await loadEngine();
		if (!signal.aborted) this.preparing = false;
		return pickMove(engine, position, levelsFor(game.variant)[this.#table.level], { signal });
	}
}

/** A whole match against the computer. match.ts decides, as it does on the server, and you sit in the host's seat. */
export class Practice implements Ring {
	readonly #text: Text;
	readonly #rules: Rules;
	readonly #names: { you: string; computer: string };
	#saved: Practised | null = null;
	#timer: ReturnType<typeof setTimeout> | undefined;

	view: MatchView | undefined = $state.raw();
	sitting: PracticeGame | undefined = $state.raw();
	game: string | undefined = $state();
	readonly time = 0;
	/** False once the browser has refused to save. */
	kept = $state(true);

	/** Carries on with a saved match, even in the middle of a game. */
	constructor(text: Text, rules: Rules, names: { you: string; computer: string }) {
		this.#text = text;
		this.#rules = rules;
		this.#names = names;
		const saved = readPractice(recall(key));
		if (!saved) return;
		try {
			this.#saved = saved;
			if (saved.playing) this.#sit();
			this.#refresh();
		} catch (error) {
			console.error(error);
			this.clear();
		}
	}

	start(level: number): void {
		const person = (name: string) => ({ id: name, name, account: null });
		const match = join(newMatch(person('you'), 'you', 0), person('computer'), 'computer', chance, 0)!;
		this.#change({ match, level, playing: null });
	}

	act(wish: Act): void {
		if (!this.#saved || wish.type === 'claim') return;
		let { match } = this.#saved;
		match = this.#ask(match, 'host', wish);
		// The computer always wants to play again.
		if (wish.type === 'again') match = this.#ask(match, 'guest', wish);
		this.#change({ ...this.#saved, match });
	}

	onward(): void {
		this.sitting?.dispose();
		this.sitting = undefined;
		this.game = undefined;
	}

	/** Puts the match away. */
	clear(): void {
		clearTimeout(this.#timer);
		this.onward();
		this.#saved = null;
		this.view = undefined;
		forget(key);
	}

	seen(visible: boolean): void {
		this.sitting?.seen(visible);
	}

	dispose(): void {
		clearTimeout(this.#timer);
		this.onward();
	}

	#ask(match: Match, seat: 'host' | 'guest', wish: Exclude<Act, { type: 'claim' }>): Match {
		const view = viewFor(match, seat, { connected: true, awaySince: null }, 0);
		return ask(match, seat, { match: view.match, bout: view.bout, ...wish } as Parameters<typeof ask>[2], chance, 0).match;
	}

	#change(saved: Practised): void {
		this.#saved = this.#answer(saved);
		this.#keep();
		this.#refresh();
	}

	#keep(): void {
		if (this.#saved) this.kept = keep(key, writePractice(this.#saved, Date.now()));
	}

	/** In a break the computer does its part at once, and the game begins as soon as you are ready. */
	#answer(saved: Practised): Practised {
		let { match } = saved;
		if (stageOf(match) !== 'corner') return saved;
		match = this.#ask(match, 'guest', { type: 'side', side: any(['white', 'black']) });
		match = this.#ask(match, 'guest', { type: 'ready' });
		if (!isDue(match, -Infinity)) return { ...saved, match };
		match = began(settleSides(match, chance), crypto.randomUUID(), 0);
		const { variant, bouts } = match.rounds.at(-1)!;
		const { minutes, bonusSeconds } = clocks[bouts.at(-1)!.kind];
		return { ...saved, match, playing: { choosing: variant === 'janggi' ? this.#side(match) : null, moves: [], clock: newClock(minutes, bonusSeconds) } };
	}

	#side = (match: Match): Side => (match.rounds.at(-1)!.bouts.at(-1)!.white === 'host' ? 'white' : 'black');

	#refresh(): void {
		const { match, playing } = this.#saved!;
		const view = viewFor(match, 'host', { connected: true, awaySince: null }, 0);
		this.view = { ...view, names: { host: this.#names.you, guest: this.#names.computer } };
		if (playing && !this.sitting?.view.result && this.sitting) return;
		if (playing) this.#sit();
		clearTimeout(this.#timer);
		// It bans and picks after a moment, so you can see what happened.
		const variants = pickable(match);
		if (view.banning === 'guest') this.#later({ type: 'ban', variant: any(open(match)) });
		else if (view.stage === 'pick' && !view.picked.guest) {
			const pick = any(variants);
			this.#later({ type: 'pick', pick, reserve: any(variants.filter((variant) => variant !== pick)) });
		}
	}

	#later(wish: Exclude<Act, { type: 'claim' }>): void {
		this.#timer = setTimeout(() => this.#change({ ...this.#saved!, match: this.#ask(this.#saved!.match, 'guest', wish) }), pause1);
	}

	#sit(): void {
		this.onward();
		const { match, level, playing } = this.#saved!;
		const { variant, bouts } = match.rounds.at(-1)!;
		const game = bouts.at(-1)!.game!;
		const you = this.#side(match);
		const over = (result: Result, played: Game) => {
			const person = { kind: 'person' } as const;
			const computer = { kind: 'computer', level } as const;
			const record = recordOf(played, { players: you === 'white' ? { white: person, black: computer } : { white: computer, black: person }, from: 'computer', result });
			gameFinished({ variant, result, you, from: 'computer' });
			const { match } = this.#saved!;
			this.#saved = this.#answer({ ...this.#saved!, match: gameOver(match, { game, result, winner: result.winner, record }, chance, 0), playing: null });
			this.#keep();
			this.#refresh();
		};
		const changed = (playing: Playing) => {
			this.#saved = { ...this.#saved!, playing };
			this.#keep();
		};
		this.game = game;
		this.sitting = new PracticeGame(this.#text, this.#rules, { variant, you, level, changed, over }, playing!);
		if (document.visibilityState === 'visible') this.sitting.seen(true);
	}
}
