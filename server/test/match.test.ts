import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { games } from '../../src/lib/challenge/testing.ts';
import { protocolName, randomText, type Seat } from '../../src/lib/challenge/protocol.ts';
import { keptFinished, keptUnfinished } from '../../src/lib/challenge/table.ts';
import { otherSeat } from '../../src/lib/match/match.ts';
import type { MatchAnswer, MatchAsk, MatchLook, MatchView } from '../../src/lib/match/protocol.ts';
import { abandonedAfter, breaks, claimAfter } from '../../src/lib/match/settings.ts';
import { rules } from '../../src/lib/rules/testing.ts';
import type { VariantId } from '../../src/lib/rules/types.ts';
import { Player, send, site, startServer, test as tell, type Server } from './server.ts';

let server: Server;
beforeAll(async () => void (server = await startServer(8886)));
afterAll(() => server?.stop());

const minute = 60_000;
type Wish = { [T in MatchAsk['type']]: Omit<Extract<MatchAsk, { type: T }>, 'match' | 'bout'> }[MatchAsk['type']];

/** One page with a seat in a match. Keeps every message it was sent, as text. */
class Fighter {
	readonly heard: string[] = [];
	readonly #answers: Extract<MatchAnswer, { type: 'view' }>[] = [];
	#wake = new Set<() => void>();
	view!: MatchView;
	closed: string | number | undefined;

