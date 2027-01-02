/**
 * The addresses of fight nights. Each night is a Durable Object: see night.ts.
 *
 *     GET  /nights                 nights that are over      -> NightSummary[]
 *     POST /nights                 makes a night, host only  { key, details } -> { id }
 *     POST /nights/open            nights not ended yet, host only   { key } -> NightSummary[]
 *     GET  /nights/:id             looks, without joining    -> NightLook
 *     POST /nights/:id/join        { name, secret } -> Joined
 *     POST /nights/:id/guest       takes a name out of the results, host only   { key, person } -> {}
 *     GET  /nights/:id/host        opens the WebSocket, with the host's key as its second protocol
 *     GET  /nights/:id/play        the same, with a player's secret
 *     GET  /nights/:id/screen      the same, with no secret. It can only watch
 */
import { isGameId, isSecret, randomText } from '../../src/lib/challenge/protocol.ts';
import { longestNightMessage, readHost, readJoin, roles, type NightLook, type Role } from '../../src/lib/night/protocol.ts';
import { findNight, forgetName, openNights, pastNights } from './night-store.ts';

type Reply = (status: number, body: object) => Response;

export async function answerNights(request: Request, env: Env, id: string | undefined, action: string | undefined, reply: Reply): Promise<Response> {
	const { method } = request;
	const caller = { key: request.headers.get('CF-Connecting-IP') ?? 'unknown' };

	/** What the host sent, or the answer for someone who is not the host. */
	async function fromHost(): Promise<NonNullable<ReturnType<typeof readHost>> | Response> {
		if (!(await env.HOST_TRIES.limit(caller)).success) return reply(429, {});
		const sent = readHost(await bodyOf(request));
		return sent && (await isHost(env, sent.key)) ? sent : reply(403, {});
	}

	if (id === undefined) {
		if (method === 'GET') return reply(200, await pastNights(env.DB));
		if (method !== 'POST') return reply(404, {});
		const sent = await fromHost();
		if (sent instanceof Response) return sent;
		if (!sent.details) return reply(400, {});
		const made = randomText(16);
		await night(env, made).create(sent.details, made);
		return reply(201, { id: made });
	}

	if (id === 'open' && action === undefined && method === 'POST') {
		const sent = await fromHost();
		return sent instanceof Response ? sent : reply(200, await openNights(env.DB));
	}

	if (!isGameId(id)) return reply(404, {});
	if (method === 'GET' && action === undefined) return reply(200, await look(env, id));

	if (method === 'POST' && action === 'join') {
		if (!(await env.JOINS.limit(caller)).success) return reply(429, {});
		const sent = readJoin(await bodyOf(request));
		return sent ? reply(200, await night(env, id).join(sent.name, sent.secret)) : reply(400, {});
	}

	if (method === 'POST' && action === 'guest') {
		const sent = await fromHost();
		if (sent instanceof Response) return sent;
		if (!sent.person) return reply(400, {});
		// Later the night itself is deleted, and only the database has it.
		const done = (await night(env, id).forgetName(sent.person)) || (await forgetName(env.DB, id, sent.person));
		return reply(done ? 200 : 404, {});
	}

	if (method === 'GET' && roles.includes(action as Role)) {
		if (request.headers.get('Upgrade') !== 'websocket') return reply(426, {});
		if (action === 'host') {
			if (!(await env.HOST_TRIES.limit(caller)).success) return reply(429, {});
			const key = request.headers.get('Sec-WebSocket-Protocol')?.split(',')[1]?.trim();
			if (!isSecret(key) || !(await isHost(env, key))) return reply(403, {});
		}
		return night(env, id).fetch(request);
	}
	return reply(404, {});
}

async function look(env: Env, id: string): Promise<NightLook> {
	const now = await night(env, id).look();
	if (now.state !== 'gone') return now as NightLook;
	const results = await findNight(env.DB, id);
	return results ? { state: 'ended', results } : { state: 'gone' };
}

const night = (env: Env, id: string) => env.NIGHTS.get(env.NIGHTS.idFromName(id));

/** Compares scrambled keys in a time that says nothing about how close the guess was. */
async function isHost(env: Env, key: string): Promise<boolean> {
	// Edward sets it as a secret: see README.md. Without a proper one nobody can host, rather than anybody.
	if (!isSecret(env.HOST_KEY)) return false;
	const scramble = (text: string) => crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
	const [theirs, ours] = await Promise.all([scramble(key), scramble(env.HOST_KEY)]);
	return crypto.subtle.timingSafeEqual(theirs, ours);
}

/** The body, or nothing if it is too long to be real. Its length is counted in bytes, and a name may use four for each letter. */
async function bodyOf(request: Request): Promise<string> {
	const length = Number(request.headers.get('Content-Length') ?? Infinity);
	return length <= 4 * longestNightMessage ? request.text() : '';
}
