import type { VariantId } from '#lib/rules/index.ts';

/** The parts of Fairy-Stockfish's own object that we use. It speaks UCI, a plain text protocol. */
export interface Stockfish {
	postMessage(command: string): void;
	addMessageListener(listener: (line: string) => void): void;
}

export interface Strength {
	/** From -20, the weakest, to 20, the strongest. */
	skill: number;
	/** How many moves ahead it may look. */
	depth?: number;
	/** How long it may think. */
	milliseconds?: number;
}

/** A position, as the moves that led to it. */
export interface Played {
	variant: VariantId;
	/** The position the game began from, if not the usual one. */
	start?: string;
	/** Moves played so far. */
	history: string[];
}

/** One way the game could go on, as the engine sees it. */
export interface Line {
	/**
	 * Above 0 is good for the side to move. `mate` counts that side's moves until the game is won, or is
	 * below 0 if it is being lost, however this variant is won. `centipawns` do not mean the same in
	 * every variant.
	 */
	score: { kind: 'centipawns' | 'mate'; value: number };
	/** As ffish writes them, best first move first. Check them with the rules module before playing them. */
	moves: string[];
	/** How many moves ahead it looked. */
	depth: number;
}

export interface AnalyseOptions {
	/** How long to think. */
	milliseconds: number;
	/** How many lines to find. Fewer come back if there are fewer legal moves, and none once the game is over. */
	lines?: number;
	signal?: AbortSignal;
	/** Called with better lines as it finds them. */
	onprogress?: (lines: Line[]) => void;
}

/** Whether a question to the engine failed only because someone cancelled it or asked a newer one. */
export const isCancelled = (error: unknown): boolean => error instanceof DOMException && error.name === 'AbortError';

/** If the engine is silent for this long after its time is up, something has gone wrong. */
const patience = 15_000;

/** Fairy-Stockfish, once it is running. It answers one question at a time, and a new one stops the old one. */
export class Engine {
	readonly #stockfish: Stockfish;
	#hear: ((line: string) => void) | undefined;
	#last: Promise<unknown> = Promise.resolve();
	/** The number of the newest question. Older ones should finish at once. */
	#newest = 0;
	/** The number of the question being answered now. */
	#current = 0;

	private constructor(stockfish: Stockfish) {
		this.#stockfish = stockfish;
		stockfish.addMessageListener((line) => this.#hear?.(line));
	}

	static async start(stockfish: Stockfish): Promise<Engine> {
		const engine = new Engine(stockfish);
		await engine.#ask('uci', 'uciok');
		// We do not ship the large network file it would otherwise look for.
		stockfish.postMessage('setoption name Use NNUE value false');
		await engine.#ask('isready', 'readyok');
		return engine;
	}

	/**
	 * The engine's move after `moves`, played from `start` or else the usual start. Check that it is legal.
	 * A newer question makes it answer at once. Cancelling makes it fail: see `isCancelled`.
	 */
	bestMove(variant: VariantId, moves: string[], strength: Strength, start?: string, signal?: AbortSignal): Promise<string> {
		const { skill, depth, milliseconds } = strength;
		const limits = [depth && `depth ${depth}`, milliseconds && `movetime ${milliseconds}`].filter(Boolean);
		return this.#queue(signal, async (outdated) => {
			await this.#setUp({ variant, start, history: moves }, skill, 1);
			// `stop` does nothing to a search that has not begun, so keep an outdated one short.
			const line = await this.#ask(outdated() ? 'go depth 1' : `go ${limits.join(' ')}`, 'bestmove', milliseconds);
			return line.split(' ')[1];
		});
	}

	/** The best few lines at full strength, best first. Fails if cancelled or if a newer question comes: see `isCancelled`. */
	analyse(position: Played, { milliseconds, lines = 3, signal, onprogress }: AnalyseOptions): Promise<Line[]> {
		return this.#queue(signal, async (outdated) => {
			await this.#setUp(position, 20, lines);
			// It sends the lines in order, and then again each time it has looked further ahead. The last
			// set can have a gap, if time ran out while it was still unsure of a score.
			let found: Line[] = [];
			let arriving: Line[] = [];
			let reported = '';
			const hear = (text: string) => {
				const read = readLine(text);
				if (!read) return;
				if (read.place === 1) arriving = [];
				if (!read.line || read.place !== arriving.length + 1) return;
				arriving = [...arriving, read.line];
				if (arriving.length < found.length) return;
				found = arriving;
				if (found.length < lines || outdated()) return;
				const news = JSON.stringify(found.map(({ score, moves }) => [score, moves]));
				if (news !== reported) onprogress?.(found);
				reported = news;
			};
			if (!outdated()) await this.#ask(`go movetime ${milliseconds}`, 'bestmove', milliseconds, hear);
			if (outdated()) throw new DOMException('A newer question replaced this one', 'AbortError');
			return found;
		});
	}

	/** Stops the question before this one, and waits for it to finish. */
	#queue<T>(signal: AbortSignal | undefined, answer: (outdated: () => boolean) => Promise<T>): Promise<T> {
		const question = ++this.#newest;
		this.#stockfish.postMessage('stop');
		const stop = () => {
			if (this.#current === question) this.#stockfish.postMessage('stop');
		};
		signal?.addEventListener('abort', stop);
		const result = this.#last
			.then(async () => {
				signal?.throwIfAborted();
				this.#current = question;
				const value = await answer(() => question !== this.#newest || !!signal?.aborted);
				signal?.throwIfAborted();
				return value;
			})
			.finally(() => signal?.removeEventListener('abort', stop));
		this.#last = result.catch(() => {});
		return result;
	}

	async #setUp({ variant, start, history }: Played, skill: number, lines: number): Promise<void> {
		const send = (command: string) => this.#stockfish.postMessage(command);
		send(`setoption name UCI_Variant value ${variant}`);
		send(`setoption name Skill Level value ${skill}`);
		send(`setoption name MultiPV value ${lines}`);
		await this.#ask('isready', 'readyok');
		send(`position ${start ? `fen ${start}` : 'startpos'}${history.length ? ` moves ${history.join(' ')}` : ''}`);
	}

	/** Sends a command and waits for the line that starts with `reply`. `others` hears the lines before it. */
	#ask(command: string, reply: string, milliseconds = 0, others?: (line: string) => void): Promise<string> {
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new Error(`The engine did not answer "${command}"`)), milliseconds + patience);
			this.#hear = (line) => {
				if (!line.startsWith(reply)) return others?.(line);
				clearTimeout(timer);
				resolve(line);
			};
			this.#stockfish.postMessage(command);
		});
	}
}

/**
 * Reads `info depth 9 seldepth 10 multipv 2 score cp 193 ... pv d2d4 d7d5`. Undefined for anything else.
 * There is no `line` if the score is only a bound, a guess it makes on the way to the real one. Its place
 * still counts, because it can be the first of a new set.
 */
function readLine(text: string): { place: number; line?: Line } | undefined {
	const match = /^info depth (\d+) .*?multipv (\d+) score (cp|mate) (-?\d+) (lowerbound|upperbound)?.*? pv (.+)$/.exec(text);
	if (!match) return undefined;
	const [, depth, place, kind, value, bound, moves] = match;
	if (bound) return { place: Number(place) };
	return {
		place: Number(place),
		line: { score: { kind: kind === 'cp' ? 'centipawns' : 'mate', value: Number(value) }, moves: moves.trim().split(' '), depth: Number(depth) }
	};
}
