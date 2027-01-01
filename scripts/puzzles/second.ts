/**
 * Adds `second`: how good the engine thinks the best wrong first move is for the solver, in
 * hundredths of a pawn, or 100000 if it also wins by force. A fair puzzle needs this to be low.
 * Skips puzzles that are unfit for another reason.
 *   node scripts/puzzles/second.ts <part> <parts> < found.jsonl > judged.jsonl
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { features } from './features.ts';
import type { Stockfish } from '../../src/lib/engine/engine.ts';

const depth = 14;
const [part, parts] = process.argv.slice(2).map(Number);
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
const lines = readFileSync(0, 'utf8').split('\n').filter(Boolean).filter((_, n) => n % parts === part);
for (const line of lines) {
	const puzzle = JSON.parse(line);
	if (features(puzzle).unfit) continue;
	engine.postMessage(`setoption name UCI_Variant value ${puzzle.variant}`);
	await ask('isready', 'readyok');
	engine.postMessage(`position fen ${puzzle.position}`);
	const best = new Map<string, number>();
	for (const info of await ask(`go depth ${depth} movetime 4000`, 'bestmove')) {
		const [, rank, kind, value, first] = / multipv (\d) .*?score (cp|mate) (-?\d+).*? pv (\S+)/.exec(info) ?? [];
		if (rank === '1' && Number(rank)) best.clear();
		if (rank) best.set(first, kind === 'cp' ? Number(value) : Number(value) > 0 ? 100_000 : -100_000);
	}
	const others = [...best].filter(([move]) => move !== puzzle.solution[0]).map(([, score]) => score);
	// If the engine prefers another move, or never saw the answer, `others` shows that too.
	console.log(JSON.stringify({ ...puzzle, second: others.length ? Math.max(...others) : null }));
}
process.exit(0);
