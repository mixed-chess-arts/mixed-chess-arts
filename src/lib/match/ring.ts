/** What the match screens need. A match by link and practice against the computer both give them this. */
import type { Swaps } from '#lib/rules/janggi.ts';
import type { Clock } from '#lib/games/clock.ts';
import type { Snapshot } from '#lib/play/snapshot.ts';
import type { Result, Side, VariantId } from '#lib/rules/types.ts';
import type { BoutView, MatchView, RoundView } from './protocol.ts';

/** Your side of one game. challenge/seat.svelte.ts already fits this. */
export interface Sitting {
	/** Undefined until the game has loaded. */
	readonly view: { you: Side; choosing: Side | null; result: Result | null; clock: Clock | null } | undefined;
	readonly now: Snapshot | undefined;
	readonly left: Record<Side, number> | null;
	readonly swaps: Swaps;
	readonly online: boolean;
	play(uci: string): void;
	swap(end: keyof Swaps): void;
	ready(): void;
	resign(): void;
}

/** What you may ask for. The match fills in which match and game it is about. */
export type Act =
	| { type: 'ban'; variant: VariantId }
	| { type: 'pick'; pick: VariantId; reserve: VariantId }
	| { type: 'side'; side: Side }
	| { type: 'ready' | 'claim' | 'again' };

export interface Ring {
	readonly view: MatchView | undefined;
	/** The game on screen. It stays there after it ends, until you tap to go on. */
	readonly sitting: Sitting | undefined;
	readonly game: string | undefined;
	/** The server's time now, for counting down. */
	readonly time: number;
	act(wish: Act): void;
	/** Leaves a finished game. */
	onward(): void;
}

export function findGame({ rounds }: MatchView, game: string): { round: RoundView; number: number; bout: BoutView } | undefined {
	for (const [index, round] of rounds.entries()) {
		const bout = round.bouts.find((each) => each.game === game);
		if (bout) return { round, number: index + 1, bout };
	}
	return undefined;
}
