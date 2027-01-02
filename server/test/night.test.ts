import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomText } from '../../src/lib/challenge/protocol.ts';
import { games } from '../../src/lib/challenge/testing.ts';
import type { Details } from '../../src/lib/night/night.ts';
import { nightProtocol, type BoardView, type HostView, type Joined, type NightAnswer, type NightLook, type NightView, type PlayerView, type Role, type Wish } from '../../src/lib/night/protocol.ts';
import type { NightSummary } from '../../src/lib/night/results.ts';
import { Player, send, site, startServer, type Server } from './server.ts';

const key = 'the-key-of-the-host-in-these-tests-43-long-';
const minute = 60_000;
const day = 24 * 60 * minute;
const details: Details = { name: 'Friday night', when: Date.now(), place: 'The Crown', featured: 'xiangqi', speed: '5+3', real: false };

let server: Server;
beforeAll(async () => {
	server = await startServer(8795, join(import.meta.dirname, 'night.wrangler.jsonc'));
	await door('tables');
});
afterAll(() => server?.stop());

const door = async <T>(path: string) => (await (await fetch(`${server.address}/test/${path}`)).json()) as T;
const json = async <T>(response: Response | Promise<Response>) => (await (await response).json()) as T;
const look = (night: string) => json<NightLook>(send(server, `/nights/${night}`));
const joinAs = (night: string, name: string, secret: string) => json<Joined>(send(server, `/nights/${night}/join`, { name, secret }));

/** One page of a night. */
class NightPage<View extends NightView> {
	readonly #socket: WebSocket;
	/** Three thrones may wait for the host's page at once. */
	readonly #waiting = new Set<() => void>();
	#answers = 0;
	view!: View;
	refused: string | undefined;
	boards = new Map<string, BoardView>();
	closed: string | undefined;
	/** Everything that came, as it came. */
	heard = '';

