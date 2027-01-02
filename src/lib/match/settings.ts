/** Every number in a match. Change them here, and nowhere else. */
import type { VariantId } from '#lib/rules/types.ts';

const minute = 60_000;

/**
 * Each player bans this many variants, and every variant left is one round. The first to win `wins` rounds has
 * won more than half of them, so the two numbers go together: 7 - 2 * bans = 2 * wins - 1.
 */
export const formats = { normal: { bans: 2, wins: 2 }, championship: { bans: 1, wins: 3 } } as const;
export type Format = keyof typeof formats;
export const formatIds = Object.keys(formats) as Format[];

/** A round is one full game, and a draw stands. A match that is level after every variant has a replay, and if that is drawn, one last game. */
export const gameKinds = ['full', 'replay', 'last'] as const;
export type GameKind = (typeof gameKinds)[number];

/** In the last game White has more time but must win, because a draw counts as a win for Black. */
export const clocks = {
	full: { minutes: 10, bonusSeconds: 5 },
	replay: { minutes: 3, bonusSeconds: 2 },
	last: { minutes: { white: 5, black: 4 }, bonusSeconds: 2 }
} as const;

/** A game this long is a draw, counting both sides' moves. See games/limit.ts. Only shogi needs it, because ffish ends the others. */
export const moveLimits: Partial<Record<VariantId, number>> = { shogi: 500 };

/** How long before each kind of game, unless both players are ready sooner. */
export const breaks: Record<GameKind, number> = { full: 5 * minute, replay: minute, last: minute };

/** If it is your turn to do something and you have been gone this long, the other player may claim the match. */
export const claimAfter = 5 * minute;

/** If nothing has happened for this long, the match ends with no result. */
export const abandonedAfter = 24 * 60 * minute;
