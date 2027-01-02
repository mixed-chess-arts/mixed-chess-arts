/** How a page reaches the game server. Call these in the browser only. */
import { keep, recall, forget } from '#lib/saving/index.ts';
import { ping, pingEvery, pong, protocolName, type Answer, type Ask, type Look, type NewGame } from './protocol.ts';

/** Someone made too many games in a minute. */
export class TooMany extends Error {}

async function call<T>(path: string, body?: object): Promise<T> {
	const response = await fetch(`${__GAME_SERVER__}/games${path}`, {
		...(body && { method: 'POST', body: JSON.stringify(body) }),
		signal: AbortSignal.timeout(10_000)
	});
	if (response.status === 429) throw new TooMany();
	if (!response.ok) throw new Error(`The game server said ${response.status}`);
	return response.json() as Promise<T>;
}

export const makeGame = async (details: NewGame): Promise<string> => (await call<{ id: string }>('', details)).id;
export const lookAt = (id: string): Promise<Look> => call(`/${id}`);
/** False if someone else has the seat, or the game is gone. Asking again with the same secret is harmless. */
export const takeSeat = async (id: string, secret: string): Promise<boolean> => (await call<{ joined: boolean }>(`/${id}/join`, { secret })).joined;

/** The secret that says which player you are. Without it, this device can't get back into the game. */
const key = (id: string) => `challenge-${id}`;
export const recallSecret = (id: string): string | null => recall(key(id))?.split(' ')[0] ?? null;
export const keepSecret = (id: string, secret: string): boolean => keep(key(id), secret);
/** Remembers that a finished game was counted, so opening it again doesn't count it twice. False if it was already. */
export function countOnce(id: string, round: number): boolean {
	const [secret, counted] = recall(key(id))?.split(' ') ?? [];
	if (!secret || Number(counted ?? -1) >= round) return false;
	keep(key(id), `${secret} ${round}`);
	return true;
}
export const forgetSecret = (id: string): boolean => forget(key(id));

interface Handlers {
	/** `fresh` is true for the first answer after connecting. */
	answer: (answer: Answer, fresh: boolean) => void;
	online: (online: boolean) => void;
}

/** How long to wait for a reply to a ping before giving up on the connection. */
const patience = 6000;
const longestWait = 10_000;

/**
 * A connection that mends itself. Phones drop connections without a word, such as when the screen locks,
 * so it pings, and tries again as soon as the page is back or the network returns.
 */
export class Line {
	readonly #id: string;
	readonly #address: string;
	readonly #secret: string;
	readonly #on: Handlers;
	#socket: WebSocket | undefined;
	#fresh = true;
	#failures = 0;
	#retry: ReturnType<typeof setTimeout> | undefined;
	#doubt: ReturnType<typeof setTimeout> | undefined;
	readonly #pings: ReturnType<typeof setInterval>;
	readonly #stop = new AbortController();

	constructor(id: string, secret: string, on: Handlers) {
		this.#id = id;
		this.#address = `${__GAME_SERVER__.replace(/^http/, 'ws')}/games/${id}/play`;
		this.#secret = secret;
		this.#on = on;
		this.#pings = setInterval(() => this.#check(), pingEvery);
		const { signal } = this.#stop;
		document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && this.#check(), { signal });
		addEventListener('online', () => this.#connect(), { signal });
		addEventListener('offline', () => this.#lost(), { signal });
		this.#connect();
	}

	/** False if it could not be sent. */
	send(ask: Ask): boolean {
		if (this.#socket?.readyState !== WebSocket.OPEN) return false;
		this.#socket.send(JSON.stringify(ask));
		return true;
	}

	close(): void {
		this.#stop.abort();
		clearInterval(this.#pings);
		this.#drop();
	}

	#connect(): void {
		this.#drop();
		const socket = new WebSocket(this.#address, [protocolName, this.#secret]);
		this.#socket = socket;
		this.#fresh = true;
		const { signal } = this.#stop;
		// An old connection may still speak after a new one has replaced it.
		const now = () => this.#socket === socket;
		socket.addEventListener('message', ({ data }) => {
			if (!now()) return;
			clearTimeout(this.#doubt);
			this.#doubt = undefined;
			if (data === pong) return;
			this.#failures = 0;
			const fresh = this.#fresh;
			this.#fresh = false;
			if (fresh) this.#on.online(true);
			this.#on.answer(JSON.parse(String(data)) as Answer, fresh);
		}, { signal });
		socket.addEventListener('close', () => now() && this.#lost(), { signal });
		this.#expectReply();
	}

	#check(): void {
		if (this.#socket?.readyState === WebSocket.OPEN) {
			this.#socket.send(ping);
			this.#expectReply();
		} else if (this.#socket?.readyState !== WebSocket.CONNECTING) this.#connect();
	}

	#expectReply(): void {
		this.#doubt ??= setTimeout(() => this.#lost(), patience);
	}

	#lost(): void {
		if (this.#fresh) this.#checkGone();
		this.#drop();
		this.#on.online(false);
		// Half a second, then twice as long each time.
		this.#retry = setTimeout(() => this.#connect(), Math.min(500 * 2 ** this.#failures++, longestWait));
	}

	/** A browser doesn't say why it could not connect, so ask if the game has been deleted. */
	#checkGone(): void {
		lookAt(this.#id).then(
			({ state }) => state === 'gone' && !this.#stop.signal.aborted && this.#on.answer({ type: 'bye', why: 'gone' }, false),
			() => {} // no connection at all
		);
	}

	#drop(): void {
		clearTimeout(this.#retry);
		clearTimeout(this.#doubt);
		this.#doubt = undefined;
		const socket = this.#socket;
		this.#socket = undefined;
		socket?.close();
	}
}
