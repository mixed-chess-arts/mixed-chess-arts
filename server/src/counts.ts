/** The anonymous counts. `src/lib/seven/counts.ts` says what they are, and who may see them is decided here. */
import { isCountName, longestCount, reportDays, type Report } from '../../src/lib/seven/counts.ts';

const dayOf = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Adds one to today's total for a name. Returns the status to answer with. */
export async function count(request: Request, env: Env): Promise<number> {
	// The page already sends nothing for these people. This is in case an old page does.
	if (request.headers.get('DNT') === '1' || request.headers.get('Sec-GPC') === '1') return 204;
	const length = Number(request.headers.get('Content-Length') ?? Infinity);
	const name = length <= longestCount ? await request.text() : '';
	if (!isCountName(name)) return 400;
	// Cloudflare counts by address for a minute, to slow down anyone sending fakes. We never store the address.
	const { success } = await env.COUNTS.limit({ key: addressOf(request) });
	if (!success) return 429;
	await env.DB.prepare('INSERT INTO counts (day, name, total) VALUES (?, ?, 1) ON CONFLICT (day, name) DO UPDATE SET total = total + 1').bind(dayOf(Date.now()), name).run();
	return 204;
}

/** The totals, for whoever has the key. Otherwise the status to answer with. */
export async function report(request: Request, env: Env): Promise<Report | number> {
	const { success } = await env.KEY_TRIES.limit({ key: addressOf(request) });
	if (!success) return 429;
	const given = request.headers.get('Authorization')?.replace(/^Bearer /, '') ?? '';
	// Without a key of its own, the server lets nobody in.
	if (!env.COUNTS_KEY || !(await same(given, env.COUNTS_KEY))) return 401;
	const now = Date.now();
	const [all, recent] = await env.DB.batch<{ day: string; name: string; total: number }>([
		env.DB.prepare('SELECT name, SUM(total) AS total FROM counts GROUP BY name'),
		env.DB.prepare('SELECT day, name, total FROM counts WHERE day > ? ORDER BY day, name').bind(dayOf(now - reportDays * 86_400_000))
	]);
	return { totals: Object.fromEntries(all.results.map(({ name, total }) => [name, total])), days: recent.results as Report['days'], today: dayOf(now) };
}

const addressOf = (request: Request) => request.headers.get('CF-Connecting-IP') ?? 'unknown';

/** Takes as long whether the first letter is wrong or the last, so the time says nothing about the key. */
async function same(a: string, b: string): Promise<boolean> {
	const [x, y] = await Promise.all([a, b].map((text) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text))));
	return crypto.subtle.timingSafeEqual(x, y);
}
