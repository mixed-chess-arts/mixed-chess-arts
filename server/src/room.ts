import { DurableObject } from 'cloudflare:workers';
import {
	isSecret, longestMessage, ping, pong, protocolName, readAsk, silentAfter, type Answer, type Look, type NewGame, type Refusal, type Seat
} from '../../src/lib/challenge/protocol.ts';
import type { EventGame, GameNow } from '../../src/lib/challenge/event.ts';
import { ask, deletedAt, dueAt, gameNow, heard, join, look, newEventTable, newTable, notHeard, reportOf, seatOf, sentAt, settle, viewFor, type Table } from '../../src/lib/challenge/table.ts';
import { keeperOf } from './event.ts';
import { loadRules } from './ffish.ts';

/** Kept with each connection while Cloudflare puts this object to sleep. */
interface Connection {
	seat: Seat;
	since: number;
}

/** Someone may have the game open in a few tabs. More than this is a mistake or an attack. */
const mostPages = 4;
/** More messages than this in ten seconds closes the connection. */
const mostMessages = 40;

/**
 * One game between two people. ../../src/lib/challenge/table.ts decides everything. This only stores the
 * game, talks to the two pages, and sets one alarm. Cloudflare puts it to sleep between moves, so it reads
 * the game from storage each time and keeps nothing that matters in memory.
 */
export class GameRoom extends DurableObject<Env> {
	/** Set here, and lost in a sleep, which is fine: someone sending too much never lets it sleep. */
	readonly #busy = new Map<WebSocket, { from: number; count: number }>();

