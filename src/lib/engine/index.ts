/**
 * The only part of the site that touches the engine. It is a large download, so call
 * `loadEngine()` only when a game starts. It works only on pages that are sent with two special
 * headers, such as those under /play. See static/_headers.
 */
import scriptUrl from 'fairy-stockfish-nnue.wasm/stockfish.js?url&no-inline';
import wasmUrl from 'fairy-stockfish-nnue.wasm/stockfish.wasm?url&no-inline';
import workerUrl from 'fairy-stockfish-nnue.wasm/stockfish.worker.js?url&no-inline';
import { Engine, type Stockfish } from './engine.ts';

export { isCancelled, type AnalyseOptions, type Engine, type Line, type Played } from './engine.ts';
export { levelsFor, pickMove, type Level, type Position } from './levels.ts';

type StartStockfish = (options: {
	wasmBinary: ArrayBuffer;
	mainScriptUrlOrBlob: string;
	locateFile: (name: string) => string;
}) => Promise<Stockfish>;

declare global {
	/** Set by stockfish.js, which is an old-style script rather than a module. */
	var Stockfish: StartStockfish | undefined;
}

let loading: Promise<Engine> | undefined;

/** Loads the engine once. If that fails, the next call tries again. */
export function loadEngine(): Promise<Engine> {
	loading ??= load().catch((error: unknown) => {
		loading = undefined;
		throw error;
	});
	return loading;
}

/** Drops an engine that has stopped answering, so the next `loadEngine()` starts a new one. */
export function forgetEngine(): void {
	loading = undefined;
}

async function load(): Promise<Engine> {
	if (!crossOriginIsolated) {
		throw new Error('The engine needs https or localhost, and the two headers in static/_headers');
	}
	const [wasmBinary] = await Promise.all([download(), loadScript()]);
	const starting = globalThis.Stockfish!({
		wasmBinary,
		mainScriptUrlOrBlob: new URL(scriptUrl, location.href).href,
		locateFile: (name) => (name.endsWith('.worker.js') ? workerUrl : wasmUrl)
	});
	// If its worker cannot start, it waits for ever instead of saying so.
	const tooLate = new Promise<never>((_, reject) =>
		setTimeout(() => reject(new Error('The engine did not start')), 15_000)
	);
	return Engine.start(await Promise.race([starting, tooLate]));
}

async function download(): Promise<ArrayBuffer> {
	const response = await fetch(wasmUrl);
	if (!response.ok) throw new Error(`Could not load the engine: ${response.status}`);
	return response.arrayBuffer();
}

function loadScript(): Promise<void> {
	if (globalThis.Stockfish) return Promise.resolve();
	return new Promise((resolve, reject) => {
		const script = document.createElement('script');
		script.src = scriptUrl;
		script.onload = () => resolve();
		script.onerror = () => {
			script.remove();
			reject(new Error('Could not load the engine script'));
		};
		document.head.append(script);
	});
}
