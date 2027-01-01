/** The real server, plus ways to move time and to count what Cloudflare charges for. Never deployed. */
import type { Table } from '../../src/lib/challenge/table.ts';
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
		const moved = { ...table, touched: table.touched - ms, clock: clock && { ...clock, since: clock.since && clock.since - ms } };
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

interface TestEnv extends Env {
	GAMES: DurableObjectNamespace<TestRoom>;
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const [, door, id, action, value] = new URL(request.url).pathname.split('/');
		if (door !== 'test') return server.fetch(request, env, ctx);
		const room = env.GAMES.get(env.GAMES.idFromName(id));
		if (action === 'pass') return Response.json(await room.pass(Number(value)));
		if (action === 'counts') return Response.json(await room.counts());
		if (action === 'kept') return Response.json(await room.kept());
		await Promise.resolve(room.restart()).catch(() => {});
		return Response.json(null);
	}
} satisfies ExportedHandler<TestEnv>;
