import {
	isGameId, isSecret, longestMessage, ping, pong, protocolName, randomText, silentAfter, type Refusal, type Seat
} from '../../src/lib/challenge/protocol.ts';
import type { GameReport } from '../../src/lib/challenge/event.ts';
import {
	ask, began, claim, deletedAt, dueAt, gameFor, gameOver, isDue, join, look, newMatch, otherSeat, seatOf, settle, settleSides, stageOf, viewFor, type Chance, type Match
} from '../../src/lib/match/match.ts';
import { readEntry, readMatchAsk, type MatchAnswer, type MatchLook } from '../../src/lib/match/protocol.ts';
import { newPerson } from '../../src/lib/players/person.ts';
import { EventKeeper } from './event.ts';
import { scramble } from './room.ts';

/** Kept with each connection while Cloudflare puts this object to sleep. */
interface Connection {
	seat: Seat;
	since: number;
}

/** As in room.ts: pages open for one player, and messages in ten seconds. */
const mostPages = 4;
const mostMessages = 40;
/** If a game could not be made, try again after this. */
const again = 5000;

/** The server's own random numbers, which nobody can guess. */
const chance: Chance = (outcomes) => {
	// The few numbers at the top that would make some outcomes likelier are drawn again.
	const fair = 256 - (256 % outcomes);
	for (;;) {
		const [drawn] = crypto.getRandomValues(new Uint8Array(1));
		if (drawn < fair) return drawn % outcomes;
	}
};

/**
 * One match between two people. ../../src/lib/match/match.ts decides everything. This stores it, talks to the
 * two pages, makes the games and sets one alarm. The games themselves are played in rooms of their own.
 */
