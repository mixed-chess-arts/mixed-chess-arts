import { readFileSync } from 'node:fs';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import type { Connect } from 'vite';
import { defineConfig, type Plugin } from 'vitest/config';

/** Reads static/_headers: an address, where `*` is anything and `:name` is one part, then its headers on indented lines. */
function readHeaders(): { path: string; headers: [name: string, value: string][] }[] {
	const rules: ReturnType<typeof readHeaders> = [];
	for (const line of readFileSync('static/_headers', 'utf8').split('\n')) {
		if (!line.trim() || line.startsWith('#')) continue;
		if (line.startsWith('/')) rules.push({ path: line.trim(), headers: [] });
		else rules.at(-1)!.headers.push([line.slice(0, line.indexOf(':')).trim(), line.slice(line.indexOf(':') + 1).trim()]);
	}
	return rules;
}

const rules = readHeaders();

/**
 * puzzles.json says which game each puzzle came from, for our own tools and checks. The pages only need to
 * know whether people played it, so the built site leaves the rest out.
 */
const quietPuzzles: Plugin = {
	name: 'quiet-puzzles',
	apply: 'build',
	enforce: 'pre',
	transform(code, id) {
		if (!id.includes('/puzzles/puzzles.json')) return;
		const list: { id: string; source: string }[] = JSON.parse(code);
		return JSON.stringify(list.map(({ id, source, ...rest }) => ({ ...rest, id: id.replace(/^lichess-/, ''), source: source === 'self-play' ? source : 'people' })));
	}
};

/** Does what Cloudflare does with static/_headers, for the dev and preview servers. */
const headers: Connect.NextHandleFunction = (request, response, next) => {
	const url = request.url ?? '';
	for (const { path, headers } of rules) {
		const pattern = path.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replaceAll('*', '.*').replace(/:\w+/g, '[^/]+');
		if (new RegExp(`^${pattern}$`).test(url)) for (const [name, value] of headers) response.setHeader(name, value);
	}
	// The dev server keeps the engine's files at another address.
	if (url.includes('/stockfish')) response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
	next();
};

/** Reads static/_redirects: an address, the page to send for it, and 200. */
const pages = readFileSync('static/_redirects', 'utf8')
	.split('\n')
	.filter((line) => line.startsWith('/'))
	// The made-up language is never on the live site, so the file has no lines for it. It gets the same ones as Vietnamese.
	.flatMap((line) => (line.startsWith('/vi/') ? [line, line.replaceAll('/vi/', '/en-xa/')] : [line]))
	.map((line) => {
		const [from, to] = line.split(' ');
		return { from: new RegExp(`^${from.replace(/:(\w+)/g, '(?<$1>[^/?]+)')}(?=\\?|$)`), to: to.replace(/:(\w+)/g, '$<$1>') };
	});

/** Does what Cloudflare does with static/_redirects. The dev server makes each page as it is asked for, so it has no need. */
const redirects: Connect.NextHandleFunction = (request, _response, next) => {
	const page = pages.find(({ from }) => from.test(request.url ?? ''));
	if (page) request.url = request.url!.replace(page.from, page.to);
	next();
};

/** Cloudflare says which branch it is building. Anything that isn't surely a preview counts as the live site. */
const isPreview = !!process.env.WORKERS_CI_BRANCH && process.env.WORKERS_CI_BRANCH !== 'main';
/** Previews, the dev server and the browser tests have every feature on. See src/lib/site/switches.ts. */
const allOn = (serving: boolean) => serving || isPreview || !!process.env.TEST_LANGUAGE;

/** Where challenge games are played. Previews have a server of their own. To use your own copy: `GAME_SERVER=http://localhost:8781 npm run dev -- --port 5181`. */
const gameServer = process.env.GAME_SERVER ?? `https://mca-games${isPreview ? '-preview' : ''}.mca-federation.workers.dev`;

export default defineConfig(({ command }) => ({
	// Builds the made-up language in src/lib/text/fake.ts too. playwright.config.ts turns it on.
	define: {
		__TEST_LANGUAGE__: JSON.stringify(!!process.env.TEST_LANGUAGE),
		__ALL_ON__: JSON.stringify(allOn(command === 'serve')),
		__GAME_SERVER__: JSON.stringify(gameServer)
	},
	// puzzles/ sits outside src because other tools read it too.
	server: { fs: { allow: ['puzzles'] } },
	// Otherwise the dev server may keep an old copy, from before scripts/patch-ffish.mjs changed it.
	optimizeDeps: { exclude: ['ffish-es6'] },
	plugins: [
		quietPuzzles,
		{
			name: 'engine-headers',
			configureServer: (server) => void server.middlewares.use(headers),
			configurePreviewServer: (server) => void server.middlewares.use(headers).use(redirects)
		},
		sveltekit({
			compilerOptions: {
				// Runes ($state, $props and so on) are Svelte 5's way to declare reactive values.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// What a page may load. The videos come from YouTube.
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					// The game server, for pages and for WebSockets.
					'connect-src': ['self', gameServer, gameServer.replace(/^http/, 'ws')] as ('self' | `https://${string}.${string}`)[],
					// For ffish and the engine, which are WebAssembly. scripts/patch-ffish.mjs removes ffish's need for 'unsafe-eval'.
					'script-src': ['self', 'wasm-unsafe-eval'],
					// Boards set their size and pictures in style attributes, which can't have a hash.
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:'],
					'frame-src': ['https://www.youtube-nocookie.com'],
					'object-src': ['none'],
					'base-uri': ['none'],
					'form-action': ['none']
				}
			},
			// Cloudflare serves 404.html for any address that does not exist. See wrangler.jsonc.
			adapter: adapter({ fallback: '404.html' })
		})
	],
	test: {
		include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'videos/*.test.ts'],
		environment: 'node'
	}
}));