	private constructor(socket: WebSocket) {
		this.#socket = socket;
		socket.addEventListener('message', ({ data }) => {
			this.heard += data;
			const answer = JSON.parse(String(data)) as NightAnswer<View>;
			if (answer.type === 'bye') this.closed = answer.why;
			else if (answer.type === 'board') this.boards.set(answer.board.game, answer.board);
			else {
				this.view = answer.view;
				this.refused = answer.refused;
				this.#answers++;
			}
			for (const wake of this.#waiting) wake();
		});
		socket.addEventListener('close', ({ code }) => {
			this.closed ??= String(code);
			for (const wake of this.#waiting) wake();
		});
	}

	static async open<View extends NightView>(night: string, role: Role, secret?: string): Promise<NightPage<View>> {
		const options = { protocols: [nightProtocol, ...(secret ? [secret] : [])], headers: { Origin: site } } as unknown as string[];
		const socket = new WebSocket(`${server.address.replace('http', 'ws')}/nights/${night}/${role}`, options);
		const page = new NightPage<View>(socket);
		await new Promise<void>((resolve, reject) => {
			socket.addEventListener('open', () => resolve());
			socket.addEventListener('error', () => reject(new Error('refused')));
		});
		await page.until(() => true);
		return page;
	}

	async until(fits: (view: View) => boolean): Promise<View> {
		await this.wait(() => !!this.view && fits(this.view));
		return this.view;
	}

	async wait(done: () => boolean): Promise<void> {
		const end = Date.now() + 6000;
		while (!done()) {
			await new Promise<void>((resolve, reject) => {
				const timer = setTimeout(() => reject(new Error(`Nothing came. Closed: ${this.closed}. Last: ${JSON.stringify(this.view)}\n${server.log()}`)), end - Date.now());
				const wake = () => (clearTimeout(timer), this.#waiting.delete(wake), resolve());
				this.#waiting.add(wake);
			});
		}
	}

	/** Asks for something, and waits for the next answer. Returns the refusal, if there was one. */
	async ask(wish: Wish): Promise<string | undefined> {
		const before = this.#answers;
		this.#socket.send(JSON.stringify(wish));
		await this.wait(() => this.#answers > before);
		return this.refused;
	}

	say = (text: string) => this.#socket.send(text);
	leave = () => this.#socket.close();
}

async function newNight(more: Partial<Details> = {}): Promise<string> {
	return (await json<{ id: string }>(send(server, '/nights', { key, details: { ...details, ...more } }))).id;
}

interface Friend {
	name: string;
	secret: string;
	page: NightPage<PlayerView>;
}

async function newFriend(night: string, name: string): Promise<Friend> {
	const secret = randomText(32);
	expect(await joinAs(night, name, secret)).toEqual({ joined: true });
	return { name, secret, page: await NightPage.open<PlayerView>(night, 'play', secret) };
}

async function begin(names: string[], more: Partial<Details> = {}) {
	const night = await newNight(more);
	const host = await NightPage.open<HostView>(night, 'host', key);
	const friends: Record<string, Friend> = {};
	for (const name of names) friends[name] = await newFriend(night, name);
	await host.until(({ people }) => people.length === names.length);
	return { night, host, friends };
}

/** The challenger picks, the champion chooses a side, and both open the game. */
async function openGame(host: NightPage<HostView>, friends: Record<string, Friend>, variant: 'atomic' | 'chess' = 'atomic', throne = 0) {
	await host.ask({ type: 'next', throne });
	const bout = (await host.until(({ thrones }) => !!thrones[throne].bout)).thrones[throne].bout!;
	const [champion, challenger] = bout.players.map(({ name }) => friends[name!]);
	await challenger.page.until(({ you }) => you.bout === bout.id);
	expect(await challenger.page.ask({ type: 'pick', bout: bout.id, variant })).toBeUndefined();
	await champion.page.until(({ thrones }) => thrones[throne].bout?.variant === variant);
	expect(await champion.page.ask({ type: 'side', bout: bout.id, side: 'white' })).toBeUndefined();
	const game = (await host.until(({ thrones }) => !!thrones[throne].bout?.game)).thrones[throne].bout!.game!;
	const [white, black] = await Promise.all([champion, challenger].map(({ secret }) => Player.open(server, game, secret)));
	return { bout: bout.id, game, champion, challenger, white, black };
}

describe.concurrent('a night', () => {
	it('is made only by the host, and found again by them on another phone', async ({ expect }) => {
		expect((await send(server, '/nights', { key: randomText(32), details })).status).toBe(403);
		expect((await send(server, '/nights', { details })).status).toBe(403);
		expect((await send(server, '/nights', { key, details: { ...details, name: '' } })).status).toBe(400);
		const night = await newNight({ name: 'The other phone' });
		expect(await json<NightSummary[]>(send(server, '/nights/open', { key }))).toContainEqual(expect.objectContaining({ id: night, name: 'The other phone' }));
		expect((await send(server, '/nights/open', { key: randomText(32) })).status).toBe(403);
		expect(await look(night)).toEqual({ state: 'open', name: 'The other phone', when: details.when, place: 'The Crown', featured: 'xiangqi', people: 0 });
		expect(await look(randomText(16))).toEqual({ state: 'gone' });
	});

	it('lets people join with a name, and never act for someone else', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo', 'Cy']);
		expect(await joinAs(night, 'ann', randomText(32))).toEqual({ joined: false, refused: 'taken' });
		expect(await joinAs(night, ' ', randomText(32))).toEqual({ joined: false, refused: 'name' });
		expect(await joinAs(night, 'Someone else', friends.Ann.secret)).toEqual({ joined: true });
		expect(host.view.people.map(({ name }) => name)).toEqual(['Ann', 'Bo', 'Cy']);
		for (const [role, secret] of [['host', randomText(32)], ['host', friends.Ann.secret], ['play', randomText(32)], ['play', key]] as const) await expect(NightPage.open(night, role, secret)).rejects.toThrow('refused');

		await host.ask({ type: 'next', throne: 0 });
		const bout = (await friends.Cy.page.until(({ thrones }) => !!thrones[0].bout)).thrones[0].bout!.id;
		const { Ann, Bo, Cy } = friends;
		expect(await Cy.page.ask({ type: 'pick', bout, variant: 'chess' })).toBe('not-now');
		expect(await Ann.page.ask({ type: 'pick', bout, variant: 'chess' })).toBe('not-now');
		expect(await Cy.page.ask({ type: 'out', person: Bo.page.view.you.id })).toBe('not-now');
		for (const wish of [{ type: 'next', throne: 0 }, { type: 'end' }, { type: 'redo' }, { type: 'result', bout, winner: null, variant: 'chess' }] as Wish[]) expect(await Cy.page.ask(wish)).toBe('not-now');
		for (const { page } of [Ann, Bo, Cy]) {
			expect(page.heard).not.toContain('secret');
			expect(page.heard).not.toContain('"deeds"');
		}
		const screen = await NightPage.open(night, 'screen');
		screen.say(JSON.stringify({ type: 'end' }));
		await screen.wait(() => screen.closed !== undefined);
		expect(host.view.ended).toBe(false);
	});

	it('plays a game, shows it on the big screen, and keeps it', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo', 'Cy']);
		const screen = await NightPage.open(night, 'screen');
		const { game, white, black } = await openGame(host, friends);
		expect(white.view).toMatchObject({ you: 'white', names: { white: 'Ann', black: 'Bo' }, event: 'night' });
		const moves = games.atomic.moves.split(' ');
		for (const [n, uci] of moves.entries()) {
			const [mover, other] = n % 2 ? [black, white] : [white, black];
			expect(await mover.move(uci)).toBeUndefined();
			await other.until((view) => view.moves.length === n + 1);
			await screen.wait(() => screen.boards.get(game)?.moves.length === n + 1);
		}
		const after = await host.until(({ thrones }) => thrones[0].defences === 1);
		expect(after.queue.map(({ name }) => name)).toEqual(['Cy', 'Bo']);
		// A screen that opens halfway catches up.
		await host.ask({ type: 'end' });
		const over = (await look(night)) as Extract<NightLook, { state: 'ended' }>;
		expect(over.results).toMatchObject({ games: 1, people: 2, list: [{ variant: 'atomic', byHand: false, record: { moves, from: 'night' } }] });
	});

	it('a screen that opens in the middle of a game shows it at once', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo']);
		const { game, white, black } = await openGame(host, friends, 'chess');
		await white.move('e2e4');
		await black.until(({ moves }) => moves.length === 1);
		const screen = await NightPage.open(night, 'screen');
		await screen.wait(() => screen.boards.get(game)?.moves.length === 1);
		expect(screen.heard).not.toContain('secret');
	});

	it('two thrones calling at the same moment never call the same person', async ({ expect }) => {
		const { night, host } = await begin(['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Flo']);
		const other = await NightPage.open<HostView>(night, 'host', key);
		await host.ask({ type: 'thrones', count: 3 });
		for (const [n, page] of [host, other, host, other, host].entries()) page.say(JSON.stringify({ type: 'next', throne: n % 3 }));
		const { thrones } = await host.until(({ thrones }) => thrones.every(({ bout }) => bout));
		const called = thrones.flatMap(({ bout }) => bout!.players.map(({ name }) => name));
		expect(new Set(called).size).toBe(6);
	});

	it('a result by hand counts, and the game on the server then changes nothing', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo']);
		const { bout, challenger, white } = await openGame(host, friends, 'chess');
		const winner = challenger.page.view.you.id;
		expect(await host.ask({ type: 'result', bout, winner })).toBeUndefined();
		await white.ask({ type: 'resign', round: 0 });
		await new Promise((resolve) => setTimeout(resolve, 500));
		expect(await host.ask({ type: 'there' })).toBeUndefined();
		expect(host.view.thrones[0]).toMatchObject({ champion: { name: 'Bo' }, defences: 0, bout: null });
		await host.ask({ type: 'undo', id: host.view.deeds[0].id });
		expect(host.view.thrones[0].bout).toMatchObject({ id: bout });
		await host.ask({ type: 'redo' });
		await host.ask({ type: 'end' });
		const over = (await look(night)) as Extract<NightLook, { state: 'ended' }>;
		expect(over.results.list).toMatchObject([{ winner, byHand: true, record: null }]);
	});

	it('goes on when the host opens it on another phone, and after a restart', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo']);
		await host.ask({ type: 'next', throne: 0 });
		host.leave();
		await door(`${night}/restart`);
		const other = await NightPage.open<HostView>(night, 'host', key);
		expect(other.view.thrones[0].bout!.players.map(({ name }) => name)).toEqual(['Ann', 'Bo']);
		const back = await NightPage.open<PlayerView>(night, 'play', friends.Bo.secret);
		expect(back.view.you).toMatchObject({ name: 'Bo', throne: 0 });
	});

