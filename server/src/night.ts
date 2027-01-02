import type { GameNow, GameReport } from '../../src/lib/challenge/event.ts';
import { waitAfter } from '../../src/lib/challenge/event.ts';
import { isSecret, ping, pong, randomText, silentAfter } from '../../src/lib/challenge/protocol.ts';
import type { GameRecord } from '../../src/lib/games/record.ts';
import {
	act, begin, bouts, mayDo, next, nextDecider, nextRound, ready, redo, replay, undo, wanted, winnerOf,
	type Action, type By, type Details, type Entry, type Night, type Refusal, type Someone
} from '../../src/lib/night/night.ts';
import {
	hostView, longestNightMessage, nightProtocol, playerView, readWish, viewOf, type BoardView, type Joined, type NightAnswer, type NightLook, type Role, type Wish
} from '../../src/lib/night/protocol.ts';
import { resultsOf, type NightResults } from '../../src/lib/night/results.ts';
import { EventKeeper } from './event.ts';
import { storeNight } from './night-store.ts';
import { scramble } from './room.ts';

interface Saved {
	/** Goes up when the shape changes. */
	readonly version: 1;
	readonly id: string;
	readonly entries: readonly Entry[];
	/** When something last happened. */
	readonly touched: number;
	/** The database has it as it is now. It gets a night when it is made, and again once it is over. */
	readonly stored: boolean;
}

/** Kept with each connection while Cloudflare puts this object to sleep. */
interface Connection {
	role: Role;
	/** Only a player's. */
	person: string | null;
	since: number;
}

const hour = 60 * 60 * 1000;
/** A night that nobody has touched for this long was forgotten, so it ends. */
export const forgottenAfter = 24 * hour;
/** After this, only what the database has is left, which has no secrets in it. */
export const deletedAfter = 30 * 24 * hour;

/** How many pages each may have open. */
const mostPages: Record<Role, number> = { host: 6, play: 4, screen: 12 };
/** More messages than this in ten seconds closes the connection. */
const mostMessages = 40;

/**
 * One fight night. ../../src/lib/night/night.ts decides everything. This only stores what happened, talks to
 * the pages, makes the games, and writes the results to the database. It keeps nothing that matters in memory,
 * because Cloudflare may put it to sleep at any time.
 */
