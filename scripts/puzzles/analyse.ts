/** Asks Fairy-Stockfish for its two best moves. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import type { Stockfish } from '../../src/lib/engine/engine.ts';

const require = createRequire(import.meta.url);
const script = require.resolve('fairy-stockfish-nnue.wasm/stockfish.js');
const engine: Stockfish = await require(script)({ wasmBinary: readFileSync(script.replace(/\.js$/, '.wasm')) });

let hear: (line: string) => void = () => {};
engine.addMessageListener((line) => hear(line));
/** Sends a command, and gives back every line up to the one that starts with `end`. */
const ask = (command: string, end: string) =>
	new Promise<string[]>((resolve) => {
		const lines: string[] = [];
		hear = (line) => {
			lines.push(line);
			if (line.startsWith(end)) resolve(lines);
		};
		engine.postMessage(command);
	});

await ask('uci', 'uciok');
engine.postMessage('setoption name Use NNUE value false');
engine.postMessage('setoption name MultiPV value 2');

export interface Line {
	move: string;
	/** For the side to move, in hundredths of a pawn. A forced win is 100000, a forced loss -100000. */
	score: number;
	/** How many moves until the forced win. */
	mate: number | null;
}

/** The best two moves, best first. */
export async function analyse(variant: string, fen: string, limits: string): Promise<Line[]> {
	engine.postMessage(`setoption name UCI_Variant value ${variant}`);
	await ask('isready', 'readyok');
	engine.postMessage(`position fen ${fen}`);
	const best: Line[] = [];
	for (const info of await ask(`go ${limits}`, 'bestmove')) {
		const [, rank, kind, value, move] = / multipv (\d) .*?score (cp|mate) (-?\d+).*? pv (\S+)/.exec(info) ?? [];
		if (!rank) continue;
		const number = Number(value);
		best[Number(rank) - 1] = { move, score: kind === 'cp' ? number : number > 0 ? 100_000 : -100_000, mate: kind === 'mate' && number > 0 ? number : null };
	}
	return best.filter(Boolean);
}
