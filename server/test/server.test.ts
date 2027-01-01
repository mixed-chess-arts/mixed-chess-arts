import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { games } from '../../src/lib/challenge/testing.ts';
import { keptFinished, keptUnfinished } from '../../src/lib/challenge/table.ts';
import { randomText, type Look } from '../../src/lib/challenge/protocol.ts';
import { variantIds } from '../../src/lib/rules/types.ts';
import { begin, newGame, Player, send, site, startServer, test, type Server } from './server.ts';

let server: Server;
beforeAll(async () => void (server = await startServer(8791)));
afterAll(() => server?.stop());

const minute = 60_000;
const look = async (id: string) => (await (await send(server, `/games/${id}`)).json()) as Look;
const usual = { a: false, i: false };

describe.concurrent('a full game', () => {
	it.each(variantIds)('%s', async (variant) => {
		const { players } = await begin(server, { variant });
		const { host, guest } = players;
		if (variant === 'janggi') {
			expect(await guest.ask({ type: 'setup', round: 0, swaps: usual })).toBeUndefined();
			await host.until((view) => view.choosing === 'white');
			expect(await host.ask({ type: 'setup', round: 0, swaps: usual })).toBeUndefined();
			await guest.until((view) => view.choosing === null);
		}
		const moves = games[variant].moves.split(' ');
		for (const [n, uci] of moves.entries()) {
			const [mover, other] = n % 2 ? [guest, host] : [host, guest];
			expect(await mover.move(uci), uci).toBeUndefined();
			await other.until((view) => view.moves.length === n + 1);
		}
		for (const { view } of [host, guest]) expect(view).toMatchObject({ moves, result: games[variant].result });
	});
});

describe.concurrent('the server refuses', () => {
	it('an illegal move, and a move out of turn', async () => {
		const { host, guest } = (await begin(server)).players;
		expect(await host.move('e2e5')).toBe('illegal');
		expect(await guest.move('e7e5')).toBe('not-your-turn');
		expect(await guest.move('e2e4')).toBe('not-your-turn');
		expect(host.view.moves).toEqual([]);
	});
	it('a wrong secret, or none', async () => {
		const { id } = await begin(server);
		await expect(Player.open(server, id, randomText(32))).rejects.toThrow('refused');
		await expect(Player.open(server, id, 'short')).rejects.toThrow('refused');
		await expect(Player.open(server, randomText(16), randomText(32))).rejects.toThrow('refused');
	});
	it('a third person', async () => {
		const { id, guest } = await begin(server);
		expect(await look(id)).toEqual({ state: 'full' });
		expect(await (await send(server, `/games/${id}/join`, { secret: randomText(32) })).json()).toEqual({ joined: false });
		expect(await (await send(server, `/games/${id}/join`, { secret: guest })).json()).toEqual({ joined: true });
	});
	it('any other site', async () => {
		const { id, host } = await newGame(server);
		for (const headers of [{}, { Origin: 'https://example.com' }, { Origin: `${site}.example.com` }] as Record<string, string>[]) {
			const response = await send(server, `/games/${id}`, undefined, headers);
			expect(response.status).toBe(403);
			expect(response.headers.get('access-control-allow-origin')).toBeNull();
		}
		await expect(Player.open(server, id, host, 'https://example.com')).rejects.toThrow('refused');
	});
	it('messages that are too long, or that it does not know, or too many', async () => {
		const { id, host, guest } = await begin(server);
		for (const [message, code] of [['x'.repeat(513), 1009], ['hello', 1008]] as const) {
			const player = await Player.open(server, id, host);
			player.say(message);
			expect(await player.untilClosed()).toBe(code);
		}
		const noisy = await Player.open(server, id, guest);
		for (let n = 0; n < 60; n++) noisy.say({ type: 'there' });
		expect(await noisy.untilClosed()).toBe(1008);
		expect((await send(server, '/games', 'x'.repeat(2000))).status).toBe(400);
		expect((await send(server, '/games', { variant: 'checkers' })).status).toBe(400);
		expect((await send(server, '/games/no-such-id')).status).toBe(404);
	});
});

