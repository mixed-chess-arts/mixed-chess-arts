import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { randomText } from '../../src/lib/challenge/protocol.ts';
import { send, site, startServer, type Server } from './server.ts';

// The live settings, except for the address of the site.
let server: Server;
beforeAll(async () => void (server = await startServer(8792, join(import.meta.dirname, '../wrangler.jsonc'), ['--var', `SITES:${site}`])));
afterAll(() => server?.stop());

it('one address can make five games a minute', async () => {
	const make = async () => (await send(server, '/games', { variant: 'chess', time: 'none', side: 'white', secret: randomText(32) })).status;
	const answers: number[] = [];
	// Cloudflare counts by the clock minute, so a new one may begin halfway.
	for (let n = 0; n < 11; n++) answers.push(await make());
	expect(answers.slice(0, 5)).toEqual([201, 201, 201, 201, 201]);
	expect(answers).toContain(429);
});