	it('tells the host since when someone has been away', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo']);
		expect(host.view.people.map(({ away }) => away)).toEqual([null, null]);
		friends.Ann.page.leave();
		await host.until(({ people }) => people[0].away !== null);
		await door(`${night}/pass/${3 * minute}`);
		await host.ask({ type: 'there' });
		expect(host.view.now - host.view.people[0].away!).toBeGreaterThan(2 * minute);
		await NightPage.open(night, 'play', friends.Ann.secret);
		await host.until(({ people }) => people[0].away === null);
	});

	it('closes the page of someone the host removes, and keeps them out', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo']);
		await host.ask({ type: 'remove', person: friends.Ann.page.view.you.id });
		await friends.Ann.page.wait(() => friends.Ann.page.closed === 'removed');
		expect(await joinAs(night, 'Ann', friends.Ann.secret)).toEqual({ joined: false, refused: 'removed' });
		await expect(NightPage.open(night, 'play', friends.Ann.secret)).rejects.toThrow('refused');
	});

	it('ends by itself a day after everyone forgot it, and later keeps only the results', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo']);
		const { bout } = await openGame(host, friends, 'chess');
		await host.ask({ type: 'result', bout, winner: null });
		await host.ask({ type: 'next', throne: 0 });
		await door(`${night}/pass/${day + minute}`);
		await host.until(({ ended }) => ended);
		const over = await look(night);
		expect(over).toMatchObject({ state: 'ended', results: { games: 1 } });
		await door(`${night}/pass/${31 * day}`);
		await host.wait(() => host.closed === 'gone');
		expect(await door<number>(`${night}/kept`)).toBe(0);
		const later = await look(night);
		expect(later).toMatchObject({ state: 'ended', results: { games: 1, people: 2, players: [{ name: 'Ann' }, { name: 'Bo' }] } });

		const ann = (later as Extract<NightLook, { state: 'ended' }>).results.players[0].id;
		expect((await send(server, `/nights/${night}/guest`, { key: randomText(32), person: ann })).status).toBe(403);
		expect((await send(server, `/nights/${night}/guest`, { key, person: ann })).status).toBe(200);
		expect(await look(night)).toMatchObject({ results: { players: [{ name: null }, { name: 'Bo' }] } });
	});

	it('is not forgotten before it has begun', async ({ expect }) => {
		const night = await newNight({ when: Date.now() + 7 * day });
		await door(`${night}/pass/${6 * day}`);
		await new Promise((resolve) => setTimeout(resolve, 500));
		expect((await look(night)).state).toBe('open');
	});
});