export class MatchRoom extends EventKeeper {
	readonly #busy = new Map<WebSocket, { from: number; count: number }>();
	/** While a game is being made, so that two messages don't make two. */
	#making = false;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(ping, pong));
	}

	async create(id: string, name: string, secret: string): Promise<void> {
		this.ctx.storage.kv.put('id', id);
		this.#left('host'); // until their page connects
		await this.#save(newMatch(newPerson(name)!, await scramble(secret), Date.now()));
	}

	look(): MatchLook {
		const match = this.#load();
		return match ? look(match) : { state: 'gone' };
	}

	/** `joined` is false if someone else has the seat. */
	async join(name: string, secret: string): Promise<{ joined: boolean }> {
		const scrambled = await scramble(secret);
		const before = this.#load();
		const match = before && join(before, newPerson(name)!, scrambled, chance, Date.now());
		if (!before || !match) return { joined: false };
		if (match !== before) {
			await this.#save(match);
			this.#left('guest'); // until their page connects
			this.#tellAll(match);
		}
		return { joined: true };
	}

	/** Opens a connection. Only someone with a seat gets one. */
	override async fetch(request: Request): Promise<Response> {
		const [name, secret] = (request.headers.get('Sec-WebSocket-Protocol') ?? '').split(',').map((part) => part.trim());
		if (name !== protocolName || !isSecret(secret)) return new Response(null, { status: 400 });
		const scrambled = await scramble(secret);
		const match = this.#load();
		const seat = match && seatOf(match, scrambled);
		if (!seat) return new Response(null, { status: 403 });

		const pages = this.#open(seat).sort((a, b) => connectionOf(a).since - connectionOf(b).since);
		for (const old of pages.slice(0, Math.max(0, pages.length + 1 - mostPages))) bye(old, 'elsewhere');
		const { 0: client, 1: server } = new WebSocketPair();
		this.ctx.acceptWebSocket(server, [seat]);
		server.serializeAttachment({ seat, since: Date.now() } satisfies Connection);
		const settled = settle(match, Date.now());
		if (settled !== match) await this.#save(settled);
		this.#tellAll(settled);
		return new Response(null, { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': protocolName } });
	}

	override async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
		if (typeof message !== 'string' || message.length > longestMessage) return socket.close(1009, 'Too long');
		if (this.#tooBusy(socket)) return socket.close(1008, 'Too many messages');
		const wish = readMatchAsk(message);
		if (!wish) return socket.close(1008, 'Not understood');
		const { seat } = connectionOf(socket);

		// Asking the game takes a moment, and its result may arrive meanwhile. So read the match after it, not before.
		const idle = wish.type === 'claim' ? await this.#idle() : null;
		const now = Date.now();
		const before = this.#load();
		if (!before) return bye(socket, 'gone');
		const match = settle(before, now);
		const { match: after, refused } =
			wish.type === 'there' ? { match } : wish.type === 'claim' ? claim(match, seat, wish, { since: this.#awaySince(otherSeat(seat)), idle }, now) : ask(match, seat, wish, chance, now);
		if (after === before) return this.#tell(after, socket, refused);
		await this.#save(after);
		this.#tellAll(after, socket, refused);
		await this.#startIfDue();
	}

	override webSocketClose(socket: WebSocket): void {
		this.#closed(socket);
	}

	override webSocketError(socket: WebSocket): void {
		this.#closed(socket);
	}

	/** A break is over, nobody has come for a day, or the match is old enough to delete. It may also be early. */
	override async alarm(): Promise<void> {
		const before = this.#load();
		if (!before) return;
		const now = Date.now();
		if (now >= deletedAt(before)) {
			for (const socket of this.#open()) bye(socket, 'gone');
			await this.ctx.storage.deleteAlarm();
			await this.ctx.storage.deleteAll();
			return;
		}
		const match = settle(before, now);
		if (match !== before) {
			await this.#save(match);
			return this.#tellAll(match);
		}
		if (isDue(match, now)) return this.#startIfDue();
		await this.ctx.storage.setAlarm(dueAt(match));
	}

	/** Runs once for each game, and can't wait for anything. See `EventKeeper`. */
	protected override ended({ game, result, winner, record }: GameReport): void {
		const match = this.#load();
		if (match) this.ctx.storage.kv.put('match', gameOver(match, { game, result, winner, record }, chance, Date.now()));
	}

	/** Then tells both pages and sets the alarm. If that fails, the game reports again, and only this part is done again. */
	override async gameEnded(report: GameReport): Promise<void> {
		await super.gameEnded(report);
		const match = this.#load();
		if (!match) return;
		await this.#wake(dueAt(match));
		this.#tellAll(match);
	}

	/** Makes the next game once both are ready or the break is over. */
	async #startIfDue(): Promise<void> {
		const before = this.#load();
		if (this.#making || !before || !isDue(before, Date.now())) return;
		this.#making = true;
		try {
			const match = settleSides(before, chance);
			if (match !== before) this.ctx.storage.kv.put('match', match);
			const game = await this.startGame(gameFor(match, this.ctx.storage.kv.get<string>('id')!));
			const now = this.#load();
			// Nothing else can end a break, but if it did, the new game is never used and deletes itself.
			if (!now || stageOf(now) !== 'corner') return;
			const going = began(now, game, Date.now());
			await this.#save(going);
			this.#tellAll(going);
		} catch (error) {
			console.error('A game was not made', error);
			await this.ctx.storage.setAlarm(Date.now() + again);
		} finally {
			this.#making = false;
		}
	}

	/** The side the game is waiting for, if no clock is going down. */
	async #idle() {
		const game = this.#load()?.rounds.at(-1)?.bouts.at(-1)?.game;
		return game ? this.env.GAMES.get(this.env.GAMES.idFromName(game)).idle() : null;
	}

	#load(): Match | undefined {
		return this.ctx.storage.kv.get<Match>('match');
	}

	async #save(match: Match): Promise<void> {
		this.ctx.storage.kv.put('match', match);
		await this.#wake(dueAt(match));
	}

	/** As in room.ts: an alarm that would go off too early is left alone, because each one is a write. */
	async #wake(due: number): Promise<void> {
		const alarm = await this.ctx.storage.getAlarm();
		if (alarm === null || alarm > due) await this.ctx.storage.setAlarm(due);
	}

	#tellAll(match: Match, asker?: WebSocket, refused?: Refusal): void {
		for (const socket of this.#open()) this.#tell(match, socket, socket === asker ? refused : undefined);
	}

	#tell(match: Match, socket: WebSocket, refused?: Refusal): void {
		const { seat } = connectionOf(socket);
		const awaySince = this.#awaySince(otherSeat(seat));
		const answer: MatchAnswer = { type: 'view', view: viewFor(match, seat, { connected: awaySince === null, awaySince }, Date.now()), ...(refused && { refused }) };
		socket.send(JSON.stringify(answer));
	}

	#open(seat?: Seat): WebSocket[] {
		return this.ctx.getWebSockets(seat).filter((socket) => socket.readyState === WebSocket.OPEN);
	}

	/** Since when a player has had no connection, or null if they have one. A phone that loses its signal says nothing, so go by its last ping. */
	#awaySince(seat: Seat): number | null {
		const pages = this.#open(seat);
		if (!pages.length) return this.ctx.storage.kv.get<number>(`left:${seat}`) ?? null;
		const last = Math.max(...pages.map((page) => Math.max(connectionOf(page).since, this.ctx.getWebSocketAutoResponseTimestamp(page)?.getTime() ?? 0)));
		return last > Date.now() - silentAfter ? null : last;
	}

	#left(seat: Seat): void {
		this.ctx.storage.kv.put(`left:${seat}`, Date.now());
	}

	#closed(socket: WebSocket): void {
		this.#busy.delete(socket);
		socket.close();
		const match = this.#load();
		if (!match) return;
		const { seat } = connectionOf(socket);
		if (!this.#open(seat).length) this.#left(seat);
		this.#tellAll(match);
	}

	#tooBusy(socket: WebSocket): boolean {
		const now = Date.now();
		const busy = this.#busy.get(socket);
		if (!busy || now - busy.from > 10_000) {
			this.#busy.set(socket, { from: now, count: 1 });
			return false;
		}
		return ++busy.count > mostMessages;
	}
}

