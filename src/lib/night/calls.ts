/** How the pages of a night reach the game server. Call these in the browser only. */
import { TooMany } from '#lib/challenge/line.ts';
import { forget, keep, recall } from '#lib/saving/index.ts';
import type { Details } from './night.ts';
import type { Joined, NightLook } from './protocol.ts';
import type { NightSummary } from './results.ts';

/** The host's key is not right. */
export class WrongKey extends Error {}

async function call<T>(path: string, body?: object): Promise<T> {
	const response = await fetch(`${__GAME_SERVER__}/nights${path}`, {
		...(body && { method: 'POST', body: JSON.stringify(body) }),
		signal: AbortSignal.timeout(10_000)
	});
	if (response.status === 429) throw new TooMany();
	if (response.status === 403) throw new WrongKey();
	if (!response.ok) throw new Error(`The game server said ${response.status}`);
	return response.json() as Promise<T>;
}

export const pastNights = (): Promise<NightSummary[]> => call('');
export const lookAtNight = (id: string): Promise<NightLook> => call(`/${id}`);
/** With a secret that is already in the night, the name is not used. */
export const joinNight = (id: string, name: string, secret: string): Promise<Joined> => call(`/${id}/join`, { name, secret });

/** Fails with `WrongKey` if the key is not right, so it is also how to check one. */
export const openNights = (key: string): Promise<NightSummary[]> => call('/open', { key });
export const makeNight = async (key: string, details: Details): Promise<string> => (await call<{ id: string }>('', { key, details })).id;
export const makeGuest = (key: string, id: string, person: string): Promise<object> => call(`/${id}/guest`, { key, person });

/** The secret that says who you are in a night. Every game of that night uses it too. */
const nightKey = (id: string) => `night-${id}`;
export const recallSeat = (id: string): string | null => recall(nightKey(id));
export const keepSeat = (id: string, secret: string): boolean => keep(nightKey(id), secret);
export const forgetSeat = (id: string): boolean => forget(nightKey(id));

const hostKey = 'night-host-key';
export const recallHostKey = (): string | null => recall(hostKey);
export const keepHostKey = (key: string): boolean => keep(hostKey, key);
export const forgetHostKey = (): boolean => forget(hostKey);
