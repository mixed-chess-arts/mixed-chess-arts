/**
 * The anonymous counts. The game server uses this file too. A message is one of these names and nothing
 * else: no id, no name, no time and no list. The server adds one to that name's total for the day.
 */
import { isOnline, type Source } from '#lib/games/record.ts';
import { variantIds, type Side, type VariantId } from '#lib/rules/types.ts';

/** How many variants someone has to finish for it to be counted. The first is the number that matters most. */
export const milestones = [2, 3, 7] as const;

export type CountName = `started:${VariantId}` | `finished:${VariantId}` | `reached:${(typeof milestones)[number]}`;

export const countNames: readonly CountName[] = [
	...milestones.map((number) => `reached:${number}` as const),
	...variantIds.flatMap((id) => [`started:${id}`, `finished:${id}`] as const)
];

/** Longer than any name. The server reads no more than this. */
export const longestCount = 40;

export const isCountName = (text: string): text is CountName => (countNames as readonly string[]).includes(text);

interface Game {
	variant: VariantId;
	from: Source;
	/** The side the visitor played. Null if two people shared the screen. */
	you: Side | null;
}

/** What to send after a game. `before` and `after` are how many variants were finished here. */
export function countsFor({ variant, from, you }: Game, before: number, after: number): CountName[] {
	const names: CountName[] = [];
	// A game between two browsers is one game, so only White's counts it. Both players fill in their badge.
	if (!isOnline(from) || you === 'white') names.push(`finished:${variant}`);
	for (const number of milestones) if (before < number && after >= number) names.push(`reached:${number}`);
	return names;
}

/** What the counts page gets. */
export interface Report {
	/** Everything so far, by name. A name that was never counted is left out. */
	totals: Partial<Record<CountName, number>>;
	/** The last days, oldest first. Days and names with nothing are left out. */
	days: { day: string; name: CountName; total: number }[];
	/** Today, as the server sees it. Days begin at midnight UTC. */
	today: string;
}

/** How many days the report lists, counting today. */
export const reportDays = 30;
