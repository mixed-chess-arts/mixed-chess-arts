/**
 * Asks Lichess how many games someone has played. The browser asks Lichess itself, so the username never
 * reaches our server. See https://lichess.org/api#tag/Users/operation/apiUser, read on 2 January 2027.
 */
import type { VariantId } from '#lib/rules/types.ts';

/** What Lichess calls each of ours that it has. Its speeds are all Western chess. Chess960 and puzzles are not in here, so they don't count. */
const names = {
	chess: ['ultraBullet', 'bullet', 'blitz', 'rapid', 'classical', 'correspondence'],
	antichess: ['antichess'],
	atomic: ['atomic']
} satisfies Partial<Record<VariantId, string[]>>;

export type LichessVariant = keyof typeof names;
export const onLichess = Object.keys(names) as LichessVariant[];

export interface Played {
	variant: LichessVariant;
	games: number;
	/** Counted from 0. Undefined if there are too few games to say. */
	level?: number;
}

export type Answer =
	/** Only what they have played, most played first. */
	| { kind: 'found'; name: string; played: Played[] }
	| { kind: 'missing' | 'closed' | 'failed' }
	/** Lichess asked us to slow down. Ask nothing before this time. */
	| { kind: 'wait'; until: number };

/** The name in what someone typed, which may be a link to their page. Null if Lichess has no such names. */
export function readUsername(text: string): string | null {
	const name = text.trim().replace(/^(https?:\/\/)?(www\.)?lichess\.org\/(@\/)?/i, '').replace(/^@/, '').replace(/[/?#].*$/, '');
	return /^[a-z0-9_-]{2,30}$/i.test(name) ? name : null;
}

/** Lichess says a minute is usually enough. */
const pause = 60_000;
/** Kept while the page is open, so that leaving the form and coming back can't hurry it. */
let quietUntil = 0;

export async function askLichess(name: string, now = Date.now()): Promise<Answer> {
	if (now < quietUntil) return { kind: 'wait', until: quietUntil };
	try {
		const response = await fetch(`https://lichess.org/api/user/${encodeURIComponent(name)}?profile=false`, {
			credentials: 'omit',
			referrerPolicy: 'no-referrer',
			signal: AbortSignal.timeout(10_000)
		});
		if (response.status === 404) return { kind: 'missing' };
		if (response.status === 429) {
			quietUntil = now + Math.max(pause, 1000 * (Number(response.headers.get('Retry-After')) || 0));
			return { kind: 'wait', until: quietUntil };
		}
		return response.ok ? readAnswer(await response.json()) : { kind: 'failed' };
	} catch {
		return { kind: 'failed' };
	}
}

interface User {
	username?: string;
	disabled?: boolean;
	perfs?: Record<string, { games?: number; rating?: number; prov?: boolean; runs?: number } | undefined>;
}

export function readAnswer(user: User): Answer {
	if (user.disabled) return { kind: 'closed' };
	if (typeof user.username !== 'string') return { kind: 'failed' };
	const played = onLichess.map((variant): Played => {
		const all = names[variant].flatMap((name) => user.perfs?.[name] ?? []).map(({ games = 0, rating = 0, prov = false }) => ({ games, rating, prov }));
		const games = all.reduce((sum, each) => sum + each.games, 0);
		// The speed played most says the most. Lichess marks a rating it is not sure of.
		const most = all.filter((each) => !each.prov).sort((a, b) => b.games - a.games)[0];
		return { variant, games, ...(most?.games && { level: levelFor(most.rating) }) };
	});
	return { kind: 'found', name: user.username, played: played.filter(({ games }) => games > 0).sort((a, b) => b.games - a.games) };
}

/** Our guess at a fair level for a Lichess rating: the first one whose number is higher. Change it by hand. */
const ratings = [900, 1200, 1500, 1900];
const levelFor = (rating: number): number => ratings.filter((each) => rating >= each).length;
