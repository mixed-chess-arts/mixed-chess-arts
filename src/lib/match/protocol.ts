/** What the page and the game server say to each other about a match. Both use this file, so they can't disagree. */
import { isCount, isSecret, isVariant, parse, type Refusal, type Seat } from '#lib/challenge/protocol.ts';
import type { GameRecord } from '#lib/games/record.ts';
import { cleanName } from '#lib/players/person.ts';
import type { Result, VariantId } from '#lib/rules/types.ts';
import { formats, type Format, type GameKind } from './settings.ts';

export type Stage = 'waiting' | 'ban' | 'pick' | 'corner' | 'playing' | 'over';
/** `claimed`: the other player left. `abandoned`: both did. */
export type Ending = 'won' | 'claimed' | 'abandoned';

/** What someone without a seat may know. */
export type MatchLook = { state: 'open'; /** Their name. */ host: string; format: Format } | { state: 'full' } | { state: 'gone' };

export interface BoutView {
	kind: GameKind;
	white: Seat;
	tossed: boolean;
	game: string | null;
	result: Result | null;
	winner: Seat | null;
	record: GameRecord | null;
}

export interface RoundView {
	variant: VariantId;
	pickedBy: Seat | null;
	bouts: BoutView[];
	winner: Seat | null;
}

/** The match as one player sees it. The server sends all of it after every change. match.ts explains each part. */
export interface MatchView {
	match: number;
	format: Format;
	you: Seat;
	names: { host: string; guest: string | null };
	stage: Stage;
	toss: Seat | null;
	banning: Seat | null;
	picking: Seat | null;
	bans: Record<Seat, VariantId[]>;
	rounds: RoundView[];
	score: Record<Seat, number>;
	/** The number of the game being played or about to begin. Send it with `pick` and `ready`. */
	bout: number;
	corner: { until: number; ready: Record<Seat, boolean> } | null;
	ended: { winner: Seat | null; how: Ending } | null;
	offer: 'you' | 'them' | null;
	/** Whether the other player's page is connected. If not, since when. */
	connected: boolean;
	awaySince: number | null;
	/** The server's time, because the clock on this device may be wrong. */
	now: number;
}

export type MatchAsk =
	| { type: 'ban'; match: number; variant: VariantId }
	| { type: 'pick'; match: number; bout: number; variant: VariantId }
	| { type: 'ready'; match: number; bout: number }
	/** The other player has left. */
	| { type: 'claim'; match: number }
	| { type: 'again'; match: number }
	/** Asks whether the other player is still connected. */
	| { type: 'there' };

export type MatchAnswer = { type: 'view'; view: MatchView; refused?: Refusal } | { type: 'bye'; why: 'gone' | 'elsewhere' };

/** Reads what someone sent to make a match. Null if anything is wrong with it. */
export function readNewMatch(text: string): { name: string; secret: string; format: Format } | null {
	const entry = readEntry(text);
	const { format } = parse(text);
	return entry && typeof format === 'string' && Object.hasOwn(formats, format) ? { ...entry, format: format as Format } : null;
}

/** Reads what someone sent to join a match. The name comes back clean. Null if anything is wrong with it. */
export function readEntry(text: string): { name: string; secret: string } | null {
	const { name, secret } = parse(text);
	const clean = typeof name === 'string' ? cleanName(name) : null;
	return clean !== null && isSecret(secret) ? { name: clean, secret } : null;
}

/** Reads a message from a page. Anyone can send anything, so nothing in it is trusted. */
export function readMatchAsk(text: string): MatchAsk | null {
	const { type, match, bout, variant } = parse(text);
	if (type === 'there') return { type };
	if (!isCount(match)) return null;
	if (type === 'claim' || type === 'again') return { type, match };
	if (type === 'ban' && isVariant(variant)) return { type, match, variant };
	if (!isCount(bout)) return null;
	if (type === 'ready') return { type, match, bout };
	if (type === 'pick' && isVariant(variant)) return { type, match, bout, variant };
	return null;
}
