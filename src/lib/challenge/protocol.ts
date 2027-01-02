/** What the page and the game server say to each other. Both use this file, so they can't disagree. */
import type { Clock } from '#lib/games/clock.ts';
import type { Swaps } from '#lib/rules/janggi.ts';
import { variantIds, type Result, type Side, type VariantId } from '#lib/rules/types.ts';

/** How long each side has: minutes, then seconds added after each move. `none` has no clock. */
export const times = { '5+3': [5, 3], '10+5': [10, 5], none: null } as const;
export type Time = keyof typeof times;
export const timeIds = Object.keys(times) as Time[];

/** The person who made the link, and the one who opened it. */
export type Seat = 'host' | 'guest';

/** What someone without a seat may know. It never has the position in it. */
export type Look =
	| { state: 'open'; variant: VariantId; time: Time; /** The side they would play. */ side: Side }
	| { state: 'full' }
	/** Deleted, or there never was one. */
	| { state: 'gone' };

/** The game as one player sees it. The server sends all of it after every change. */
export interface View {
	variant: VariantId;
	/** Null in a night or a match, which choose a clock of their own. */
	time: Time | null;
	you: Side;
	/** Nobody has taken the other seat yet. */
	waiting: boolean;
	/** Goes up by one with each rematch, so a late message can't land in the wrong game. */
	round: number;
	/** Janggi: who chooses where their horses and elephants go now. Null once both have, and in other variants. */
	choosing: Side | null;
	/** The position it began from, if not the usual one. While Black's choice is known but not White's, it shows that. */
	start?: string;
	moves: string[];
	clock: Clock | null;
	result: Result | null;
	/** What the game belongs to. Left out in a challenge game. */
	event?: 'night' | 'match';
	/** Only in a night or a match. */
	names?: Record<Side, string>;
	/** Draw odds: a draw counts as a win for this side. */
	drawWins?: Side;
	/** Someone wants to play again. */
	offer: { by: 'you' | 'them'; variant: VariantId } | null;
	/** Whether the other player's page is connected. */
	connected: boolean;
	/** The server's time, because the clock on this device may be wrong. */
	now: number;
}

/** `n` is how many moves came before this one, so a move sent twice counts once. */
export type Ask =
	| { type: 'move'; round: number; n: number; uci: string }
	| { type: 'setup'; round: number; swaps: Swaps }
	| { type: 'resign'; round: number }
	/** Play again. If the other player has already offered the same variant, it starts. */
	| { type: 'again'; round: number; variant: VariantId }
	/** Asks whether the other player is still connected. */
	| { type: 'there' };

export type Refusal = 'not-your-turn' | 'illegal' | 'not-now' | 'old';
export type Answer =
	| { type: 'view'; view: View; refused?: Refusal }
	/** The last message. The game was deleted, or this player has it open in too many places. Don't connect again. */
	| { type: 'bye'; why: 'gone' | 'elsewhere' };

/** Longer messages are never read. The longest real one is about 100 characters. */
export const longestMessage = 512;
/** The page sends this often. The server replies without waking up, and knows the page is still there. */
export const ping = 'ping';
export const pong = 'pong';
export const pingEvery = 25_000;
/** With no ping for this long, someone has lost connection. Browsers slow hidden pages to one a minute. */
export const silentAfter = 90_000;

/** The socket's protocol name. The secret is sent beside it, and not in the address, because addresses end up in logs. */
export const protocolName = 'mca-game';

// 128 random bits for a game and 256 for a secret, as letters, digits, - and _.
export const isGameId = (text: string): boolean => /^[\w-]{22}$/.test(text);
export const isSecret = (text: unknown): text is string => typeof text === 'string' && /^[\w-]{43}$/.test(text);

/** Random text that can't be guessed: 16 bytes for a game's id, 32 for a secret. */
export function randomText(bytes: 16 | 32): string {
	const text = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(bytes))));
	return text.replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

export interface NewGame {
	variant: VariantId;
	time: Time;
	side: Side;
	secret: string;
}

/** Reads what someone sent to make a game. Null if anything is wrong with it. */
export function readNewGame(text: string): NewGame | null {
	const { variant, time, side, secret } = parse(text);
	return isVariant(variant) && isTime(time) && (side === 'white' || side === 'black') && isSecret(secret)
		? { variant, time, side, secret }
		: null;
}

/** Reads what someone sent to take the other seat. */
export function readSecret(text: string): string | null {
	const { secret } = parse(text);
	return isSecret(secret) ? secret : null;
}

/** Reads a message from a page. Anyone can send anything, so nothing in it is trusted. */
export function readAsk(text: string): Ask | null {
	const { type, round, n, uci, swaps, variant } = parse(text);
	if (type === 'there') return { type };
	if (!isCount(round)) return null;
	if (type === 'resign') return { type, round };
	if (type === 'again' && isVariant(variant)) return { type, round, variant };
	if (type === 'move' && isCount(n) && typeof uci === 'string' && uci.length <= 8) return { type, round, n, uci };
	if (type === 'setup' && typeof swaps === 'object' && swaps !== null) {
		const { a, i } = swaps as Record<string, unknown>;
		if (typeof a === 'boolean' && typeof i === 'boolean') return { type, round, swaps: { a, i } };
	}
	return null;
}

/** An object someone sent, or an empty one if it is anything else. */
export function parse(text: string): Record<string, unknown> {
	if (text.length > longestMessage) return {};
	try {
		const data: unknown = JSON.parse(text);
		return typeof data === 'object' && data !== null ? (data as Record<string, unknown>) : {};
	} catch {
		return {};
	}
}

export const isVariant = (value: unknown): value is VariantId => variantIds.includes(value as VariantId);
const isTime = (value: unknown): value is Time => timeIds.includes(value as Time);
export const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