	private constructor(
		readonly socket: WebSocket,
		readonly secret: string
	) {
		socket.addEventListener('message', ({ data }) => {
			this.heard.push(String(data));
			const answer = JSON.parse(String(data)) as MatchAnswer;
			if (answer.type === 'bye') this.closed = answer.why;
			else {
				this.view = answer.view;
				this.#answers.push(answer);
			}
			for (const wake of this.#wake) wake();
		});
		socket.addEventListener('close', ({ code }) => {
			this.closed ??= code;
			for (const wake of this.#wake) wake();
		});
	}

	static async open(id: string, secret: string, origin = site): Promise<Fighter> {
		const options = { protocols: [protocolName, secret], headers: { Origin: origin } } as unknown as string[];
		const socket = new WebSocket(`${server.address.replace('http', 'ws')}/matches/${id}/play`, options);
		const fighter = new Fighter(socket, secret);
		await new Promise<void>((resolve, reject) => {
			socket.addEventListener('open', () => resolve());
			socket.addEventListener('error', () => reject(new Error('refused')));
		});
		await fighter.#wait(() => !!fighter.view);
		return fighter;
	}

	async #wait(fits: () => boolean): Promise<void> {
		const end = Date.now() + 10_000;
		while (!fits()) {
			await new Promise<void>((resolve, reject) => {
				const timer = setTimeout(() => reject(new Error(`Nothing came. Last: ${JSON.stringify(this.view)}`)), end - Date.now());
				const wake = () => (clearTimeout(timer), this.#wake.delete(wake), resolve());
				this.#wake.add(wake);
			});
		}
	}

	until = async (fits: (view: MatchView) => boolean) => (await this.#wait(() => fits(this.view)), this.view);
	untilClosed = async () => (await this.#wait(() => this.closed !== undefined), this.closed);

	say = (wish: object | string) => this.socket.send(typeof wish === 'string' ? wish : JSON.stringify({ match: this.view.match, bout: this.view.bout, ...wish }));

	/** Asks, and returns the refusal, if there was one. */
	async ask(wish: Wish & { match?: number; bout?: number }) {
		const before = this.#answers.length;
		this.say(wish);
		await this.#wait(() => this.#answers.length > before);
		return this.#answers[before].refused;
	}
}

async function made(name = 'Tom') {
	const secret = randomText(32);
	const response = await send(server, '/matches', { name, secret });
	expect(response.status, server.log()).toBe(201);
	return { id: ((await response.json()) as { id: string }).id, secret };
}
const enter = async (id: string, name: string, secret: string) => (await send(server, `/matches/${id}/join`, { name, secret })).json();
const look = async (id: string) => (await (await send(server, `/matches/${id}`)).json()) as MatchLook;
const pass = (id: string, ms: number) => fetch(`${server.address}/match/${id}/pass/${ms}`);
const at = (id: string, action: string) => fetch(`${server.address}/match/${id}/${action}`).then((response) => response.json());

async function begin() {
	const { id, secret } = await made();
	const other = randomText(32);
	expect(await enter(id, 'Ana', other)).toEqual({ joined: true });
	const [host, guest] = await Promise.all([Fighter.open(id, secret), Fighter.open(id, other)]);
	await Promise.all([host, guest].map((each) => each.until((view) => view.connected)));
	return { id, host, guest };
}
type Pair = Awaited<ReturnType<typeof begin>>;

const both = ({ host, guest }: Pair, fits: (view: MatchView) => boolean) => Promise.all([host.until(fits), guest.until(fits)]);

async function ban(pair: Pair, first: VariantId = 'atomic', second: VariantId = 'chess') {
	const banner = pair.host.view.toss!;
	expect(await pair[banner].ask({ type: 'ban', variant: first })).toBeUndefined();
	await pair[otherSeat(banner)].until((view) => view.banning === view.you);
	expect(await pair[otherSeat(banner)].ask({ type: 'ban', variant: second })).toBeUndefined();
	await both(pair, (view) => view.stage === 'pick');
}

async function pick(pair: Pair, host: [VariantId, VariantId] = ['xiangqi', 'janggi'], guest: [VariantId, VariantId] = ['shogi', 'xiangqi']) {
	expect(await pair.host.ask({ type: 'pick', pick: host[0], reserve: host[1] })).toBeUndefined();
	expect(await pair.guest.ask({ type: 'pick', pick: guest[0], reserve: guest[1] })).toBeUndefined();
	await both(pair, (view) => view.stage === 'corner');
}

/** Whoever may choose plays White, both are ready, and both sit down at the game. */
async function sit(pair: Pair) {
	const { host, guest } = pair;
	const { bout } = host.view;
	const { chooser, bouts } = host.view.rounds.at(-1)!;
	if (chooser && bouts.length === 1) {
		expect(await pair[chooser].ask({ type: 'side', side: 'white' })).toBeUndefined();
		await pair[otherSeat(chooser)].until((view) => view.rounds.at(-1)!.bouts[0].white === chooser);
	}
	for (const each of [host, guest]) each.say({ type: 'ready' });
	await both(pair, (view) => view.stage === 'playing' && view.bout === bout);
	const { game, white } = host.view.rounds.at(-1)!.bouts.at(-1)!;
	const players = { host: await Player.open(server, game!, host.secret), guest: await Player.open(server, game!, guest.secret) };
	return { game: game!, white: white!, players };
}

/** Plays the next game, which `loser` resigns. */
async function resign(pair: Pair, loser: Seat) {
	const { players } = await sit(pair);
	const { bout } = pair.host.view;
	await players[loser].ask({ type: 'resign', round: 0 });
	await both(pair, (view) => view.stage === 'over' || view.bout > bout);
}

/** Plays the next game to a draw, by moving pieces back and forth. */
async function draw(pair: Pair) {
	const { players, white } = await sit(pair);
	const { bout } = pair.host.view;
	const loops: Partial<Record<VariantId, string>> = { xiangqi: 'a1a2 a10a9 a2a1 a9a10', shogi: 'h2g2 b8c8 g2h2 c8b8', chaturanga: 'g1f3 g8f6 f3g1 f6g8' };
	const loop = loops[pair.host.view.rounds.at(-1)!.variant]!.split(' ');
	for (let n = 0; !players[white].view.result; n++) {
		const mover = players[n % 2 ? otherSeat(white) : white];
		const other = players[n % 2 ? white : otherSeat(white)];
		expect(await mover.move(loop[n % 4], n)).toBeUndefined();
		await other.until((view) => view.moves.length === n + 1);
	}
	expect(players[white].view.result).toEqual({ winner: null, reason: 'repetition' });
	await both(pair, (view) => view.stage === 'over' || view.bout > bout);
	return white;
}

/** A legal shogi game where nobody takes, promotes, gives check or repeats a position more than twice. */
function quiet(length: number): string[] {
	const game = rules.newGame('shogi');
	const seen = new Map<string, number>();
	let seed = 7;
	const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
	const pieces = () => game.fen().replace(/[^a-zA-Z]/g, '').length;
	try {
		while (game.history().length < length) {
			const before = pieces();
			const fits = game.legalMoves().filter((move) => move.kind === 'move' && !move.promotion).map(({ uci }) => ({ uci, order: random() })).sort((a, b) => a.order - b.order).some(({ uci }) => {
				game.play(uci);
				const position = game.fen().split(' ').slice(0, 2).join(' ');
				const count = (seen.get(position) ?? 0) + 1;
				const status = game.status();
				if (status.over || status.check || count > 2 || pieces() !== before) return (game.undo(), false);
				seen.set(position, count);
				return true;
			});
			if (!fits) throw new Error(`No quiet move after ${game.history().length}`);
		}
		return game.history();
	} finally {
		game.dispose();
	}
}

describe.concurrent('a full match', () => {
	it('three rounds, with each game played in its own room', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair);
		const first = pair.host.view.toss!;
		expect(pair.host.view.rounds[0]).toMatchObject({ variant: first === 'host' ? 'xiangqi' : 'shogi', pickedBy: first, chooser: otherSeat(first) });

		const { players, white, game } = await sit(pair);
		expect(players[white].view).toMatchObject({ you: 'white', event: 'match', time: null, names: { [white === 'host' ? 'white' : 'black']: 'Tom' }, clock: { bonus: 5000, left: { white: 10 * minute, black: 10 * minute } } });
		const { variant } = pair.host.view.rounds[0];
		for (const [n, uci] of games[variant].moves.split(' ').entries()) {
			const mover = players[n % 2 ? otherSeat(white) : white];
			expect(await mover.move(uci, n), uci).toBeUndefined();
			await players[n % 2 ? white : otherSeat(white)].until((view) => view.moves.length === n + 1);
		}
		await both(pair, (view) => view.rounds.length === 2);
		expect(pair.guest.view.rounds[0]).toMatchObject({ winner: white, bouts: [{ game, result: games[variant].result, record: { variant, moves: games[variant].moves.split(' '), from: 'match' } }] });
		expect(pair.guest.view.score[white]).toBe(1);

		await resign(pair, white);
		expect(pair.host.view.rounds[2]).toMatchObject({ variant: 'chaturanga', pickedBy: null, chooser: null, bouts: [{ tossed: true }] });
		await resign(pair, 'guest');
		for (const each of [pair.host, pair.guest]) expect(each.view).toMatchObject({ stage: 'over', ended: { winner: 'host', how: 'won' }, score: { host: 2, guest: 1 } });
		for (const seat of ['host', 'guest'] as const) expect(JSON.stringify(pair[seat].heard)).not.toContain(pair[otherSeat(seat)].secret);
	});

	it('a banned chaturanga, and a decider nobody banned or played', async ({ expect }) => {
		const pair = await begin();
		await ban(pair, 'chaturanga', 'chess');
		for (const seat of ['host', 'guest'] as const) expect(await pair[seat].ask({ type: 'pick', pick: 'chaturanga', reserve: 'shogi' })).toBe('illegal');
		await pick(pair);
		await resign(pair, 'guest');
		await resign(pair, 'host');
		const [, , third] = pair.host.view.rounds;
		expect(third).toMatchObject({ pickedBy: null, chooser: null, bouts: [{ tossed: true }] });
		expect(['antichess', 'atomic', 'janggi']).toContain(third.variant);
		expect(pair.guest.view.rounds[2].variant).toBe(third.variant);
		await resign(pair, 'guest');
		expect(pair.host.view.ended).toEqual({ winner: 'host', how: 'won' });
	});

	it('a shogi game of 500 moves is a draw, and is played again', { timeout: 120_000 }, async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair, ['shogi', 'xiangqi'], ['shogi', 'xiangqi']);
		const { players, white, game } = await sit(pair);
		for (const [n, uci] of quiet(500).entries()) {
			// Faster than any person, so a new connection now and then, or the server closes it for sending too much.
			if (n % 50 === 49) for (const seat of ['host', 'guest'] as const) players[seat] = await Player.open(server, game, pair[seat].secret);
			const mover = players[n % 2 ? otherSeat(white) : white];
			await mover.until((view) => view.moves.length === n);
			expect(mover.view.result).toBeNull();
			expect(await mover.move(uci, n), `${n + 1} ${uci}`).toBeUndefined();
		}
		expect(players[white].view.result ?? (await players[white].until((view) => !!view.result)).result).toEqual({ winner: null, reason: 'too-long' });
		await both(pair, (view) => view.bout === 2);
		const [round] = pair.guest.view.rounds;
		expect(round).toMatchObject({ variant: 'shogi', winner: null, bouts: [{ kind: 'full', winner: null, result: { winner: null, reason: 'too-long' } }, { kind: 'replay', white: otherSeat(white) }] });
		expect(round.bouts[0].record!.moves).toHaveLength(500);
		expect(pair.guest.view.score).toEqual({ host: 0, guest: 0 });
	});

	it('the same pick, then the loser’s reserve', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair, ['xiangqi', 'janggi'], ['xiangqi', 'shogi']);
		expect(pair.host.view.rounds[0]).toMatchObject({ variant: 'xiangqi', pickedBy: 'both', chooser: null });
		await resign(pair, 'guest');
		expect(pair.host.view.rounds[1]).toMatchObject({ variant: 'shogi', pickedBy: 'guest', reserve: true, chooser: 'host' });
		await resign(pair, 'guest');
		expect(pair.host.view.ended).toEqual({ winner: 'host', how: 'won' });
	});

	it('three drawn games in a row: a replay, then the last game, where the draw counts for Black', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair, ['xiangqi', 'shogi'], ['xiangqi', 'shogi']);
		const first = await draw(pair);
		expect(pair.host.view.rounds[0].bouts.at(-1)).toMatchObject({ kind: 'replay', white: otherSeat(first) });
		expect(await draw(pair)).toBe(otherSeat(first));
		expect(pair.host.view.rounds[0].bouts.at(-1)).toMatchObject({ kind: 'last', tossed: true });
		const white = await draw(pair);
		const round = pair.host.view.rounds[0];
		expect(round.winner).toBe(otherSeat(white));
		expect(round.bouts.map(({ result }) => result)).toEqual(Array(3).fill({ winner: null, reason: 'repetition' }));
		expect(pair.host.view.score[otherSeat(white)]).toBe(1);
	});

	it('gives the last game its own clocks and draw odds', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair, ['xiangqi', 'shogi'], ['xiangqi', 'shogi']);
		await draw(pair);
		await draw(pair);
		const { players } = await sit(pair);
		for (const player of Object.values(players)) expect(player.view).toMatchObject({ drawWins: 'black', clock: { bonus: 2000, left: { white: 5 * minute, black: 4 * minute } } });
	});
});

