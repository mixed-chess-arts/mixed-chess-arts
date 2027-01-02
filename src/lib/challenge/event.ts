/**
 * Games that belong to a night or a match. The night or match makes them, and hears back once when each one
 * ends. Like table.ts, this is plain data: nothing here knows about Cloudflare or reads the time.
 */
import type { Clock } from '#lib/games/clock.ts';
import type { GameRecord } from '#lib/games/record.ts';
import type { Person } from '#lib/players/person.ts';
import type { Result, Side, VariantId } from '#lib/rules/types.ts';

export interface EventOf {
	readonly kind: 'night' | 'match';
	/** Which night or match. */
	readonly id: string;
}

/** What a night or match says to make a game. */
export interface EventGame {
	event: EventOf;
	variant: VariantId;
	/** The position it begins from, if not the usual one. Given one, janggi players don't choose a setup. */
	start?: string;
	/** Null for no clock. The last game of a match gives each side a different time. */
	clock: { minutes: number | Record<Side, number>; bonusSeconds: number } | null;
	/** Draw odds: a draw counts as a win for this side. The record still says it was a draw. */
	drawWins?: Side;
	/** `secret` is already scrambled, as the server stores it. */
	seats: Record<Side, { person: Person; secret: string }>;
}

/** What the night or match hears when a game ends. */
export interface GameReport {
	event: EventOf;
	game: string;
	/** What happened on the board. */
	result: Result;
	/** Who it counts as a win for, after draw odds. Null for a draw. */
	winner: Side | null;
	people: Record<Side, Person>;
	record: GameRecord;
}

/** A game as it stands, for a big screen. It has nothing secret in it. */
export interface GameNow {
	game: string;
	variant: VariantId;
	start?: string;
	moves: readonly string[];
	clock: Clock | null;
}

const second = 1000;
/** How long to wait before sending a report again. After the last one, it waits that long each time. */
const waits = [10 * second, 60 * second, 10 * 60 * second, 60 * 60 * second];
export const waitAfter = (tries: number): number => waits[Math.min(tries, waits.length - 1)];
