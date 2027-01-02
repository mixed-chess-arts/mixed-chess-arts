import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { EventGame, GameReport } from '../../src/lib/challenge/event.ts';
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
	it('a site that only looks like a preview', async () => {
		const { id } = await newGame(server);
		const from = async (origin: string) => (await send(server, `/games/${id}`, undefined, { Origin: origin })).status;
		expect(await from('https://c37ea05e-preview.test')).toBe(200);
		expect(await from('https://my-branch-preview.test')).toBe(200);
		for (const origin of ['https://-preview.test', 'https://evil.com/-preview.test', 'https://a.b-preview.test', 'http://a-preview.test', 'https://a-preview.test.evil.com', 'https://a-preview.test:81']) expect(await from(origin), origin).toBe(403);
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
	it('an alarm left from an earlier move ends nothing, and sets the next', async ({ expect }) => {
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

describe.concurrent('a game in a night', () => {
	interface Heard {
		calls: number;
		count: number;
		reports: GameReport[];
	}
	const scramble = async (secret: string) => Buffer.from(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret))).toString('base64');
	const heard = async (night: string) => (await (await fetch(`${server.address}/night/${night}/heard`)).json()) as Heard;
	const trouble = (night: string, how: 'fails' | 'silent', times: number) => fetch(`${server.address}/night/${night}/${how}/${times}`);

	async function start(details: Partial<EventGame> = {}) {
		const night = randomText(16);
		const secrets = { white: randomText(32), black: randomText(32) };
		const person = (name: string) => ({ id: name, name, account: null });
		const game: EventGame = {
			event: { kind: 'night', id: night },
			variant: 'chess',
			clock: null,
			seats: { white: { person: person('Tom'), secret: await scramble(secrets.white) }, black: { person: person('王明'), secret: await scramble(secrets.black) } },
			...details
		};
		const response = await fetch(`${server.address}/night/${night}/start`, { method: 'POST', body: JSON.stringify(game) });
		const id = (await response.json()) as string | null;
		return { night, id, secrets };
	}

	async function play(details: Partial<EventGame> = {}) {
		const { night, id, secrets } = await start(details);
		const [white, black] = await Promise.all([Player.open(server, id!, secrets.white), Player.open(server, id!, secrets.black)]);
		return { night, id: id!, white, black };
	}

	it('tells the night once, with the whole game', async ({ expect }) => {
		const { night, id, white, black } = await play();
		expect(white.view).toMatchObject({ you: 'white', waiting: false, event: 'night', names: { white: 'Tom', black: '王明' }, time: null });
		await white.move('e2e4');
		await black.until((view) => view.moves.length === 1);
		await black.ask({ type: 'resign', round: 0 });
		await expect.poll(async () => (await heard(night)).count).toBe(1);
		const result = { winner: 'white', reason: 'resigned' };
		const { reports } = await heard(night);
		expect(reports).toMatchObject([{ game: id, event: { kind: 'night', id: night }, result, winner: 'white', people: { black: { name: '王明' } }, record: { variant: 'chess', moves: ['e2e4'], result, from: 'night' } }]);
		expect(JSON.stringify(reports)).not.toContain('secret');
		expect(await white.ask({ type: 'again', round: 0, variant: 'chess' })).toBe('not-now');
		expect(await heard(night)).toMatchObject({ calls: 1, count: 1 });
	});

	it('sends it again until the night answers', async ({ expect }) => {
		const { night, id, white } = await play();
		await trouble(night, 'fails', 2);
		await white.ask({ type: 'resign', round: 0 });
		await expect.poll(async () => (await heard(night)).calls).toBe(1);
		expect((await heard(night)).count).toBe(0);
		for (const calls of [2, 3]) {
			await test(server, id, `pass/${10 * minute}`);
			await expect.poll(async () => (await heard(night)).calls).toBe(calls);
		}
		expect((await heard(night)).count).toBe(1);
		await test(server, id, `pass/${24 * 60 * minute}`);
		await new Promise((resolve) => setTimeout(resolve, 500));
		expect(await heard(night)).toMatchObject({ calls: 3, count: 1 });
	});

	it('changes nothing when the answer got lost and it comes twice', async ({ expect }) => {
		const { night, id, white } = await play();
		await trouble(night, 'silent', 1);
		await white.ask({ type: 'resign', round: 0 });
		await expect.poll(async () => (await heard(night)).calls).toBe(1);
		await test(server, id, `pass/${10 * minute}`);
		await expect.poll(async () => (await heard(night)).calls).toBe(2);
		expect((await heard(night)).count).toBe(1);
	});

	it('still tells the night after the server restarts', async ({ expect }) => {
		const { night, id, white } = await play();
		await trouble(night, 'fails', 1);
		await white.ask({ type: 'resign', round: 0 });
		await expect.poll(async () => (await heard(night)).calls).toBe(1);
		await test(server, id, 'restart');
		await test(server, id, `pass/${10 * minute}`);
		await expect.poll(async () => (await heard(night)).count).toBe(1);
	});

	it('hears when a clock runs out, with a different time for each side', async ({ expect }) => {
		const { night, id, white, black } = await play({ clock: { minutes: { white: 5, black: 4 }, bonusSeconds: 0 }, drawWins: 'black' });
		expect(white.view).toMatchObject({ clock: { left: { white: 5 * minute, black: 4 * minute } }, drawWins: 'black' });
		await white.move('e2e4');
		await black.until((view) => view.moves.length === 1);
		await black.move('e7e5');
		await white.until((view) => view.moves.length === 2);
		await test(server, id, `pass/${5 * minute}`);
		await expect.poll(async () => (await heard(night)).reports[0]?.result).toEqual({ winner: 'black', reason: 'time' });
	});

	it('counts a draw as a win with draw odds, and still says it was a draw', async ({ expect }) => {
		// Black has no legal move, and is not in check.
		const { night, white } = await play({ start: '7k/8/8/6Q1/8/8/8/K7 w - - 0 1', drawWins: 'black' });
		await white.move('g5g6');
		await expect.poll(async () => (await heard(night)).count).toBe(1);
		const draw = { winner: null, reason: 'stalemate' };
		expect((await heard(night)).reports[0]).toMatchObject({ winner: 'black', result: draw, record: { start: '7k/8/8/6Q1/8/8/8/K7 w - - 0 1', result: draw } });
	});

	it('is not made from a position that is not valid', async ({ expect }) => {
		expect((await start({ start: 'nonsense' })).id).toBeNull();
		expect((await start({ start: '7k/8/8/6Q1/8/8/8/K7 w - - 0 1' })).id).toMatch(/^[\w-]{22}$/);
	});
});