describe.concurrent('secret picks', () => {
	it('no message says what anyone picked until both have', async ({ expect }) => {
		for (const first of ['host', 'guest'] as const) {
			const pair = await begin();
			await ban(pair);
			const from = { host: pair.host.heard.length, guest: pair.guest.heard.length };
			const second = otherSeat(first);
			expect(await pair[first].ask({ type: 'pick', pick: 'janggi', reserve: 'shogi' })).toBeUndefined();
			await pair[second].until((view) => view.picked[first]);

			// Everything the other player could try, to see it early.
			await pair[second].ask({ type: 'there' });
			expect(await pair[second].ask({ type: 'pick', pick: 'shogi', reserve: 'shogi' })).toBe('illegal');
			expect(await pair[second].ask({ type: 'ready' })).toBe('not-now');
			expect(await pair[second].ask({ type: 'side', side: 'white' })).toBe('not-now');
			expect(await pair[second].ask({ type: 'claim' })).toBe('not-now');
			const spy = await Fighter.open(pair.id, pair[second].secret);
			expect(spy.view.picked).toEqual({ host: first === 'host', guest: first === 'guest' });
			const heard = [...pair.host.heard.slice(from.host), ...pair.guest.heard.slice(from.guest), ...spy.heard, JSON.stringify(await look(pair.id))];
			expect(heard.length).toBeGreaterThan(6);
			for (const message of heard) expect(message).not.toMatch(/janggi|shogi/);

			expect(await pair[first].ask({ type: 'pick', pick: 'xiangqi', reserve: 'shogi' })).toBe('not-now');
			expect(await pair[second].ask({ type: 'pick', pick: 'xiangqi', reserve: 'antichess' })).toBeUndefined();
			await pair[first].until((view) => !!view.picks);
			expect(pair[first].view.picks).toEqual({ [first]: { pick: 'janggi', reserve: 'shogi' }, [second]: { pick: 'xiangqi', reserve: 'antichess' } });
		}
	});
});

