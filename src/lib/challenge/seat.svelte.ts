import { describeMove } from '#lib/board/describe.ts';
import { timeLeft } from '#lib/games/clock.ts';
import { gameFinished } from '#lib/games/finished.ts';
import { snapshot, type Snapshot } from '#lib/play/snapshot.ts';
import { janggiStart, type Swaps } from '#lib/rules/janggi.ts';
import type { Game, Rules, Side, VariantId } from '#lib/rules/index.ts';
import { otherSide } from '#lib/rules/types.ts';
import type { Text } from '#lib/text/en.ts';
import { countOnce, Line, lookAt } from './line.ts';
import { protocolName, type Answer, type Ask, type View } from './protocol.ts';

/** How long to wait before asking if a silent opponent is still there. It doubles each time. */
const firstQuestion = 60_000;
const lastQuestion = 10 * 60_000;
/** Once they have gone, look for them this often. */
const searching = 30_000;

/**
 * Your side of a game against someone else. The server decides everything. This shows what it says, and
 * shows your own move straight away while it is on its way.
 */
export class Seat {
	readonly #text: Text;
	readonly #rules: Rules;
	readonly #id: string;
	readonly #line: Line<Ask, Answer>;
	#game: Game | undefined;
	/** Which game `#game` is, to notice a rematch or a new setup. */
	#playing = '';
	/** Whether the board was locked when last shown. */
	#locked = false;
	/** Your move, until the server has it. Sent again after a lost connection. */
	#sent: Extract<Ask, { type: 'move' }> | undefined;
	/** The server's time minus this device's. */
	#ahead = 0;
	#question: ReturnType<typeof setTimeout> | undefined;
	#quiet = firstQuestion;
	#ticking: ReturnType<typeof setInterval> | undefined;
	#closed = false;

	/** The last thing the server said. Undefined until it has. */
	view: View | undefined = $state.raw();
	now: Snapshot | undefined = $state.raw();
	online = $state(true);
	/** The server closed the connection for good. */
	ended: 'gone' | 'elsewhere' | undefined = $state();
	/** Milliseconds left, going down while you watch. Null without a clock. */
	left: Record<Side, number> | null = $state.raw(null);
	/** Janggi: what you have picked so far, before you say you are ready. */
	swaps: Swaps = $state.raw({ a: false, i: false });

