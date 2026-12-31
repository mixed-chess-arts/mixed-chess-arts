import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import type { Connect } from 'vite';
import { defineConfig } from 'vitest/config';

/** Does what static/_headers does on Cloudflare, for the dev and preview servers. */
const headers: Connect.NextHandleFunction = (request, response, next) => {
	const path = request.url ?? '';
	if (path.startsWith('/play/')) response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
	if (path.startsWith('/play/') || path.includes('/stockfish')) {
		response.setHeader('Cross-Origin-Embedder-Policy', 'require-corp');
	}
	next();
};

export default defineConfig({
	// puzzles/ sits outside src because other tools read it too.
	server: { fs: { allow: ['puzzles'] } },
	plugins: [
		{
			name: 'engine-headers',
			configureServer: (server) => void server.middlewares.use(headers),
			configurePreviewServer: (server) => void server.middlewares.use(headers)
		},
		sveltekit({
			compilerOptions: {
				// Runes ($state, $props and so on) are Svelte 5's way to declare reactive values.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// Cloudflare serves 404.html for any address that does not exist. See wrangler.jsonc.
			adapter: adapter({ fallback: '404.html' })
		})
	],
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node'
	}
});
