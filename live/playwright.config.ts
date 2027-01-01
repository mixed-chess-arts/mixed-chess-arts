import { defineConfig } from '@playwright/test';

/** Checks the live site. It starts nothing here, unlike the tests in e2e/. */
export default defineConfig({
	testDir: '.',
	reporter: 'list',
	retries: 2,
	use: {
		channel: 'chrome',
		baseURL: process.env.SITE || 'https://mixed-chess-arts.mca-federation.workers.dev',
		viewport: { width: 360, height: 640 }
	}
});
