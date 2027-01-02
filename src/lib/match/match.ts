/**
 * An MCA match as plain data, and everything that may happen to it. The server decides with it, and so does
 * practice against the computer. Like challenge/table.ts, nothing here knows about Cloudflare, reads the time
 * or makes its own random numbers. Every function returns a new match and leaves the old one as it was.
 */
import type { EventGame } from '#lib/challenge/event.ts';
import type { Refusal, Seat } from '#lib/challenge/protocol.ts';
import { keptFinished, keptUnfinished } from '#lib/challenge/table.ts';
import type { GameRecord } from '#lib/games/record.ts';
import type { Person } from '#lib/players/person.ts';
import { variantIds, type Result, type Side, type VariantId } from '#lib/rules/types.ts';
import type { Ending, MatchAsk, MatchLook, MatchView, Stage } from './protocol.ts';
import { abandonedAfter, breaks, claimAfter, clocks, formats, moveLimits, type Format, type GameKind } from './settings.ts';

/** One game. */
export interface Bout {
	readonly kind: GameKind;
	/** Who plays White, and so moves first. */
	readonly white: Seat;
	/** A coin toss decided the sides. */
	readonly tossed: boolean;
	/** The game's id. Null until it begins. */
	readonly game: string | null;
	/** What happened on the board, so a draw stays a draw. */
	readonly result: Result | null;
	/** Who it counts for, after draw odds. Null for a draw. */
	readonly winner: Seat | null;
	readonly record: GameRecord | null;
}

export interface Round {
	readonly variant: VariantId;
	/** Null for the tie-break, which plays the last variant again. */
	readonly pickedBy: Seat | null;
	/** One game, or up to two in the tie-break. */
	readonly bouts: readonly Bout[];
	/** Null for a draw too. */
	readonly winner: Seat | null;
}

export interface Match {
	readonly version: 1;
	readonly format: Format;
	/** Scrambled. The same secrets open every game of the match. */
	readonly secrets: { readonly host: string; readonly guest: string | null };
	readonly people: { readonly host: Person; readonly guest: Person | null };
	/** Goes up with each rematch, so a late message can't land in the wrong match. */
	readonly match: number;
	/** Who won the coin toss. They ban first and play White in round 1. The other player picks its variant. */
	readonly toss: Seat | null;
	readonly bans: Readonly<Record<Seat, readonly VariantId[]>>;
	readonly rounds: readonly Round[];
	/** The break before a game. Null while one is being played, or a variant is being picked. */
	readonly corner: { readonly until: number; readonly ready: Readonly<Record<Seat, boolean>> } | null;
	readonly ended: { readonly winner: Seat | null; readonly how: Ending } | null;
	/** Who has asked for a rematch. */
	readonly offer: Seat | null;
	/** When something last happened. */
	readonly touched: number;
}

/** A random whole number from 0 up to, but not including, `outcomes`. The server gives one that nobody can guess. */
export type Chance = (outcomes: number) => number;

export interface Outcome {
	match: Match;
	refused?: Refusal;
}

export const otherSeat = (seat: Seat): Seat => (seat === 'host' ? 'guest' : 'host');
const tossed = (chance: Chance): Seat => (chance(2) === 0 ? 'host' : 'guest');
const fresh = { toss: null, bans: { host: [], guest: [] }, rounds: [], corner: null, ended: null, offer: null } as const;

export const newMatch = (format: Format, host: Person, secret: string, now: number): Match => ({
	version: 1,
	format,
	secrets: { host: secret, guest: null },
	people: { host, guest: null },
	match: 0,
	...fresh,
	touched: now
});

export function seatOf({ secrets }: Match, secret: string): Seat | null {
	if (secret === secrets.host) return 'host';
	return secret === secrets.guest ? 'guest' : null;
}

/** Takes the free seat, and tosses the coin. Asking again with the same secret is fine. Null if it is full. */
export function join(match: Match, guest: Person, secret: string, chance: Chance, now: number): Match | null {
	if (seatOf(match, secret)) return match;
	if (match.people.guest) return null;
	return { ...match, secrets: { ...match.secrets, guest: secret }, people: { ...match.people, guest }, toss: tossed(chance), touched: now };
}

export const look = ({ people, format }: Match): MatchLook => (people.guest ? { state: 'full' } : { state: 'open', host: people.host.name, format });

const boutNow = ({ rounds }: Match): Bout | undefined => rounds.at(-1)?.bouts.at(-1);

export function stageOf(match: Match): Stage {
	const { people, ended, bans, format, corner } = match;
	if (!people.guest) return 'waiting';
	if (ended) return 'over';
	if (bans.host.length + bans.guest.length < 2 * formats[format].bans) return 'ban';
	if (corner) return 'corner';
	const bout = boutNow(match);
	return bout && !bout.result ? 'playing' : 'pick';
}

/** Whose turn it is to ban. They take turns. */
export function banning(match: Match): Seat | null {
	if (stageOf(match) !== 'ban') return null;
	const { host, guest } = match.bans;
	return (host.length + guest.length) % 2 === 0 ? match.toss : otherSeat(match.toss!);
}

