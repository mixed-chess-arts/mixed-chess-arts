/** What the page and the game server say to each other about a match. Both use this file, so they can't disagree. */
import { isCount, isSecret, isVariant, parse, type Refusal, type Seat } from '#lib/challenge/protocol.ts';
import type { GameRecord } from '#lib/games/record.ts';
import { cleanName } from '#lib/players/person.ts';
import type { Result, Side, VariantId } from '#lib/rules/types.ts';
import type { GameKind } from './settings.ts';

export type Stage = 'waiting' | 'ban' | 'pick' | 'corner' | 'playing' | 'over';
/** `claimed`: the other player left. `abandoned`: both did. */
export type Ending = 'won' | 'claimed' | 'abandoned';

export interface Picks {
	pick: VariantId;
	reserve: VariantId;
}

/** What someone without a seat may know. */
export type MatchLook = { state: 'open'; /** Their name. */ host: string } | { state: 'full' } | { state: 'gone' };

export interface BoutView {
	kind: GameKind;
	white: Seat | null;
	tossed: boolean;
	game: string | null;
	result: Result | null;
	winner: Seat | null;
	record: GameRecord | null;
}

export interface RoundView {
	variant: VariantId;
	pickedBy: Seat | 'both' | null;
	reserve: boolean;
	chooser: Seat | null;
	bouts: BoutView[];
	winner: Seat | null;
}

/** The match as one player sees it. The server sends all of it after every change. match.ts explains each part. */
export interface MatchView {
	match: number;
	you: Seat;
	names: { host: string; guest: string | null };
	needed: number;
	stage: Stage;
	toss: Seat | null;
	banning: Seat | null;
	bans: Record<Seat, VariantId | null>;
	/** Only whether each has picked. */
	picked: Record<Seat, boolean>;
	/** Null until both have picked. */
	picks: Record<Seat, Picks> | null;
	rounds: RoundView[];
	score: Record<Seat, number>;
	/** The number of the game being played or about to begin. Send it with `side` and `ready`. */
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
	| { type: 'pick'; match: number; pick: VariantId; reserve: VariantId }
	| { type: 'side'; match: number; bout: number; side: Side }
	| { type: 'ready'; match: number; bout: number }
	/** The other player has left. */
	| { type: 'claim'; match: number }
	| { type: 'again'; match: number }
	/** Asks whether the other player is still connected. */
	| { type: 'there' };

export type MatchAnswer = { type: 'view'; view: MatchView; refused?: Refusal } | { type: 'bye'; why: 'gone' | 'elsewhere' };

/** Reads what someone sent to make or join a match. The name comes back clean. Null if anything is wrong with it. */
export function readEntry(text: string): { name: string; secret: string } | null {
	const { name, secret } = parse(text);
	const clean = typeof name === 'string' ? cleanName(name) : null;
	return clean !== null && isSecret(secret) ? { name: clean, secret } : null;
}

/** Reads a message from a page. Anyone can send anything, so nothing in it is trusted. */
export function readMatchAsk(text: string): MatchAsk | null {
	const { type, match, bout, variant, pick, reserve, side } = parse(text);
	if (type === 'there') return { type };
	if (!isCount(match)) return null;
	if (type === 'claim' || type === 'again') return { type, match };
	if (type === 'ban' && isVariant(variant)) return { type, match, variant };
	if (type === 'pick' && isVariant(pick) && isVariant(reserve)) return { type, match, pick, reserve };
	if (!isCount(bout)) return null;
	if (type === 'ready') return { type, match, bout };
	if (type === 'side' && (side === 'white' || side === 'black')) return { type, match, bout, side };
	return null;
}