const connectionOf = (socket: WebSocket): Connection => socket.deserializeAttachment();

function bye(socket: WebSocket, why: 'gone' | 'elsewhere'): void {
	socket.send(JSON.stringify({ type: 'bye', why } satisfies MatchAnswer));
	socket.close(1000, why);
}

/**
 *     POST /matches             makes a match               { name, secret } -> { id }
 *     GET  /matches/:id         looks, and takes no seat    -> MatchLook
 *     POST /matches/:id/join    takes the other seat        { name, secret } -> { joined }
 *     GET  /matches/:id/play    opens the WebSocket, with the secret as its second protocol
 */
export async function answerMatch(
	env: Env, request: Request, route: string, id: string | undefined, body: () => Promise<string>, reply: (status: number, body: object) => Response
): Promise<Response> {
	const room = (name: string) => env.MATCHES.get(env.MATCHES.idFromName(name));
	if (route === 'POST new') {
		const entry = readEntry(await body());
		if (!entry) return reply(400, {});
		const { success } = await env.NEW_GAMES.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
		if (!success) return reply(429, {});
		const made = randomText(16);
		await room(made).create(made, entry.name, entry.secret);
		return reply(201, { id: made });
	}
	if (id === undefined || !isGameId(id)) return reply(404, {});
	if (route === 'GET look') return reply(200, await room(id).look());
	if (route === 'POST join') {
		const entry = readEntry(await body());
		return entry ? reply(200, await room(id).join(entry.name, entry.secret)) : reply(400, {});
	}
	if (route === 'GET play') return request.headers.get('Upgrade') === 'websocket' ? room(id).fetch(request) : reply(426, {});
	return reply(404, {});
}
