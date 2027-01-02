import { defineConfig } from '@playwright/test';

/** Plays real games in the built site, on a small phone screen. Uses the Chrome on this computer. */
// Adds a made-up language to the build, for languages.test.ts. The live site does not have it.
process.env.TEST_LANGUAGE = '1';
// Set once here, so that every worker agrees on it even if midnight passes during the tests.
process.env.TODAY ??= new Date().toISOString().slice(0, 10);

/** Sessions working at the same time each set their own PORT, or their tests would share a site. */
const port = process.env.PORT ?? '4173';

/** The game server for challenge games runs on this computer too. Its packages are its own: `npm ci --prefix server`. */
const gamePort = process.env.GAME_PORT ?? '8781';
process.env.GAME_SERVER = `http://localhost:${gamePort}`;

export default defineConfig({
	testDir: 'e2e',
	fullyParallel: true,
	workers: 6,
	reporter: 'list',
	use: {
		channel: 'chrome',
		baseURL: `http://localhost:${port}`,
		viewport: { width: 360, height: 640 },
		deviceScaleFactor: 2,
		isMobile: true,
		hasTouch: true
	},
	webServer: [
		{
			command: `npm run build && npm run preview -- --port ${port} --strictPort`,
			url: `http://localhost:${port}/play/atomic`,
			reuseExistingServer: false
		},
		{
			// The first part makes the tables for the counts.
			command: `npx wrangler d1 migrations apply DB --local --env local && npx wrangler dev --env local --port ${gamePort} --inspector-port 0 --var SITES:http://localhost:${port}`,
			cwd: 'server',
			url: `http://localhost:${gamePort}`,
			reuseExistingServer: false
		}
	]
});
