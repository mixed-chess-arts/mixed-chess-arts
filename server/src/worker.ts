/**
 * The game server. It gives each game its own Durable Object, which is a tiny server with its own storage.
 *
 *     POST /games             makes a game                 { variant, time, side, secret } -> { id }
 *     GET  /games/:id         looks, and takes no seat     -> Look
 *     POST /games/:id/join    takes the other seat         { secret } -> { joined }
 *     GET  /games/:id/play    opens the WebSocket, with the secret as its second protocol
 *     POST /counts            adds one to a daily total    (a name from src/lib/seven/counts.ts)
 *     GET  /counts            the totals, with Edward's key as `Authorization: Bearer ...`
 */
import { count, report } from './counts.ts';
import { isGameId, longestMessage, randomText, readNewGame, readSecret } from '../../src/lib/challenge/protocol.ts';

export { MatchRoom } from './match.ts';
export { NightRoom } from './night.ts';
export { GameRoom } from './room.ts';

/** Nothing here is a page, so a browser should never show it as one. */
const safe = {
	'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'",
	'X-Content-Type-Options': 'nosniff',
	'Referrer-Policy': 'no-referrer',
	'Strict-Transport-Security': 'max-age=31536000',
	'Cache-Control': 'no-store',
	Vary: 'Origin'
};

export default {
	async fetch(request, env): Promise<Response> {
		// Browsers always say which site is asking, and a page can't change it.
		const site = request.headers.get('Origin');
		if (!site || !env.SITES.split(' ').some((ours) => isSite(ours, site))) return new Response('This is only for the Mixed Chess Arts site.', { status: 403, headers: safe });
		const headers = { ...safe, 'Access-Control-Allow-Origin': site };
		const reply = (status: number, body: object) => Response.json(body, { status, headers });

		if (request.method === 'OPTIONS') {
			return new Response(null, { status: 204, headers: { ...headers, 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Authorization, Content-Type', 'Access-Control-Max-Age': '86400' } });
		}

		const [, games, id, action, ...rest] = new URL(request.url).pathname.split('/');
		if (games === 'counts' && id === undefined) {
			if (request.method === 'POST') return new Response(null, { status: await count(request, env), headers });
			const answer = await report(request, env);
			return typeof answer === 'number' ? reply(answer, {}) : reply(200, answer);
		}
		if (games !== 'games' || rest.length) return reply(404, {});
		const route = `${request.method} ${action ?? (id === undefined ? 'new' : 'look')}`;

		if (route === 'POST new') {
			const details = readNewGame(await bodyOf(request));
			if (!details) return reply(400, {});
			const { success } = await env.NEW_GAMES.limit({ key: request.headers.get('CF-Connecting-IP') ?? 'unknown' });
			if (!success) return reply(429, {});
			const id = randomText(16);
			await room(env, id).create(details);
			return reply(201, { id });
		}

		if (id === undefined || !isGameId(id)) return reply(404, {});
		if (route === 'GET look') return reply(200, await room(env, id).look());
		if (route === 'POST join') {
			const secret = readSecret(await bodyOf(request));
			return secret ? reply(200, await room(env, id).join(secret)) : reply(400, {});
		}
		if (route === 'GET play') {
			if (request.headers.get('Upgrade') !== 'websocket') return reply(426, {});
			return room(env, id).fetch(request);
		}
		return reply(404, {});
	}
} satisfies ExportedHandler<Env>;

/** Each preview has its own address, so the preview server's list has a `*`, which stands for one part of a name. */
function isSite(ours: string, site: string): boolean {
	const [start, end] = ours.split('*');
	if (end === undefined) return site === ours;
	return site.startsWith(start) && site.endsWith(end) && /^[a-z0-9-]+$/.test(site.slice(start.length, -end.length));
}

const room = (env: Env, id: string) => env.GAMES.get(env.GAMES.idFromName(id));

/** The body, or nothing if it is too long to be real. */
async function bodyOf(request: Request): Promise<string> {
	const length = Number(request.headers.get('Content-Length') ?? Infinity);
	return length <= longestMessage ? request.text() : '';
}
