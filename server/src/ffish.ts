import Module, { type FairyStockfish, type ModuleOptions } from 'ffish-es6';
import wasm from '../../node_modules/ffish-es6/ffish.wasm';
import { Game } from '../../src/lib/rules/game.ts';
import type { Rules } from '../../src/lib/rules/index.ts';

// The site's src/lib/rules/index.ts fetches the WebAssembly file. Cloudflare doesn't let a Worker compile
// one, so here it is compiled ahead of time. Everything after loading is the same code.

/** ffish has this option, but its types leave it out. */
type LoadOptions = ModuleOptions & { instantiateWasm: (imports: WebAssembly.Imports, done: (instance: WebAssembly.Instance) => void) => object };

let loading: Promise<Rules> | undefined;

/** One copy for every game on this machine. Each copy takes about 48 MB of the 128 MB allowed. */
export const loadRules = (): Promise<Rules> =>
	(loading ??= load().catch((error: unknown) => {
		loading = undefined; // let the next message try again
		throw error;
	}));

async function load(): Promise<Rules> {
	const ffish = await new Promise<{ module: FairyStockfish }>((resolve, reject) => {
		const options: LoadOptions = {
			instantiateWasm(imports, done) {
				WebAssembly.instantiate(wasm, imports).then(done, reject);
				return {};
			}
		};
		// Wrapped in an object, because the module looks like a promise and `await` would wait for it for ever.
		Module(options).then((module) => resolve({ module }), reject);
	});
	// ffish calls every position invalid until it has made its first board.
	new ffish.module.Board().delete();
	return { newGame: (variant, fen) => new Game(ffish.module, variant, fen) };
}
