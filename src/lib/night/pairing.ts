/**
 * Who plays whom in the next round of a title. Everyone meets someone on the same score if that can be done,
 * nobody meets twice unless there is no other way, and nobody sits out twice unless there is no other way.
 *
 * It tries pairs from the top of the table down and goes back when it gets stuck, so the answer is always
 * the best one there is, not only a good one. pairing.test.ts checks that against trying everything.
 */

export interface Entrant {
	id: string;
	/** In half points: 2 for a win, 1 for a draw, 2 for sitting out a round. */
	score: number;
	/** Everyone they have met, once for each game. */
	met: readonly string[];
	/** How many rounds they have sat out because the number of people was odd. */
	byes: number;
}

export interface Round {
	pairs: [string, string][];
	/** Sits this round out, and gets the point. */
	bye: string | null;
}

/** Meeting again is worse than any difference in score, and sitting out twice is worse than meeting again. */
const again = 1e4;
const secondBye = 1e7;

/** The most rounds this many people can play without anyone having to meet twice. */
export const mostRounds = (people: number): number => (people % 2 ? people : people - 1);

/** Where two people are equally good, whoever comes first in `entrants` goes first. Shuffle it for a fair draw. */
export function pairUp(entrants: readonly Entrant[]): Round {
	const list = [...entrants].sort((a, b) => b.score - a.score);
	// With an odd number, whoever is paired with nobody sits out. Nobody has the lowest score, so it goes to the bottom.
	const nobody = list.length % 2 ? list.length : -1;
	const scores = list.map(({ score }) => score);
	if (nobody >= 0) scores.push(Math.min(...scores, 0) - 1);

	const cost = (a: number, b: number): number => {
		const apart = (scores[a] - scores[b]) ** 2;
		if (b === nobody) return apart + list[a].byes * secondBye;
		return apart + list[a].met.filter((id) => id === list[b].id).length * again;
	};

	/** The best way to pair these people, who are in order of score. Remembered, because many paths lead to the same people. */
	const known = new Map<string, { cost: number; pairs: [number, number][] }>();
	function best(left: readonly number[]): { cost: number; pairs: [number, number][] } {
		if (!left.length) return { cost: 0, pairs: [] };
		const key = left.join();
		const before = known.get(key);
		if (before) return before;
		const [first, ...others] = left;
		const choices = others.map((other) => ({ other, cost: cost(first, other) })).sort((a, b) => a.cost - b.cost);
		let found = { cost: Infinity, pairs: [] as [number, number][] };
		for (const { other, cost } of choices) {
			const rest = others.filter((each) => each !== other);
			if (cost + least(rest) >= found.cost) continue;
			const after = best(rest);
			if (cost + after.cost < found.cost) found = { cost: cost + after.cost, pairs: [[first, other], ...after.pairs] };
			if (found.cost === least(left)) break;
		}
		known.set(key, found);
		return found;
	}

	/** No way to pair them can cost less than this: neighbours in the table, as if nobody had met. */
	function least(left: readonly number[]): number {
		let sum = 0;
		for (let n = 0; n < left.length; n += 2) sum += (scores[left[n]] - scores[left[n + 1]]) ** 2;
		return sum;
	}

	const { pairs } = best(scores.map((_, index) => index));
	const out = pairs.find(([, b]) => b === nobody);
	return {
		pairs: pairs.filter(([, b]) => b !== nobody).map(([a, b]) => [list[a].id, list[b].id]),
		bye: out ? list[out[0]].id : null
	};
}

/** A finished game of the title. `winner` is null for a draw. */
export interface Met {
	players: readonly [string, string];
	winner: string | null;
}

/**
 * People with equal points are settled by who beat whom. Returns whoever is still level after that: one
 * person if it is settled, or everyone who has to play a fast game.
 */
export function settle(level: readonly string[], games: readonly Met[]): string[] {
	if (level.length < 2) return [...level];
	const between = games.filter(({ players }) => players.every((id) => level.includes(id)));
	const points = new Map(level.map((id) => [id, 0]));
	for (const { players, winner } of between) for (const id of players) points.set(id, points.get(id)! + (winner === id ? 2 : winner === null ? 1 : 0));

	/** Games each of them has not played against the others. */
	const missing = (id: string) => level.filter((other) => other !== id && !between.some(({ players }) => players.includes(id) && players.includes(other))).length;
	const leader = level.find((id) => level.every((other) => other === id || points.get(id)! > points.get(other)! + 2 * missing(other)));
	if (leader !== undefined) return [leader];
	// If some of them never met, the points between them are not a fair comparison.
	if (level.some((id) => missing(id))) return [...level];
	const top = Math.max(...points.values());
	const ahead = level.filter((id) => points.get(id) === top);
	return ahead.length < level.length ? settle(ahead, games) : ahead;
}