/** Who picks the next variant: in round 1 whoever banned second, then the loser. After a draw, the same player again. */
function picker({ rounds, toss }: Match): Seat {
	const last = rounds.at(-1);
	if (!last) return otherSeat(toss!);
	return last.winner ? otherSeat(last.winner) : last.pickedBy!;
}
export const picking = (match: Match): Seat | null => (stageOf(match) === 'pick' ? picker(match) : null);

/** What nobody has banned or played. */
export const left = ({ bans, rounds }: { bans: Readonly<Record<Seat, readonly VariantId[]>>; rounds: readonly { variant: VariantId }[] }): VariantId[] =>
	variantIds.filter((variant) => !bans.host.includes(variant) && !bans.guest.includes(variant) && rounds.every((round) => round.variant !== variant));

export const scoreOf = ({ rounds }: Pick<Match, 'rounds'>): Record<Seat, number> => ({
	host: rounds.filter(({ winner }) => winner === 'host').length,
	guest: rounds.filter(({ winner }) => winner === 'guest').length
});

/** How many games there have been, with the one about to begin. Messages name it, so a late one does nothing. */
export const boutNumber = ({ rounds }: Pick<Match, 'rounds'>): number => rounds.reduce((sum, { bouts }) => sum + bouts.length, 0);

/** Does what a player asked, if the rules allow it. Claiming is below, because it needs to know who is there. */
export function ask(match: Match, seat: Seat, wish: Exclude<MatchAsk, { type: 'there' | 'claim' }>, chance: Chance, now: number): Outcome {
	const refuse = (refused: Refusal): Outcome => ({ match, refused });
	const accept = (change: Partial<Match>): Outcome => ({ match: { ...match, ...change, touched: now } });
	if (wish.match !== match.match) return refuse('old');
	const stage = stageOf(match);

	if (wish.type === 'again') {
		if (stage !== 'over') return refuse('not-now');
		if (match.offer === seat) return { match };
		return match.offer ? accept({ ...fresh, match: match.match + 1, toss: tossed(chance) }) : accept({ offer: seat });
	}

	if (wish.type === 'ban') {
		if (match.bans[seat].includes(wish.variant)) return { match }; // sent twice
		if (banning(match) !== seat) return refuse(stage === 'ban' ? 'not-your-turn' : 'not-now');
		return left(match).includes(wish.variant) ? accept({ bans: { ...match.bans, [seat]: [...match.bans[seat], wish.variant] } }) : refuse('illegal');
	}

	if (wish.bout !== boutNumber(match)) return refuse('old');
	if (wish.type === 'pick') {
		if (stage !== 'pick') return refuse('not-now');
		if (picker(match) !== seat) return refuse('not-your-turn');
		return left(match).includes(wish.variant) ? accept(nextRound(match, wish.variant, now)) : refuse('illegal');
	}

	if (stage !== 'corner') return refuse('not-now');
	const corner = match.corner!;
	return corner.ready[seat] ? { match } : accept({ corner: { ...corner, ready: { ...corner.ready, [seat]: true } } });
}

/** Changes the game being played or about to begin. */
function withBout({ rounds }: Match, bout: Bout): Pick<Match, 'rounds'> {
	const round = rounds.at(-1)!;
	return { rounds: [...rounds.slice(0, -1), { ...round, bouts: [...round.bouts.slice(0, -1), bout] }] };
}

const newBout = (kind: GameKind, white: Seat, tossed = false): Bout => ({ kind, white, tossed, game: null, result: null, winner: null, record: null });
const rest = (kind: GameKind, now: number): Pick<Match, 'corner'> => ({ corner: { until: now + breaks[kind], ready: { host: false, guest: false } } });

/** Whoever picks moves first, except in round 1: the other player had the last ban and the pick. */
function nextRound(match: Match, variant: VariantId, now: number): Pick<Match, 'rounds' | 'corner'> {
	const pickedBy = picker(match);
	const white = match.rounds.length ? pickedBy : otherSeat(pickedBy);
	return { rounds: [...match.rounds, { variant, pickedBy, bouts: [newBout('full', white)], winner: null }], ...rest('full', now) };
}

/** Whether the next game should begin: both are ready, or the break is over. */
export const isDue = ({ corner, ended }: Match, now: number): boolean => !!corner && !ended && ((corner.ready.host && corner.ready.guest) || now >= corner.until);

/** What the game room needs to make the next game. */
export function gameFor(match: Match, id: string): EventGame {
	const { kind, white } = boutNow(match)!;
	const { variant } = match.rounds.at(-1)!;
	const moveLimit = moveLimits[variant];
	const seat = (who: Seat) => ({ person: match.people[who]!, secret: match.secrets[who]! });
	return {
		event: { kind: 'match', id },
		variant,
		clock: clocks[kind],
		...(moveLimit && { moveLimit }),
		...(kind === 'last' && { drawWins: 'black' as const }),
		seats: { white: seat(white), black: seat(otherSeat(white)) }
	};
}

