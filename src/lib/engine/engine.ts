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

/** If the engine is silent for this long, something has gone wrong. */
const patience = 15_000;

/** Fairy-Stockfish, once it is running. It answers one question at a time. */
export class Engine {
	readonly #stockfish: Stockfish;
	#hear: ((line: string) => void) | undefined;
	#last: Promise<unknown> = Promise.resolve();
	/** The number of the newest question. Older ones should finish at once. */
	#newest = 0;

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

	/** The engine's move after `moves`, played from `start` or else the usual start. Check that it is legal. */
	bestMove(variant: VariantId, moves: string[], strength: Strength, start?: string): Promise<string> {
		const question = ++this.#newest;
		this.#stockfish.postMessage('stop'); // ends an older search, if one is running
		const answer = this.#last.then(() => this.#search(question, variant, moves, strength, start));
		this.#last = answer.catch(() => {});
		return answer;
	}

	async #search(question: number, variant: VariantId, moves: string[], strength: Strength, start?: string): Promise<string> {
		const { skill, depth, milliseconds } = strength;
		const send = (command: string) => this.#stockfish.postMessage(command);
		send(`setoption name UCI_Variant value ${variant}`);
		send(`setoption name Skill Level value ${skill}`);
		await this.#ask('isready', 'readyok');
		send(`position ${start ? `fen ${start}` : 'startpos'}${moves.length ? ` moves ${moves.join(' ')}` : ''}`);
		const limits = [depth && `depth ${depth}`, milliseconds && `movetime ${milliseconds}`].filter(Boolean);
		// `stop` does nothing to a search that has not begun, so keep an outdated one short.
		const line = await this.#ask(question === this.#newest ? `go ${limits.join(' ')}` : 'go depth 1', 'bestmove');
		return line.split(' ')[1];
	}

	/** Sends a command and waits for the line that starts with `reply`. */
	#ask(command: string, reply: string): Promise<string> {
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new Error(`The engine did not answer "${command}"`)), patience);
			this.#hear = (line) => {
				if (!line.startsWith(reply)) return;
				clearTimeout(timer);
				resolve(line);
			};
			this.#stockfish.postMessage(command);
		});
	}
}
