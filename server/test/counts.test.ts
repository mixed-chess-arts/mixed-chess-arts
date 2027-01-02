import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, expect, it } from 'vitest';
import type { Report } from '../../src/lib/seven/counts.ts';
import { send, site, startServer, type Server } from './server.ts';

const config = join(import.meta.dirname, 'wrangler.jsonc');
const key = 'a key only for this test';
let state: string;
let server: Server;

/** Each test comes from an address of its own, because the limits are for each address. */
const from = (address: string, more: Record<string, string> = {}) => ({ Origin: site, 'CF-Connecting-IP': address, ...more });
const add = async (name: string, headers = from('10.0.0.1')) => (await send(server, '/counts', name, headers)).status;
const read = (given: string, address: string) => send(server, '/counts', undefined, from(address, { Authorization: `Bearer ${given}` }));
const sql = (command: string[]) => {
	const wrangler = join(import.meta.dirname, '../node_modules/wrangler/bin/wrangler.js');
	const { status, stdout, stderr } = spawnSync(process.execPath, [wrangler, 'd1', ...command, '--local', '--config', config, '--persist-to', state], { encoding: 'utf8', env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } });
	if (status) throw new Error(stdout + stderr);
	return stdout;
};

beforeAll(async () => {
	state = mkdtempSync(join(tmpdir(), 'mca-counts-'));
	sql(['migrations', 'apply', 'DB']);
	server = await startServer(8793, config, ['--var', `COUNTS_KEY:${key}`], state);
});
afterAll(async () => {
	await server?.stop();
	rmSync(state, { recursive: true, force: true });
});

it('keeps one total for each name on each day, and nothing else', async () => {
	for (const name of ['finished:atomic', 'finished:atomic', 'started:shogi', 'reached:2']) expect(await add(name)).toBe(204);
	const today = new Date().toISOString().slice(0, 10);
	const rows = JSON.parse(sql(['execute', 'DB', '--json', '--command', 'SELECT * FROM counts ORDER BY name'])) as { results: object[] }[];
	expect(rows[0].results).toEqual([
		{ day: today, name: 'finished:atomic', total: 2 },
		{ day: today, name: 'reached:2', total: 1 },
		{ day: today, name: 'started:shogi', total: 1 }
	]);
	const report = (await (await read(key, '10.0.0.2')).json()) as Report;
	expect(report).toEqual({ today, totals: { 'finished:atomic': 2, 'reached:2': 1, 'started:shogi': 1 }, days: rows[0].results });
});

it('refuses names it does not know, other sites and people who asked not to be tracked', async () => {
	const before = await (await read(key, '10.0.0.3')).json();
	for (const body of ['', 'reached:4', 'finished:go', '{"name":"reached:2"}', 'finished:atomic'.padEnd(2000)]) expect(await add(body)).toBe(400);
	expect(await add('reached:2', { ...from('10.0.0.1'), Origin: 'https://example.com' })).toBe(403);
	expect(await add('reached:2', from('10.0.0.1', { DNT: '1' }))).toBe(204);
	expect(await add('reached:2', from('10.0.0.1', { 'Sec-GPC': '1' }))).toBe(204);
	expect(await (await read(key, '10.0.0.3')).json()).toEqual(before);
});

it('shows the totals only to someone with the key, and limits guesses', async () => {
	const none = await send(server, '/counts', undefined, from('10.0.0.4'));
	expect([none.status, await none.json()]).toEqual([401, {}]);
	const answers: number[] = [];
	// Cloudflare counts by the clock minute, so a new one may begin halfway.
	for (let n = 0; n < 11; n++) answers.push((await read(`guess ${n}`, '10.0.0.5')).status);
	expect(answers.slice(0, 5)).toEqual([401, 401, 401, 401, 401]);
	expect(answers).toContain(429);
});

it('limits how fast one address can add', async () => {
	const answers: number[] = [];
	for (let n = 0; n < 61; n++) answers.push(await add('started:chess', from('10.0.0.6')));
	expect(answers.slice(0, 30).every((status) => status === 204)).toBe(true);
	expect(answers).toContain(429);
});
