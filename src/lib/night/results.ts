/** What is kept of a night for good: who played, every game, and who held the throne longest. */
import type { GameRecord } from '#lib/games/record.ts';
import type { VariantId } from '#lib/rules/types.ts';
import type { Night } from './night.ts';

export interface PersonResult {
	id: string;
	/** Null for someone who asked to be "Guest", or whose name the host hid. */
	name: string | null;
	games: number;
	wins: number;
	draws: number;
	/** How many different variants they played. */
	variants: number;
	/** Their longest reign. */
	defences: number;
}

export interface GameResult {
	kind: 'throne' | 'title' | 'decider';
	/** Counts from 0. Null in a title. */
	throne: number | null;
	variant: VariantId;
	/** On a throne, the champion and then the challenger. */
	players: readonly [string, string];
	/** Null if nobody said, which can happen on a real board. */
	white: string | null;
	/** Null for a draw. */
	winner: string | null;
	/** Entered by the host. */
	byHand: boolean;
	at: number;
	/** The moves, for analysis. Null for a game on a real board. */
	record: GameRecord | null;
}

/** One line in the list of past nights. */
export interface NightSummary {
	id: string;
	name: string;
	when: number;
	place: string;
	/** People who played at least one game. */
	people: number;
	games: number;
}

export interface NightResults extends NightSummary {
	best: { person: string; defences: number } | null;
	titles: { variant: VariantId; winner: string }[];
	/** Those who played, most wins first. */
	players: PersonResult[];
	list: GameResult[];
}

/** `recordOf` finds the moves of a game on our server. */
export function resultsOf(night: Night, id: string, recordOf: (game: string) => GameRecord | null): NightResults {
	const { details, played, best, titles } = night;
	const list = played.map(({ kind, throne, variant, players, white, winner, byHand, at, game }): GameResult => ({
		kind, throne, variant, players, white, winner, byHand, at,
		// A game the host decided by hand may have moves that say otherwise.
		record: game && !byHand ? recordOf(game) : null
	}));
	const players = [...night.people.values()].flatMap(({ id, name, hidden, guest }): PersonResult[] => {
		const mine = played.filter((game) => game.players.includes(id));
		if (!mine.length) return [];
		return [{
			id,
			name: hidden || guest ? null : name,
			games: mine.length,
			wins: mine.filter(({ winner }) => winner === id).length,
			draws: mine.filter(({ winner }) => winner === null).length,
			variants: new Set(mine.map(({ variant }) => variant)).size,
			defences: longestReign(night, id)
		}];
	});
	players.sort((a, b) => b.wins - a.wins || b.draws - a.draws || a.games - b.games);
	return { id, name: details.name, when: details.when, place: details.place, people: players.length, games: list.length, best, titles, players, list };
}

function longestReign({ played, reigns }: Night, person: string): number {
	return Math.max(0, ...played.filter(({ players }) => players[0] === person).map(({ id }) => reigns.get(id) ?? 0));
}
