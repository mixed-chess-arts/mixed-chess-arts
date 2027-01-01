import { defineConfig } from 'vitest/config';

// These start the real server on this computer, so they are slower than the site's tests and run on their own.
export default defineConfig({ test: { include: ['test/*.test.ts'], testTimeout: 30_000, hookTimeout: 60_000 } });