describe.concurrent('connections', () => {
	it('opening the link takes no seat', async () => {
		const { id } = await newGame(server, { variant: 'shogi', time: '10+5' });
		for (let n = 0; n < 3; n++) expect(await look(id)).toEqual({ state: 'open', variant: 'shogi', time: '10+5', side: 'black' });
	});
	it('the host sees their friend arrive, leave and come back', async () => {
		const { id, host, guest } = await newGame(server);
		const first = await Player.open(server, id, host);
		expect(first.view).toMatchObject({ waiting: true, connected: false });
		await send(server, `/games/${id}/join`, { secret: guest });
		await first.until((view) => !view.waiting);
		const second = await Player.open(server, id, guest);
		await first.until((view) => view.connected);
		await first.move('e2e4');
		second.leave();
		await first.until((view) => !view.connected);
		const back = await Player.open(server, id, guest);
		expect(back.view.moves).toEqual(['e2e4']);
		await first.until((view) => view.connected);
		expect(await back.move('e7e5')).toBeUndefined();
	});
	it('a move sent twice counts once', async () => {
		const { id, guest, players } = await begin(server);
		await players.host.move('e2e4');
		await players.guest.until((view) => view.moves.length === 1);
		await players.guest.move('e7e5');
		const again = await Player.open(server, id, guest);
		expect(await again.move('e7e5', 1)).toBeUndefined();
		expect(again.view.moves).toEqual(['e2e4', 'e7e5']);
	});
	it('a game survives the server restarting', async () => {
		const { id, host, players } = await begin(server, { variant: 'shogi' });
		await players.host.move('a3a4');
		await test(server, id, 'restart');
		await players.host.untilClosed();
		const back = await Player.open(server, id, host);
		expect(back.view.moves).toEqual(['a3a4']);
	});
	it('keeps only the newest pages of one player', async () => {
		const { id, host, players } = await begin(server);
		for (let n = 0; n < 4; n++) await Player.open(server, id, host);
		expect(await players.host.untilClosed()).toBe('elsewhere');
	});
});

describe.concurrent('time', () => {
	it('the alarm ends a game when a clock runs out', async () => {
		const { id, players } = await begin(server, { time: '5+3' });
		const { host, guest } = players;
		await host.move('e2e4');
		await guest.until((view) => view.moves.length === 1);
		await guest.move('e7e5');
		await host.until((view) => view.clock?.running === 'white');
		expect(await test<number>(server, id, `pass/${4 * minute}`)).toBeLessThanOrEqual(minute);
		await new Promise((resolve) => setTimeout(resolve, 300));
		expect(guest.view.result).toBeNull();
		await test(server, id, `pass/${minute}`);
		for (const player of [host, guest]) expect((await player.until((view) => !!view.result)).result).toEqual({ winner: 'black', reason: 'time' });
	});
	it('an alarm left from an earlier move ends nothing, and sets the next', async () => {
		const { id, players } = await begin(server, { time: '5+3' });
		const { host, guest } = players;
		await host.move('e2e4');
		await guest.until((view) => view.moves.length === 1);
		await guest.move('e7e5');
		await host.until((view) => view.moves.length === 2);
		await test(server, id, `pass/${4 * minute}`);
		await host.move('g1f3'); // White had a minute left. Black has five, so the old alarm is early.
		await test(server, id, `pass/${2 * minute}`);
		await expect.poll(async () => (await test<{ alarms: number }>(server, id, 'counts')).alarms).toBe(1);
		expect(host.view.result).toBeNull();
		await test(server, id, `pass/${3 * minute}`);
		expect((await host.until((view) => !!view.result)).result).toEqual({ winner: 'white', reason: 'time' });
	});
	it('deletes an unfinished game after 14 days, and a finished one after 7', async () => {
		const unfinished = await begin(server);
		await test(server, unfinished.id, `pass/${keptUnfinished - minute}`);
		expect(await look(unfinished.id)).toEqual({ state: 'full' });
		await test(server, unfinished.id, `pass/${minute}`);
		expect(await unfinished.players.host.untilClosed()).toBe('gone');

		const finished = await begin(server);
		await finished.players.host.ask({ type: 'resign', round: 0 });
		await test(server, finished.id, `pass/${keptFinished}`);
		expect(await finished.players.guest.untilClosed()).toBe('gone');
		for (const { id } of [unfinished, finished]) {
			expect(await look(id)).toEqual({ state: 'gone' });
			expect(await test(server, id, 'kept')).toBe(0);
		}
	});
});

it('they play again with sides swapped, in another variant', async () => {
	const { host, guest } = (await begin(server)).players;
	await host.ask({ type: 'resign', round: 0 });
	await guest.until((view) => !!view.result);
	await guest.ask({ type: 'again', round: 0, variant: 'xiangqi' });
	await host.until((view) => view.offer?.by === 'them');
	await host.ask({ type: 'again', round: 0, variant: 'xiangqi' });
	await guest.until((view) => view.round === 1);
	expect(guest.view).toMatchObject({ variant: 'xiangqi', you: 'white', moves: [], result: null });
	expect(await guest.move('h3h5')).toBeUndefined();
});
