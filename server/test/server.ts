/** Starts the server on this computer, and plays on it as two browsers would. */
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { protocolName, randomText, type Answer, type Ask, type NewGame, type Refusal, type View } from '../../src/lib/challenge/protocol.ts';

export const site = 'http://site.test';
const here = import.meta.dirname;

/** `keep` is a folder with a database in it already. Otherwise it starts with nothing, and leaves nothing behind. */
export async function startServer(port: number, config = join(here, 'wrangler.jsonc'), extra: string[] = [], keep?: string) {
	const state = keep ?? mkdtempSync(join(tmpdir(), 'mca-games-'));
	const wrangler = join(here, '../node_modules/wrangler/bin/wrangler.js');
	const args = [wrangler, 'dev', '--config', config, '--port', String(port), '--inspector-port', '0', '--persist-to', state, ...extra];
	const child = spawn(process.execPath, args, { env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: '1' } });
	let log = '';
	for (const stream of [child.stdout, child.stderr]) stream.on('data', (data) => (log += data));
	const address = `http://localhost:${port}`;
	for (let tries = 0; ; tries++) {
		if (await fetch(address).then(() => true, () => false)) break;
		if (tries > 150 || child.exitCode !== null) throw new Error(`The server did not start:\n${log}`);
		await new Promise((resolve) => setTimeout(resolve, 200));
	}
	return {
		address,
		log: () => log,
		async stop() {
			const closed = new Promise((resolve) => child.once('exit', resolve));
			child.kill('SIGINT');
			await closed;
			if (!keep) rmSync(state, { recursive: true, force: true });
		}
	};
}

export type Server = Awaited<ReturnType<typeof startServer>>;

export const send = (server: Server, path: string, body?: object | string, headers: Record<string, string> = { Origin: site }) =>
	fetch(server.address + path, {
		method: body === undefined ? 'GET' : 'POST',
		headers,
		...(body !== undefined && { body: typeof body === 'string' ? body : JSON.stringify(body) })
	});

export const test = async <T>(server: Server, id: string, action: string): Promise<T> => (await fetch(`${server.address}/test/${id}/${action}`)).json() as T;

/** One browser tab with a seat in a game. */
export class Player {
	readonly #socket: WebSocket;
	readonly #answers: Extract<Answer, { type: 'view' }>[] = [];
	#wake = () => {};
	view!: View;
	closed: number | 'gone' | 'elsewhere' | undefined;

	private constructor(socket: WebSocket) {
		this.#socket = socket;
		socket.addEventListener('message', ({ data }) => {
			if (data === 'pong') return;
			const answer = JSON.parse(String(data)) as Answer;
			if (answer.type === 'bye') this.closed = answer.why;
			else {
				this.view = answer.view;
				this.#answers.push(answer);
			}
			this.#wake();
		});
		socket.addEventListener('close', ({ code }) => {
			this.closed ??= code;
			this.#wake();
		});
	}

	/** Fails if the server refuses the connection. */
	static async open(server: Server, id: string, secret: string, origin = site): Promise<Player> {
		const address = `${server.address.replace('http', 'ws')}/games/${id}/play`;
		// Node lets a test say where it comes from. In a browser, no page can.
		const options = { protocols: [protocolName, secret], headers: { Origin: origin } } as unknown as string[];
		const socket = new WebSocket(address, options);
		const player = new Player(socket);
		await new Promise<void>((resolve, reject) => {
			socket.addEventListener('open', () => resolve());
			socket.addEventListener('error', () => reject(new Error('refused')));
		});
		await player.until(() => true);
		return player;
	}

	/** Waits until what the server sent fits. */
	async until(fits: (view: View) => boolean): Promise<View> {
		const end = Date.now() + 10_000;
		while (!this.view || !fits(this.view)) await this.#change(end);
		return this.view;
	}

	async untilClosed() {
		const end = Date.now() + 10_000;
		while (!this.closed) await this.#change(end);
		return this.closed;
	}

	#change(end: number): Promise<void> {
		return new Promise((resolve, reject) => {
			const timer = setTimeout(() => reject(new Error(`Nothing came. Last: ${JSON.stringify(this.view)}`)), end - Date.now());
			this.#wake = () => {
				clearTimeout(timer);
				resolve();
			};
		});
	}

	say(wish: Ask | string): void {
		this.#socket.send(typeof wish === 'string' ? wish : JSON.stringify(wish));
	}

	/** Asks for something, and waits for the answer. Returns the refusal, if there was one. */
	async ask(wish: Ask): Promise<Refusal | undefined> {
		const before = this.#answers.length;
		const end = Date.now() + 10_000;
		this.say(wish);
		while (this.#answers.length === before) await this.#change(end);
		return this.#answers[before].refused;
	}

	move = (uci: string, n = this.view.moves.length) => this.ask({ type: 'move', round: this.view.round, n, uci });

	leave(): void {
		this.#socket.close();
	}
}

export async function newGame(server: Server, details: Partial<NewGame> = {}) {
	const host = randomText(32);
	const guest = randomText(32);
	const body = { variant: 'chess', time: 'none', side: 'white', secret: host, ...details };
	const response = await send(server, '/games', body);
	if (response.status !== 201) throw new Error(`Could not make a game: ${response.status} ${server.log()}`);
	const { id } = (await response.json()) as { id: string };
	return { id, host, guest };
}

/** A new game with both people in it. */
export async function begin(server: Server, details: Partial<NewGame> = {}) {
	const game = await newGame(server, details);
	await send(server, `/games/${game.id}/join`, { secret: game.guest });
	const [host, guest] = await Promise.all([Player.open(server, game.id, game.host), Player.open(server, game.id, game.guest)]);
	// So that no news is still on its way when the test asks for something.
	await Promise.all([host, guest].map((player) => player.until((view) => view.connected)));
	return { ...game, players: { host, guest } };
}