describe.concurrent('dropping out', () => {
	const leave = async (pair: Pair, seat: Seat) => {
		pair[seat].socket.close();
		await pair[otherSeat(seat)].until((view) => !view.connected);
	};
	/** Too early first, then after five minutes. */
	async function claims(pair: Pair, seat: Seat) {
		expect(await pair[seat].ask({ type: 'claim' })).toBe('not-now');
		await pass(pair.id, claimAfter);
		const refused = await pair[seat].ask({ type: 'claim' });
		if (!refused) expect(pair[seat].view.ended).toEqual({ winner: seat, how: 'claimed' });
		return refused;
	}

	it('while banning', async ({ expect }) => {
		const pair = await begin();
		const first = pair.host.view.toss!;
		await leave(pair, first);
		expect(await claims(pair, otherSeat(first))).toBeUndefined();
	});
	it('while it is not their turn to ban', async ({ expect }) => {
		const pair = await begin();
		const first = pair.host.view.toss!;
		await leave(pair, otherSeat(first));
		expect(await claims(pair, first)).toBe('not-now');
	});
	it('while picking', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await leave(pair, 'guest');
		expect(await claims(pair, 'host')).toBeUndefined();
	});
	it('coming back in time', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await leave(pair, 'guest');
		await pass(pair.id, claimAfter);
		pair.guest = await Fighter.open(pair.id, pair.guest.secret);
		await pair.host.until((view) => view.connected && view.awaySince === null);
		expect(await pair.host.ask({ type: 'claim' })).toBe('not-now');
	});
	it('in a break, the game begins without them, and then it can be claimed if they never move', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair);
		const { chooser } = pair.host.view.rounds[0];
		const stays = otherSeat(chooser!);
		await leave(pair, chooser!);
		await pass(pair.id, breaks.full);
		await pair[stays].until((view) => view.stage === 'playing');
		const bout = pair[stays].view.rounds[0].bouts[0];
		expect(bout.tossed).toBe(true);
		if (bout.white === stays) {
			// Their own turn, so they have to move first.
			expect(await claims(pair, stays)).toBe('not-now');
			const player = await Player.open(server, bout.game!, pair[stays].secret);
			const uci = { xiangqi: 'a1a2', shogi: 'h2g2' }[pair[stays].view.rounds[0].variant as 'xiangqi' | 'shogi'];
			expect(await player.move(uci)).toBeUndefined();
		}
		await pass(pair.id, claimAfter);
		expect(await pair[stays].ask({ type: 'claim' })).toBeUndefined();
		expect(pair[stays].view.ended).toEqual({ winner: stays, how: 'claimed' });
	});
	it('with a clock going down, only the clock decides', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair, ['xiangqi', 'shogi'], ['xiangqi', 'shogi']);
		const { players, white, game } = await sit(pair);
		const black = otherSeat(white);
		await players[white].move('a1a2');
		await players[black].until((view) => view.moves.length === 1);
		await players[black].move('a10a9');
		await leave(pair, white);
		expect(await claims(pair, black)).toBe('not-now');
		await tell(server, game, `pass/${10 * minute}`);
		await pair[black].until((view) => view.rounds.length === 2);
		expect(pair[black].view.rounds[0]).toMatchObject({ winner: black, bouts: [{ result: { reason: 'time' } }] });
	});
	it('both, for a day: no result', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pass(pair.id, abandonedAfter);
		await both(pair, (view) => view.stage === 'over');
		expect(pair.host.view.ended).toEqual({ winner: null, how: 'abandoned' });
	});
});