/** The game has been made. */
export const began = (match: Match, game: string, now: number): Match => ({ ...match, ...withBout(match, { ...boutNow(match)!, game }), corner: null, touched: now });

/** A game has ended. Changes nothing if it is not the one being played, such as after someone claimed the match. */
export function gameOver(match: Match, ended: { game: string; result: Result; winner: Side | null; record: GameRecord }, chance: Chance, now: number): Match {
	const bout = boutNow(match);
	if (stageOf(match) !== 'playing' || !bout || bout.game !== ended.game) return match;
	const side = ended.winner ?? (bout.kind === 'last' ? 'black' : null);
	const winner = side && (side === 'white' ? bout.white : otherSeat(bout.white));
	const played: Match = { ...match, ...withBout(match, { ...bout, result: ended.result, winner, record: ended.record }), touched: now };
	const before = played.rounds.slice(0, -1);
	const round = { ...played.rounds.at(-1)!, winner };

	// The last game is better for one side in some variants, so a coin decides who gets it.
	if (bout.kind === 'replay' && !winner) return { ...played, rounds: [...before, { ...round, bouts: [...round.bouts, newBout('last', tossed(chance), true)] }], ...rest('last', now) };

	const done: Match = { ...played, rounds: [...before, round] };
	const score = scoreOf(done);
	const leader = score.host > score.guest ? 'host' : 'guest';
	const more = left(done);
	// The other player can't catch up. Without draws, that is when someone has won enough rounds.
	if (score[leader] - score[otherSeat(leader)] > more.length) return { ...done, ended: { winner: leader, how: 'won' } };
	if (more.length > 1) return done;
	if (more.length === 1) return { ...done, ...nextRound(done, more[0], now) };
	return { ...done, rounds: [...done.rounds, { variant: round.variant, pickedBy: null, bouts: [newBout('replay', otherSeat(bout.white))], winner: null }], ...rest('replay', now) };
}

/** What is known about the other player when someone claims the match. */
export interface Away {
	/** Since when they have had no connection. Null if they have one. */
	since: number | null;
	/** The side the game is waiting for while no clock is going down. Null if a clock is, or there is no game. */
	idle: Side | null;
}

/** Whether `seat` may claim the match once the other player has been gone long enough. A running clock decides by itself. */
export function claimable(match: Match, seat: Seat, idle: Side | null): boolean {
	const other = otherSeat(seat);
	// In a break the time runs out by itself, so there is nothing to claim.
	if (stageOf(match) !== 'playing') return (banning(match) ?? picking(match)) === other;
	const { white } = boutNow(match)!;
	return idle !== null && (idle === 'white' ? white : otherSeat(white)) === other;
}

export function claim(match: Match, seat: Seat, wish: { match: number }, { since, idle }: Away, now: number): Outcome {
	if (wish.match !== match.match) return { match, refused: 'old' };
	if (since === null || now - since < claimAfter || !claimable(match, seat, idle)) return { match, refused: 'not-now' };
	return { match: { ...match, corner: null, ended: { winner: seat, how: 'claimed' }, touched: now } };
}

/** Ends a match that both players have left. Call it before anything else. */
export function settle(match: Match, now: number): Match {
	const stage = stageOf(match);
	if (stage === 'waiting' || stage === 'over' || now < match.touched + abandonedAfter) return match;
	return { ...match, corner: null, ended: { winner: null, how: 'abandoned' }, touched: now };
}

export const deletedAt = (match: Match): number => match.touched + (match.ended ? keptFinished : keptUnfinished);

/** When to look at the match again if nobody does anything. */
export function dueAt(match: Match): number {
	const stage = stageOf(match);
	if (stage === 'waiting' || stage === 'over') return deletedAt(match);
	const abandoned = match.touched + abandonedAfter;
	return match.corner ? Math.min(match.corner.until, abandoned) : abandoned;
}

/**
 * What one player may see. Everything is named here one by one, so that no secret or id can slip in.
 */
export function viewFor(match: Match, seat: Seat, connection: { connected: boolean; awaySince: number | null }, now: number): MatchView {
	const { people, rounds, bans, corner } = match;
	return {
		match: match.match,
		format: match.format,
		you: seat,
		names: { host: people.host.name, guest: people.guest?.name ?? null },
		stage: stageOf(match),
		toss: match.toss,
		banning: banning(match),
		picking: picking(match),
		bans: { host: [...bans.host], guest: [...bans.guest] },
		rounds: rounds.map(({ variant, pickedBy, bouts, winner }) => ({
			variant,
			pickedBy,
			winner,
			bouts: bouts.map(({ kind, white, tossed, game, result, winner, record }) => ({ kind, white, tossed, game, result, winner, record }))
		})),
		score: scoreOf(match),
		bout: boutNumber(match),
		corner,
		ended: match.ended,
		offer: match.offer && (match.offer === seat ? 'you' : 'them'),
		connected: connection.connected,
		awaySince: connection.awaySince,
		now
	};
}