	constructor(text: Text, rules: Rules, id: string, secret: string) {
		this.#text = text;
		this.#rules = rules;
		this.#id = id;
		this.#line = new Line(`/games/${id}/play`, [protocolName, secret], {
			answer: (answer, fresh) => this.#hear(answer, fresh),
			online: (online) => (this.online = online),
			failed: () => void this.#checkGone()
		});
	}

	play(uci: string): void {
		const { view, now } = this;
		if (!view || !now?.moves.some((move) => move.uci === uci)) return;
		this.#sent = { type: 'move', round: view.round, n: view.moves.length, uci };
		this.#line.send(this.#sent);
		this.#show();
	}

	swap(end: keyof Swaps): void {
		this.swaps = { ...this.swaps, [end]: !this.swaps[end] };
		this.#show();
	}

	ready = (): void => this.#ask({ type: 'setup', swaps: this.swaps });
	resign = (): void => this.#ask({ type: 'resign' });
	again = (variant: VariantId): void => this.#ask({ type: 'again', variant });

	dispose(): void {
		this.#closed = true;
		this.#line.close();
		clearTimeout(this.#question);
		clearInterval(this.#ticking);
		this.#game?.dispose();
		this.#game = undefined;
	}

	/** The game may have been deleted. */
	async #checkGone(): Promise<void> {
		const look = await lookAt(this.#id).catch(() => null); // no connection at all
		if (look?.state === 'gone' && !this.#closed) this.#hear({ type: 'bye', why: 'gone' }, false);
	}

	#ask(wish: { type: 'resign' } | { type: 'setup'; swaps: Swaps } | { type: 'again'; variant: VariantId }): void {
		if (this.view) this.#line.send({ ...wish, round: this.view.round });
	}

	#hear(answer: Answer, fresh: boolean): void {
		if (answer.type === 'bye') {
			this.ended = answer.why;
			this.dispose();
			return;
		}
		const { view, refused } = answer;
		this.#ahead = view.now - Date.now();
		if (view.round !== this.view?.round) this.swaps = { a: false, i: false };
		const sent = this.#sent;
		if (sent && (refused || view.round !== sent.round || view.moves.length > sent.n || view.result)) this.#sent = undefined;
		else if (sent && fresh) this.#line.send(sent);
		this.view = view;
		this.#show();
		this.#startTicking();
		this.#askLater();
		const { variant, result, you, event, round } = view;
		if (result && countOnce(this.#id, round)) gameFinished({ variant, result, you, from: event ?? 'challenge' });
	}

	/** Makes the board match what the server said, plus a move still on its way. */
	#show(): void {
		const view = this.view!;
		const start = view.choosing === view.you ? withMine(view.start!, view.you, this.swaps) : view.start;
		const playing = `${view.round} ${view.variant} ${start}`;
		const moves = this.#sent ? [...view.moves, this.#sent.uci] : view.moves;
		const played = playing === this.#playing ? (this.#game?.history() ?? []) : [];
		const rebuild = !this.#game || playing !== this.#playing || !played.every((uci, n) => uci === moves[n]);
		if (rebuild) {
			this.#game?.dispose();
			this.#game = this.#rules.newGame(view.variant, start);
			this.#playing = playing;
			played.length = 0;
		}
		const game = this.#game!;
		const news: string[] = [];
		const fresh = moves.slice(played.length);
		for (const uci of fresh) {
			const move = game.legalMoves().find((legal) => legal.uci === uci);
			const before = game.fen();
			if (!move || !game.play(uci)) throw new Error(`The server sent an illegal move: ${uci}`);
			news.push(describeMove(this.#text, view.variant, move, before, game.fen()));
		}
		const locked = !!this.#sent || view.waiting || view.choosing !== null || !!view.result || game.turn() !== view.you;
		// Most messages change nothing on the board, and showing it again could cut a move's slide short.
		if (!rebuild && !fresh.length && locked === this.#locked) return;
		this.#locked = locked;
		// Coming back to a long game, only the last move is news.
		const details = fresh.length ? { news: news.at(-1), blast: game.lastBlast() } : { news: '', blast: this.now?.blast ?? null };
		this.now = snapshot(game, { ...details, lastMove: game.lastMove(), waiting: locked });
	}

	#startTicking(): void {
		clearInterval(this.#ticking);
		const tick = () => {
			const clock = this.view?.clock;
			const now = Date.now() + this.#ahead;
			this.left = clock ? { white: timeLeft(clock, 'white', now), black: timeLeft(clock, 'black', now) } : null;
		};
		tick();
		if (this.view?.clock?.running && !this.view.result) this.#ticking = setInterval(tick, 100);
	}

	/** While it is their turn and nothing comes, ask now and then if they are still there. */
	#askLater(): void {
		clearTimeout(this.#question);
		const view = this.view!;
		if (view.waiting) return;
		const theirTurn = !view.result && (view.choosing ?? this.#game!.turn()) === otherSide(view.you);
		if (!theirTurn && view.connected) {
			this.#quiet = firstQuestion;
			return;
		}
		const pause = view.connected ? this.#quiet : searching;
		this.#question = setTimeout(() => {
			if (view.connected) this.#quiet = Math.min(this.#quiet * 2, lastQuestion);
			if (document.visibilityState !== 'visible' || !this.#line.send({ type: 'there' })) this.#askLater();
		}, pause);
	}
}

/** The starting position with your own row as you have picked it so far. */
function withMine(start: string, you: Side, swaps: Swaps): string {
	const rows = start.split('/');
	const mine = janggiStart({ white: swaps, black: swaps }).split('/');
	const row = you === 'black' ? 0 : 9;
	rows[row] = mine[row];
	return rows.join('/');
}