describe.concurrent('the server', () => {
	it('gives no seat to a third person, and shows only a name', async ({ expect }) => {
		const { id } = await made('王明');
		expect(await look(id)).toEqual({ state: 'open', host: '王明' });
		const ana = randomText(32);
		expect(await enter(id, 'Ana', ana)).toEqual({ joined: true });
		expect(await enter(id, 'Ana', ana)).toEqual({ joined: true });
		expect(await enter(id, 'Eve', randomText(32))).toEqual({ joined: false });
		expect(await look(id)).toEqual({ state: 'full' });
		await expect(Fighter.open(id, randomText(32))).rejects.toThrow('refused');
		await expect(Fighter.open(id, ana, 'https://example.com')).rejects.toThrow('refused');
	});
	it('refuses bad names, messages and addresses', async ({ expect }) => {
		for (const name of ['', 'T', 'x'.repeat(21), '\u202E\u202E\u202E']) expect((await send(server, '/matches', { name, secret: randomText(32) })).status).toBe(400);
		expect((await send(server, '/matches', { name: 'Tom' })).status).toBe(400);
		expect((await send(server, '/matches/nope')).status).toBe(404);
		expect(await look(randomText(16))).toEqual({ state: 'gone' });
		const { host } = await begin();
		host.say('hello');
		expect(await host.untilClosed()).toBe(1008);
	});
	it('makes one game when both are ready at the same moment, and after a restart carries on', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair, ['xiangqi', 'shogi'], ['xiangqi', 'shogi']);
		await at(pair.id, 'restart');
		await Promise.all([pair.host.untilClosed(), pair.guest.untilClosed()]);
		pair.host = await Fighter.open(pair.id, pair.host.secret);
		pair.guest = await Fighter.open(pair.id, pair.guest.secret);
		expect(pair.host.view).toMatchObject({ stage: 'corner', names: { host: 'Tom', guest: 'Ana' } });
		const { game } = await sit(pair);
		const ids = [...pair.host.heard, ...pair.guest.heard].flatMap((text) => (JSON.parse(text) as { view: MatchView }).view.rounds.flatMap(({ bouts }) => bouts.map((bout) => bout.game)));
		expect(new Set(ids.filter(Boolean))).toEqual(new Set([game]));
	});
	it('counts a result once when its answer was lost and it comes twice', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair);
		const { players, game } = await sit(pair);
		await fetch(`${server.address}/match/${pair.id}/silent/1`);
		await players.guest.ask({ type: 'resign', round: 0 });
		await both(pair, (view) => view.rounds.length === 2);
		await tell(server, game, `pass/${10 * minute}`);
		await expect.poll(() => at(pair.id, 'calls')).toBe(2);
		expect(await pair.host.ask({ type: 'there' })).toBeUndefined();
		expect(pair.host.view).toMatchObject({ score: { host: 1, guest: 0 }, bout: 2 });
	});
	it('a rematch needs both, and starts from the bans', async ({ expect }) => {
		const pair = await begin();
		await ban(pair);
		await pick(pair);
		await resign(pair, 'guest');
		await resign(pair, 'guest');
		expect(await pair.guest.ask({ type: 'again' })).toBeUndefined();
		await pair.host.until((view) => view.offer === 'them');
		await pair.host.ask({ type: 'again' });
		await both(pair, (view) => view.match === 1);
		expect(pair.guest.view).toMatchObject({ stage: 'ban', rounds: [], score: { host: 0, guest: 0 } });
	});
	it('deletes a match 14 days after nobody came, or 7 after it ended', async ({ expect }) => {
		const { id } = await made();
		await pass(id, keptUnfinished - minute);
		expect((await look(id)).state).toBe('open');
		await pass(id, minute);
		await expect.poll(async () => (await look(id)).state).toBe('gone');
		expect(await at(id, 'kept')).toBe(0);

		const pair = await begin();
		await pass(pair.id, abandonedAfter);
		await both(pair, (view) => view.stage === 'over');
		await pass(pair.id, keptFinished);
		expect(await pair.host.untilClosed()).toBe('gone');
	});
});
