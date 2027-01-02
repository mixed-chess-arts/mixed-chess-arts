/** The real server, plus ways to move time and to break the database. Never deployed. */
import tables from '../migrations/0101_nights.sql';
import { NightRoom } from '../src/night.ts';
import server from '../src/worker.ts';

export { MatchRoom } from '../src/match.ts';
export { GameRoom } from '../src/room.ts';

export class TestNightRoom extends NightRoom {
	/** As if this much time had passed. */
	async pass(ms: number): Promise<void> {
		const { storage } = this.ctx;
		const saved = storage.kv.get<{ touched: number; entries: { action: { details?: { when: number } } }[] }>('night');
		if (saved) {
			for (const { action } of saved.entries) if (action.details) action.details.when -= ms;
			storage.kv.put('night', { ...saved, touched: saved.touched - ms });
		}
		for (const [key, value] of storage.kv.list<number>({ prefix: 'left:' })) storage.kv.put(key, value - ms);
		await storage.setAlarm(Date.now());
	}

	kept(): number {
		return [...this.ctx.storage.kv.list()].length;
	}

	restart(): void {
		this.ctx.abort('restart');
	}
}

interface TestEnv extends Env {
	NIGHTS: DurableObjectNamespace<TestNightRoom>;
}

export default {
	async fetch(request, env, ctx): Promise<Response> {
		const [, door, id, action, value] = new URL(request.url).pathname.split('/');
		if (door !== 'test') return server.fetch(request, env, ctx);
		if (id === 'tables') {
			// Each statement on its own, without the notes.
			for (const statement of tables.replace(/--.*$/gm, '').split(';')) if (statement.trim()) await env.DB.prepare(statement).run();
			return Response.json(null);
		}
		if (id === 'break' || id === 'mend') {
			await env.DB.prepare(id === 'break' ? 'ALTER TABLE nights RENAME TO lost' : 'ALTER TABLE lost RENAME TO nights').run();
			return Response.json(null);
		}
		const night = env.NIGHTS.get(env.NIGHTS.idFromName(id));
		if (action === 'pass') return Response.json((await night.pass(Number(value))) ?? null);
		if (action === 'kept') return Response.json(await night.kept());
		await Promise.resolve(night.restart()).catch(() => {});
		return Response.json(null);
	}
} satisfies ExportedHandler<TestEnv>;
