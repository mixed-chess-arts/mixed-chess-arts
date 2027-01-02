/** The real server, plus ways to move time and to count what Cloudflare charges for. Never deployed. */
import type { EventGame, GameReport } from '../../src/lib/challenge/event.ts';
import type { Table } from '../../src/lib/challenge/table.ts';
import type { Match } from '../../src/lib/match/match.ts';
import { EventKeeper } from '../src/event.ts';
import { MatchRoom } from '../src/match.ts';
import { GameRoom } from '../src/room.ts';
import server from '../src/worker.ts';


export class TestRoom extends GameRoom {
	#writes = 0;
	#alarms = 0;

	constructor(ctx: DurableObjectState, env: Env) {
		super(ctx, env);
		const { storage } = ctx;
		const put = storage.kv.put.bind(storage.kv);
		storage.kv.put = (...args: Parameters<typeof put>) => (this.#writes++, put(...args));
		const setAlarm = storage.setAlarm.bind(storage);
		storage.setAlarm = (...args) => (this.#writes++, setAlarm(...args));
	}

	override async alarm(): Promise<void> {
		this.#alarms++;
		await super.alarm();
	}

	counts() {
		return { writes: this.#writes, alarms: this.#alarms };
	}

	/** As if this much time had passed. Returns when the alarm was set for, compared with now. */
	async pass(ms: number): Promise<number | null> {
		const table = this.ctx.storage.kv.get<Table>('game')!;
		const { clock } = table;
		const moved = { ...table, touched: table.touched - ms, clock: clock && { ...clock, since: clock.since && clock.since - ms }, ...(table.unsent && { unsent: { ...table.unsent, due: table.unsent.due - ms } }) };
		this.ctx.storage.kv.put('game', moved);
		const alarm = await this.ctx.storage.getAlarm();
		if (alarm !== null) await this.ctx.storage.setAlarm(Math.max(Date.now(), alarm - ms));
		return alarm && alarm - ms - Date.now();
	}

	/** What is left in storage. */
	kept(): number {
		return [...this.ctx.storage.kv.list()].length;
	}

	/** Forgets everything in memory, as a restart does. Connections drop. */
	restart(): void {
		this.ctx.abort('restart');
	}
}

/** A night that keeps every result it hears, and can be told to fail or to lose its answer. */
export class TestNight extends EventKeeper {
	#calls = 0;

	start(details: EventGame): Promise<string> {
		return this.startGame(details);
	}

	/** The next calls fail before counting the result, or count it and then lose the answer. */
	trouble(how: 'fails' | 'silent', times: number): void {
		this.ctx.storage.kv.put(how, times);
	}

	override async gameEnded(report: GameReport): Promise<void> {
		this.#calls++;
		const fails = this.#take('fails');
		if (fails) throw new Error('The test says fail');
		await super.gameEnded(report);
		if (this.#take('silent')) throw new Error('The answer got lost');
	}

	protected override ended(report: GameReport): void {
		this.ctx.storage.kv.put(`heard:${report.game}`, report);
		const count = this.ctx.storage.kv.get<number>('count') ?? 0;
		this.ctx.storage.kv.put('count', count + 1);
	}

	heard() {
		const { kv } = this.ctx.storage;
		return { calls: this.#calls, count: kv.get<number>('count') ?? 0, reports: [...kv.list<GameReport>({ prefix: 'heard:' })].map(([, report]) => report) };
	}

	#take(how: string): boolean {
		const left = this.ctx.storage.kv.get<number>(how) ?? 0;
		if (left) this.ctx.storage.kv.put(how, left - 1);
		return left > 0;
	}
}

export class TestMatch extends MatchRoom {
	#calls = 0;

	/** As if this much time had passed. */
	async pass(ms: number): Promise<void> {
		const { kv } = this.ctx.storage;
		const match = kv.get<Match>('match')!;
		kv.put('match', { ...match, touched: match.touched - ms, corner: match.corner && { ...match.corner, until: match.corner.until - ms } });
		for (const key of ['left:host', 'left:guest']) {
			const left = kv.get<number>(key);
			if (left) kv.put(key, left - ms);
		}
		const alarm = await this.ctx.storage.getAlarm();
		if (alarm !== null) await this.ctx.storage.setAlarm(Math.max(Date.now(), alarm - ms));
	}

	trouble(times: number): void {
		this.ctx.storage.kv.put('silent', times);
	}

	/** Counts the result, and then loses the answer. */
	override async gameEnded(report: GameReport): Promise<void> {
		this.#calls++;
		await super.gameEnded(report);
		const left = this.ctx.storage.kv.get<number>('silent') ?? 0;
		if (left) this.ctx.storage.kv.put('silent', left - 1);
		if (left) throw new Error('The answer got lost');
	}

	calls(): number {
		return this.#calls;
	}

	kept(): number {
		return [...this.ctx.storage.kv.list()].length;
	}

	restart(): void {
		this.ctx.abort('restart');
	}
}

interface TestEnv extends Env {
	MATCHES: DurableObjectNamespace<TestMatch>;
	GAMES: DurableObjectNamespace<TestRoom>;
	NIGHTS: DurableObjectNamespace<TestNight>;
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const [, door, id, action, value] = new URL(request.url).pathname.split('/');
		if (door === 'night') {
			const night = env.NIGHTS.get(env.NIGHTS.idFromName(id));
			if (action === 'start') return night.start(await request.json()).then((game) => Response.json(game), () => Response.json(null));
			if (action === 'heard') return Response.json(await night.heard());
			return Response.json(await night.trouble(action as 'fails' | 'silent', Number(value)));
		}
		if (door === 'match') {
			const match = env.MATCHES.get(env.MATCHES.idFromName(id));
			if (action === 'pass') return Response.json((await match.pass(Number(value))) ?? null);
			if (action === 'silent') return Response.json((await match.trouble(Number(value))) ?? null);
			if (action === 'calls') return Response.json(await match.calls());
			if (action === 'kept') return Response.json(await match.kept());
			await Promise.resolve(match.restart()).catch(() => {});
			return Response.json(null);
		}
		if (door !== 'test') return server.fetch(request, env, ctx);
		const room = env.GAMES.get(env.GAMES.idFromName(id));
		if (action === 'pass') return Response.json(await room.pass(Number(value)));
		if (action === 'counts') return Response.json(await room.counts());
		if (action === 'kept') return Response.json(await room.kept());
		await Promise.resolve(room.restart()).catch(() => {});
		return Response.json(null);
	}
} satisfies ExportedHandler<TestEnv>;