	/** While a result is on its way to its night or match. */
	#reporting = false;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		// Answers pings without waking up.
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(ping, pong));
	}

	async create(details: NewGame): Promise<void> {
		await this.#save(newTable({ ...details, secret: await scramble(details.secret) }, Date.now()));
	}

	/** For a night or a match. The page can't ask for this. */
	async createForEvent(details: EventGame, id: string): Promise<void> {
		if (details.start !== undefined) (await loadRules()).newGame(details.variant, details.start).dispose(); // fails if it is not valid
		await this.#save(newEventTable(details, id, Date.now()));
	}

	look(): Look {
		const table = this.#load();
		return table ? look(table) : { state: 'gone' };
	}

	/** For a night's big screen. Null for any other game. */
	now(): GameNow | null {
		const table = this.#load();
		return table ? gameNow(table) : null;
	}

	/** `joined` is false if someone else has the seat. */
	async join(secret: string): Promise<{ joined: boolean }> {
		const scrambled = await scramble(secret);
		const before = this.#load();
		const table = before && join(before, scrambled, Date.now());
		if (!before || !table) return { joined: false };
		if (table !== before) {
			await this.#save(table);
			this.#tellAll(table);
		}
		return { joined: true };
	}

	/** Opens a connection. Only someone with a seat gets one. */
	override async fetch(request: Request): Promise<Response> {
		const [name, secret] = (request.headers.get('Sec-WebSocket-Protocol') ?? '').split(',').map((part) => part.trim());
		if (name !== protocolName || !isSecret(secret)) return new Response(null, { status: 400 });
		const scrambled = await scramble(secret);
		const table = this.#load();
		const seat = table && seatOf(table, scrambled);
		if (!seat) return new Response(null, { status: 403 });

		const pages = this.#open(seat).sort((a, b) => connectionOf(a).since - connectionOf(b).since);
		for (const old of pages.slice(0, Math.max(0, pages.length + 1 - mostPages))) bye(old, 'elsewhere');
		const { 0: client, 1: server } = new WebSocketPair();
		this.ctx.acceptWebSocket(server, [seat]);
		server.serializeAttachment({ seat, since: Date.now() } satisfies Connection);
		const settled = settle(table, Date.now());
		if (settled !== table) await this.#save(settled);
		this.#tellAll(settled);
		if (settled !== table) this.ctx.waitUntil(this.#report());
		return new Response(null, { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': protocolName } });
	}

	override async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
		if (typeof message !== 'string' || message.length > longestMessage) return socket.close(1009, 'Too long');
		if (this.#tooBusy(socket)) return socket.close(1008, 'Too many messages');
		const wish = readAsk(message);
		if (!wish) return socket.close(1008, 'Not understood');
		const { seat } = connectionOf(socket);

		// Nobody's clock pays for the server's own work: a move counts from when it came, and the reply from when it is sent.
		const now = Date.now();
		// Loading takes a moment, and another message may arrive meanwhile. So read the game after it, not before.
		const rules = wish.type === 'move' ? await loadRules() : noRules;
		const table = this.#load();
		if (!table) return bye(socket, 'gone');
		const { table: answered, refused } = wish.type === 'there' ? { table: settle(table, now) } : ask(rules, table, seat, wish, now);
		if (answered === table) return this.#tell(table, socket, refused);
		const after = wish.type === 'move' ? sentAt(answered, Date.now()) : answered;
		await this.#save(after);
		this.#tellAll(after, socket, refused);
		if (after.result) this.ctx.waitUntil(this.#report());
		const shown = gameNow(after);
		if (shown && after.event) this.ctx.waitUntil(Promise.resolve(keeperOf(this.env, after.event).gameMoved(shown)).catch(() => {}));
	}

	override webSocketClose(socket: WebSocket): void {
		this.#left(socket);
	}

	override webSocketError(socket: WebSocket): void {
		this.#left(socket);
	}

	/** A clock ran out, a result needs sending again, or the game is old enough to delete. It may also be early: see `#save`. */
	override async alarm(): Promise<void> {
		const table = this.#load();
		if (!table) return;
		const now = Date.now();
		if (now >= deletedAt(table)) {
			for (const socket of this.#open()) bye(socket, 'gone');
			await this.ctx.storage.deleteAlarm();
			await this.ctx.storage.deleteAll();
			return;
		}
		const settled = settle(table, now);
		if (settled !== table) {
			await this.#save(settled);
			this.#tellAll(settled);
			return this.#report();
		}
		if (table.unsent && now >= table.unsent.due) return this.#report();
		await this.ctx.storage.setAlarm(dueAt(table));
	}

	/** Tells the night or match how the game ended. If it doesn't answer, the alarm tries again. */
	async #report(): Promise<void> {
		const table = this.#load();
		const report = table && reportOf(table);
		if (!report || this.#reporting) return;
		this.#reporting = true;
		try {
			const told = await keeperOf(this.env, report.event).gameEnded(report).then(
				() => true,
				(error: unknown) => (console.error('A result was not received', error), false)
			);
			const now = this.#load();
			if (now?.unsent) await this.#save(told ? heard(now) : notHeard(now, Date.now()));
		} finally {
			this.#reporting = false;
		}
	}

	#load(): Table | undefined {
		return this.ctx.storage.kv.get<Table>('game');
	}

	/**
	 * The free plan counts each write, and setting an alarm is one. So an alarm that would go off too early is
	 * left alone: it finds nothing to do, and sets the next. One that would be too late is moved.
	 */
	async #save(table: Table): Promise<void> {
		this.ctx.storage.kv.put('game', table);
		const due = dueAt(table);
		const alarm = await this.ctx.storage.getAlarm();
		if (alarm === null || alarm > due) await this.ctx.storage.setAlarm(due);
	}

	/** Sends everyone the game as they see it. `refused` goes only to the page that asked. */
	#tellAll(table: Table, asker?: WebSocket, refused?: Refusal): void {
		for (const socket of this.#open()) this.#tell(table, socket, socket === asker ? refused : undefined);
	}

	#tell(table: Table, socket: WebSocket, refused?: Refusal): void {
		const now = Date.now();
		const { seat } = connectionOf(socket);
		const connected = this.#open(seat === 'host' ? 'guest' : 'host').some((other) => this.#lastHeard(other) > now - silentAfter);
		const answer: Answer = { type: 'view', view: viewFor(table, seat, connected, now), ...(refused && { refused }) };
		socket.send(JSON.stringify(answer));
	}

	/** Connections that have not begun to close. */
	#open(seat?: Seat): WebSocket[] {
		return this.ctx.getWebSockets(seat).filter((socket) => socket.readyState === WebSocket.OPEN);
	}

	/** A phone that loses its signal says nothing, so go by its last ping. */
	#lastHeard(socket: WebSocket): number {
		const { since } = connectionOf(socket);
		return Math.max(since, this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? 0);
	}

	#left(socket: WebSocket): void {
		this.#busy.delete(socket);
		socket.close();
		const table = this.#load();
		if (table) this.#tellAll(table);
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

/** Says why before closing, because a browser may not notice at once that a connection has closed. */
function bye(socket: WebSocket, why: 'gone' | 'elsewhere'): void {
	socket.send(JSON.stringify({ type: 'bye', why } satisfies Answer));
	socket.close(1000, why);
}

/** Only a move needs ffish. */
const noRules = {
	newGame(): never {
		throw new Error('Only a move needs the rules');
	}
};

/** SHA-256. Secrets are long and random, so they need no salt. */
export async function scramble(secret: string): Promise<string> {
	const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
	return btoa(String.fromCharCode(...new Uint8Array(hash)));
}
