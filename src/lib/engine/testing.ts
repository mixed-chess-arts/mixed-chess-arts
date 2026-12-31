/** Starts the real engine in Node, for tests. Not used by the site. */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { Engine } from './engine.ts';

export async function startEngine(): Promise<Engine> {
	const require = createRequire(import.meta.url);
	const script = require.resolve('fairy-stockfish-nnue.wasm/stockfish.js');
	const wasmBinary = readFileSync(script.replace(/\.js$/, '.wasm'));
	return Engine.start(await require(script)({ wasmBinary }));
}
