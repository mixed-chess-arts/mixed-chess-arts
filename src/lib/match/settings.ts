/** Every number in a match. Change them here, and nowhere else. */
import type { VariantId } from '#lib/rules/types.ts';

const minute = 60_000;

/** First to this many rounds. */
export const winsNeeded = 2;

/** It settles a match that is level, so nobody can pick it. If someone bans it, the server picks another variant at random. */
export const decider: VariantId = 'chaturanga';

/** A round is one full game. If that is drawn, a replay, and if that is drawn too, one last game. */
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
