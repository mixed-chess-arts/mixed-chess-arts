/**
 * The only part of the site that touches ffish. Pages ask it for legal moves, results and reasons.
 *
 *     const rules = await loadRules();
 *     const game = rules.newGame('atomic');
 *     game.play('e2e4');
 *     game.dispose();
 */
import Module, { type FairyStockfish, type ModuleOptions } from 'ffish-es6';
import wasmUrl from 'ffish-es6/ffish.wasm?url';
import { Game } from './game.ts';
import type { VariantId } from './types.ts';

export type { Game } from './game.ts';
export { janggiStart, type Swaps } from './janggi.ts';
export { variantIds } from './types.ts';
export type { Blast, Ending, EndReason, Hands, Move, Result, Side, Status, VariantId } from './types.ts';

export interface Rules {
	/** Starts a game, from the usual starting position or from a FEN. */
	newGame(variant: VariantId, fen?: string): Game;
}

/** ffish accepts the file's contents too, but its types leave that out. */
type LoadOptions = ModuleOptions & { wasmBinary?: Uint8Array };

let loading: Promise<Rules> | undefined;

/**
 * Loads ffish once, and waits until its WebAssembly is ready. Call it in the browser only.
 * Tests pass the file's contents, because Node cannot fetch it by address.
 */
export function loadRules(wasmBinary?: Uint8Array): Promise<Rules> {
	loading ??= load(wasmBinary).catch((error: unknown) => {
		loading = undefined; // let the next call try again
		throw error;
	});
	return loading;
}

async function load(wasmBinary?: Uint8Array): Promise<Rules> {
	const options: LoadOptions = { wasmBinary: wasmBinary ?? (await download()) };
	const ffish: FairyStockfish = await Module(options);
	// ffish calls every position invalid until it has made its first board, so make one now.
	new ffish.Board().delete();
	return { newGame: (variant, fen) => new Game(ffish, variant, fen) };
}

/** ffish can fetch its own file, but if that fails it waits for ever instead of saying so. */
async function download(): Promise<Uint8Array> {
	const response = await fetch(wasmUrl);
	if (!response.ok) throw new Error(`Could not load the rules: ${response.status}`);
	return new Uint8Array(await response.arrayBuffer());
}