export class NightRoom extends EventKeeper {
	readonly #busy = new Map<WebSocket, { from: number; count: number }>();
	#working = false;
	/** Something changed while it was working. */
	#again = false;
	#failures = 0;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		// Answers pings without waking up.
		ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair(ping, pong));
	}

	async create(details: Details, id: string): Promise<void> {
		const now = Date.now();
		this.#save({ version: 1, id, entries: begin(details, now), touched: now, stored: false });
		await this.#work();
	}

	look(): NightLook {
		const saved = this.#load();
		if (!saved) return { state: 'gone' };
		const night = replay(saved.entries);
		if (night.ended) return { state: 'ended', results: this.#results(saved, night) };
		const { name, when, place, featured } = night.details;
		return { state: 'open', name, when, place, featured, people: [...night.people.values()].filter(({ removed }) => !removed).length };
	}

	/** Joining again with the same secret is fine, in case the first answer got lost. */
	async join(name: string | null, secret: string): Promise<Joined> {
		const scrambled = await scramble(secret);
		const saved = this.#load();
		const night = saved && replay(saved.entries);
		if (!night || night.ended) return { joined: false, refused: 'ended' };
		const before = find(night, scrambled);
		if (before) return before.removed ? { joined: false, refused: 'removed' } : { joined: true };
		if (name === null) return { joined: false, refused: 'name' };
		const person = randomText(16);
		const refused = this.#act({ type: 'join', person, name, secret: scrambled }, 'player');
		if (refused) return { joined: false, refused: refused === 'taken' || refused === 'full' ? refused : 'ended' };
		this.#leftNow(person);
		await this.#changed();
		return { joined: true };
	}

	/** Takes a name out of the results. False if this night is not here any more. */
	async forgetName(person: string): Promise<boolean> {
		if (!this.#load()) return false;
		this.#act({ type: 'guest', person, on: true }, 'host');
		await this.#changed();
		return true;
	}

	/** Opens a connection. nights.ts has already checked the host's key. */
	override async fetch(request: Request): Promise<Response> {
		const role = new URL(request.url).pathname.split('/').at(-1) as Role;
		const [name, secret] = (request.headers.get('Sec-WebSocket-Protocol') ?? '').split(',').map((part) => part.trim());
		if (name !== nightProtocol) return new Response(null, { status: 400 });
		const scrambled = role === 'play' && isSecret(secret) ? await scramble(secret) : null;
		const saved = this.#load();
		if (!saved) return new Response(null, { status: 404 });
		const someone = scrambled === null ? undefined : find(replay(saved.entries), scrambled);
		if (role === 'play' && (!someone || someone.removed)) return new Response(null, { status: 403 });

		const person = someone?.id ?? null;
		const tag = person ?? role;
		const pages = this.#open(tag).sort((a, b) => connectionOf(a).since - connectionOf(b).since);
		for (const old of pages.slice(0, Math.max(0, pages.length + 1 - mostPages[role]))) bye(old, 'elsewhere');
		const { 0: client, 1: server } = new WebSocketPair();
		this.ctx.acceptWebSocket(server, [tag]);
		server.serializeAttachment({ role, person, since: Date.now() } satisfies Connection);
		this.#tell(saved, server);
		if (role === 'play') this.#tellHost();
		if (role === 'screen') this.ctx.waitUntil(this.#showBoards([server]));
		return new Response(null, { status: 101, webSocket: client, headers: { 'Sec-WebSocket-Protocol': nightProtocol } });
	}

	override async webSocketMessage(socket: WebSocket, message: string | ArrayBuffer): Promise<void> {
		if (typeof message !== 'string' || message.length > longestNightMessage) return socket.close(1009, 'Too long');
		if (this.#tooBusy(socket)) return socket.close(1008, 'Too many messages');
		const { role, person } = connectionOf(socket);
		const wish = role === 'screen' ? null : readWish(message);
		if (!wish) return socket.close(1008, 'Not understood');
		const saved = this.#load();
		if (!saved) return bye(socket, 'gone');
		const refused = wish.type === 'there' ? undefined : role === 'host' ? this.#hostAsks(saved, wish) : this.#playerAsks(saved, person!, wish);
		if (refused || wish.type === 'there') return this.#tell(saved, socket, refused);
		await this.#changed();
	}

	#hostAsks(saved: Saved, wish: Exclude<Wish, { type: 'there' }>): Refusal | undefined {
		const night = replay(saved.entries);
		const act = (action: Action | null) => (action ? this.#act(action, 'host') : ('not-now' as const));
		switch (wish.type) {
			case 'undo':
			case 'redo': {
				const entries = wish.type === 'undo' ? undo(saved.entries, wish.id) : redo(saved.entries);
				if (!entries) return 'not-now';
				this.#keep(saved, entries);
				return;
			}
			case 'next': {
				const people = next(night, wish.throne);
				return act(people.length ? { type: 'call', throne: wish.throne, people } : null);
			}
			case 'begin-title':
				return act({ type: 'title', variant: wish.variant, rounds: wish.rounds, people: ready(night) });
			case 'begin-round':
				return act(nextRound(night, random));
			case 'begin-decider':
				return act(nextDecider(night, random));
			case 'add-person':
				return act({ type: 'add', person: randomText(16), name: wish.name });
			default:
				return act(wish);
		}
	}

	#playerAsks(saved: Saved, person: string, wish: Exclude<Wish, { type: 'there' }>): Refusal | undefined {
		if (!['out', 'back', 'guest', 'pick', 'side'].includes(wish.type)) return 'not-now';
		const action = wish as Action;
		return mayDo(replay(saved.entries), person, action) ? this.#act(action, 'player') : 'not-now';
	}

	override webSocketClose(socket: WebSocket): void {
		this.#left(socket);
	}

	override webSocketError(socket: WebSocket): void {
		this.#left(socket);
	}

	/** Only storage may change here. See EventKeeper. */
	protected override ended(report: GameReport): void {
		const saved = this.#load();
		if (!saved) return;
		this.ctx.storage.kv.put(recordKey(report.game), report.record);
		// The host may have entered the result by hand, or called the game off. Then theirs counts.
		const bout = bouts(replay(saved.entries)).find(({ game }) => game === report.game);
		if (bout) this.#act({ type: 'result', bout: bout.id, winner: winnerOf(bout, report.winner), game: report.game }, 'server');
	}

	override async gameEnded(report: GameReport): Promise<void> {
		await super.gameEnded(report);
		// The result is safe now, so the game must not send it again, whatever goes wrong below.
		await this.#changed().catch((error: unknown) => console.error('The night could not go on', error));
	}

	override gameMoved(now: GameNow): void {
		this.#show(now, this.#open('screen'));
	}

	/** A game could not be made, the database did not answer, or nobody has done anything for a long time. */
	override async alarm(): Promise<void> {
		const saved = this.#load();
		if (!saved) return;
		const night = replay(saved.entries);
		if (Date.now() >= quietUntil(saved, night)) {
			if (night.ended && saved.stored) {
				for (const socket of this.#open()) bye(socket, 'gone');
				await this.ctx.storage.deleteAlarm();
				await this.ctx.storage.deleteAll();
				return;
			}
			if (!night.ended) {
				this.#act({ type: 'end' }, 'server');
				this.#tellAll();
			}
		}
		await this.#work();
	}

	/** Adds something to the night and keeps it. Tell the pages with `#changed` after. */
	#act(action: Action, by: By): Refusal | undefined {
		const saved = this.#load()!;
		const { entries, refused } = act(saved.entries, action, by, Date.now());
		if (!refused) this.#keep(saved, entries);
		return refused;
	}

	#keep(saved: Saved, entries: readonly Entry[]): void {
		const [before, after] = [replay(saved.entries), replay(entries)];
		const same = JSON.stringify(before.details) === JSON.stringify(after.details) && !before.ended && !after.ended;
		this.#save({ ...saved, entries, touched: Date.now(), stored: saved.stored && same });
	}

	async #changed(): Promise<void> {
		this.#tellAll();
		await this.#work();
	}

	/** Makes the games that are needed, and writes to the database. If either fails, the alarm tries again. */
	async #work(): Promise<void> {
		if (this.#working) {
			this.#again = true;
			return;
		}
		this.#working = true;
		try {
			do {
				this.#again = false;
				await this.#wake();
				await this.#makeGames();
				await this.#store();
			} while (this.#again);
			this.#failures = 0;
		} catch (error) {
			console.error('The night will try again', error);
			this.#failures++;
		} finally {
			this.#working = false;
		}
		await this.#wake();
	}

	async #makeGames(): Promise<void> {
		const saved = this.#load()!;
		const games = wanted(replay(saved.entries), saved.id);
		for (const { bout, details } of games) {
			const game = await this.startGame(details);
			// If the host called it off in the meantime, nobody ever opens this game.
			this.#act({ type: 'started', bout, game }, 'server');
		}
		if (!games.length) return;
		this.#tellAll();
		await this.#showBoards(this.#open('screen'));
	}

	async #store(): Promise<void> {
		const saved = this.#load()!;
		if (saved.stored) return;
		const night = replay(saved.entries);
		await storeNight(this.env.DB, this.#results(saved, night), night.ended);
		const now = this.#load()!;
		if (now.entries.length === saved.entries.length && now.touched === saved.touched) this.#save({ ...now, stored: true });
		else this.#again = true;
	}

	#results({ id }: Saved, night: Night): NightResults {
		return resultsOf(night, id, (game) => this.ctx.storage.kv.get<GameRecord>(recordKey(game)) ?? null);
	}

	/** Setting an alarm counts as a write, so one that is early is left alone. */
	async #wake(): Promise<void> {
		const saved = this.#load()!;
		const night = replay(saved.entries);
		const busy = !saved.stored || wanted(night, saved.id).length > 0;
		const due = busy ? Date.now() + waitAfter(this.#failures) : Math.max(quietUntil(saved, night), Date.now() + 1000);
		const alarm = await this.ctx.storage.getAlarm();
		if (alarm === null || alarm > due) await this.ctx.storage.setAlarm(due);
	}

	/** The boards as they are now, for a screen that has just opened. After that, each move is sent as it comes. */
	async #showBoards(screens: WebSocket[]): Promise<void> {
		const saved = this.#load();
		if (!saved || !screens.length) return;
		const games = bouts(replay(saved.entries)).flatMap(({ game }) => game ?? []);
		await Promise.all(games.map(async (game) => {
			const now = await this.env.GAMES.get(this.env.GAMES.idFromName(game)).now();
			if (now) this.#show(now, screens);
		}));
	}

	#show(now: GameNow, screens: WebSocket[]): void {
		const board: BoardView = { ...now, now: Date.now() };
		for (const screen of screens) send(screen, { type: 'board', board });
	}

	#load(): Saved | undefined {
		return this.ctx.storage.kv.get<Saved>('night');
	}

	#save(saved: Saved): void {
		this.ctx.storage.kv.put('night', saved);
	}

	#tellAll(): void {
		const saved = this.#load();
		if (!saved) return;
		const night = replay(saved.entries);
		for (const socket of this.#open()) {
			const { person } = connectionOf(socket);
			if (person !== null && (night.people.get(person)?.removed ?? true)) bye(socket, 'removed');
			else this.#tell(saved, socket, undefined, night);
		}
	}

	/** Only the host sees who is away. */
	#tellHost(): void {
		const saved = this.#load();
		if (saved) for (const socket of this.#open('host')) this.#tell(saved, socket);
	}

	#tell({ entries }: Saved, socket: WebSocket, refused?: Refusal, night = replay(entries)): void {
		const now = Date.now();
		const { role, person } = connectionOf(socket);
		const view =
			role === 'host' ? hostView(night, entries, (id) => this.#awaySince(id, now), now)
			: person !== null ? playerView(night, night.people.get(person)!, now)
			: viewOf(night, now);
		send(socket, { type: 'view', view, ...(refused && { refused }) });
	}

	/** Connections that have not begun to close. A player's are found by their id, and the others by their role. */
	#open(tag?: string): WebSocket[] {
		return this.ctx.getWebSockets(tag).filter((socket) => socket.readyState === WebSocket.OPEN);
	}

	/** When someone's page was last here, or null if it still is. A phone that loses its signal says nothing, so go by its pings. */
	#awaySince(person: string, now: number): number | null {
		const heard = this.#open(person).map((socket) => Math.max(connectionOf(socket).since, this.ctx.getWebSocketAutoResponseTimestamp(socket)?.getTime() ?? 0));
		const last = Math.max(0, ...heard);
		if (last > now - silentAfter) return null;
		return Math.max(last, this.ctx.storage.kv.get<number>(leftKey(person)) ?? 0);
	}

	#leftNow(person: string): void {
		this.ctx.storage.kv.put(leftKey(person), Date.now());
	}

	#left(socket: WebSocket): void {
		this.#busy.delete(socket);
		socket.close();
		const { person } = connectionOf(socket);
		if (person === null || !this.#load() || this.#open(person).length) return;
		this.#leftNow(person);
		this.#tellHost();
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

const recordKey = (game: string) => `record:${game}`;
const leftKey = (person: string) => `left:${person}`;
const connectionOf = (socket: WebSocket): Connection => socket.deserializeAttachment();
const find = (night: Night, secret: string): Someone | undefined => [...night.people.values()].find((each) => each.secret === secret);
const random = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

/** When to end a night that was forgotten, or to delete one that is over. A night made for next week is not forgotten yet. */
const quietUntil = ({ touched }: Saved, { ended, details }: Night): number => (ended ? touched + deletedAfter : Math.max(touched, details.when) + forgottenAfter);

const send = (socket: WebSocket, answer: NightAnswer): void => socket.send(JSON.stringify(answer));

/** Says why before closing, because a browser may not notice at once that a connection has closed. */
function bye(socket: WebSocket, why: 'gone' | 'elsewhere' | 'removed'): void {
	send(socket, { type: 'bye', why });
	socket.close(1000, why);
}