describe('a whole night', () => {
	it('12 people on three thrones, where some drop out, and every result adds up', async ({ expect }) => {
		const names = ['Ann', 'Bo', 'Cy', 'Di', 'Ed', 'Flo', 'Gus', 'Hana', 'Ian', 'Jo', 'Kim', '王明'];
		const { night, host, friends } = await begin(names, { name: 'Full night' });
		const screen = await NightPage.open(night, 'screen');
		await host.ask({ type: 'thrones', count: 3 });
		const wins = new Map(names.map((name) => [name, 0]));
		const played = new Map(names.map((name) => [name, 0]));
		const count = (map: Map<string, number>, name: string) => map.set(name, map.get(name)! + 1);

		/** One throne for the whole evening. All three go on at once. */
		async function runThrone(throne: number) {
			for (let n = 0; n < 8; n++) {
				const { game, champion, challenger, white, black } = await openGame(host, friends, n % 2 ? 'chess' : 'atomic', throne);
				await white.move(n % 2 ? 'e2e4' : 'g1f3');
				await black.until(({ moves }) => moves.length === 1);
				if (n % 3 === 0) {
					// Their phone goes to sleep in the middle of the game, and wakes again.
					challenger.page.leave();
					black.leave();
					challenger.page = await NightPage.open(night, 'play', challenger.secret);
				}
				const championWins = (throne + n) % 3 !== 0;
				const [winner, loser] = championWins ? [champion, challenger] : [challenger, champion];
				const quits = await Player.open(server, game, loser.secret);
				await quits.ask({ type: 'resign', round: 0 });
				await host.until(({ thrones }) => !thrones[throne].bout);
				count(wins, winner.name);
				count(played, winner.name);
				count(played, loser.name);
				if (n === 3) {
					// Someone goes for a drink, and comes back later.
					const you = loser.page.view.you.id;
					if (!(await loser.page.ask({ type: 'out', person: you }))) setTimeout(() => loser.page.say(JSON.stringify({ type: 'back', person: you })), 300);
				}
			}
		}
		await Promise.all([0, 1, 2].map(runThrone));
		await host.ask({ type: 'end' });
		await screen.until(({ ended }) => ended);

		const { results } = (await look(night)) as Extract<NightLook, { state: 'ended' }>;
		expect(results.games).toBe(24);
		for (const name of names) expect(results.players.find((row) => row.name === name) ?? { games: 0, wins: 0 }, name).toMatchObject({ games: played.get(name), wins: wins.get(name) });
		expect(results.best!.defences).toBe(Math.max(...results.players.map(({ defences }) => defences)));
		expect(results.list.every(({ record }) => record?.result)).toBe(true);
		await expect.poll(async () => (await json<NightSummary[]>(send(server, '/nights'))).find(({ id }) => id === night)).toMatchObject({ name: 'Full night', games: 24 });
	}, 60_000);

	// Last, because it breaks the database for everyone.
	it('goes on without the database, and writes to it once it is back', async ({ expect }) => {
		const { night, host, friends } = await begin(['Ann', 'Bo']);
		await door('break');
		const { white } = await openGame(host, friends);
		await white.ask({ type: 'resign', round: 0 });
		await host.until(({ thrones }) => !thrones[0].bout);
		await host.ask({ type: 'end' });
		expect(await look(night)).toMatchObject({ state: 'ended', results: { games: 1 } });
		await door('mend');
		await door(`${night}/pass/0`);
		await expect.poll(async () => (await json<NightSummary[]>(send(server, '/nights'))).some(({ id }) => id === night)).toBe(true);
	});
});
