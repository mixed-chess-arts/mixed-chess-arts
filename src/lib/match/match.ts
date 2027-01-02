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
import type { Ending, MatchAsk, MatchLook, MatchView, Picks, Stage } from './protocol.ts';
import { abandonedAfter, breaks, claimAfter, clocks, decider, gameKinds, moveLimits, winsNeeded, type GameKind } from './settings.ts';

/** One game of a round. */
export interface Bout {
	readonly kind: GameKind;
	/** Who plays White. Null until someone has chosen. */
	readonly white: Seat | null;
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
	/** Null for the decider, which nobody picks. */
	readonly pickedBy: Seat | 'both' | null;
	/** It was that player's reserve. */
	readonly reserve: boolean;
	/** Who chooses the sides. Null for a coin toss. */
	readonly chooser: Seat | null;
	readonly bouts: readonly Bout[];
	readonly winner: Seat | null;
}

export interface Match {
	/** Goes up when the shape changes. Matches saved by an older server must still open. */
	readonly version: 1;
	readonly needed: number;
	/** Scrambled, as in challenge/table.ts. */
	readonly secrets: { readonly host: string; readonly guest: string | null };
	readonly people: { readonly host: Person; readonly guest: Person | null };
	/** Goes up with each rematch, so a late message can't land in the wrong match. */
	readonly match: number;
	/** Who won the coin toss. They ban first, and round 1 is their pick. */
	readonly toss: Seat | null;
	readonly bans: Readonly<Record<Seat, VariantId | null>>;
	readonly picks: Readonly<Record<Seat, Picks | null>>;
	readonly rounds: readonly Round[];
	/** The break before a game. Null while one is being played. */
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
const seats = ['host', 'guest'] as const;
const tossed = (chance: Chance): Seat => (chance(2) === 0 ? 'host' : 'guest');
const nobody = { host: null, guest: null } as const;
const fresh = { toss: null, bans: nobody, picks: nobody, rounds: [], corner: null, ended: null, offer: null } as const;

export const newMatch = (host: Person, secret: string, now: number): Match => ({
	version: 1,
	needed: winsNeeded,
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

export const look = ({ people }: Match): MatchLook => (people.guest ? { state: 'full' } : { state: 'open', host: people.host.name });

export function stageOf({ people, ended, bans, picks, corner }: Match): Stage {
	if (!people.guest) return 'waiting';
	if (ended) return 'over';
	if (!bans.host || !bans.guest) return 'ban';
	if (!picks.host || !picks.guest) return 'pick';
	return corner ? 'corner' : 'playing';
}

/** Whose turn it is to ban. */
export function banning(match: Match): Seat | null {
	if (stageOf(match) !== 'ban') return null;
	return match.bans[match.toss!] ? otherSeat(match.toss!) : match.toss;
}

/** What nobody has banned. */
export const open = ({ bans }: Pick<Match, 'bans'>): VariantId[] => variantIds.filter((variant) => variant !== bans.host && variant !== bans.guest);
/** What may be picked. */
export const pickable = (match: Pick<Match, 'bans'>): VariantId[] => open(match).filter((variant) => variant !== decider);

export const scoreOf = ({ rounds }: Pick<Match, 'rounds'>): Record<Seat, number> => ({
	host: rounds.filter(({ winner }) => winner === 'host').length,
	guest: rounds.filter(({ winner }) => winner === 'guest').length
});

/** How many games there have been, with the one about to begin. Messages name it, so a late one does nothing. */
export const boutNumber = ({ rounds }: Pick<Match, 'rounds'>): number => rounds.reduce((sum, { bouts }) => sum + bouts.length, 0);
const boutNow = ({ rounds }: Match): Bout | undefined => rounds.at(-1)?.bouts.at(-1);

/** Who it is waiting for before the rounds begin. In a game, the game knows. In a break, the time runs out. */
function waitingFor(match: Match): Seat[] {
	const banner = banning(match);
	if (banner) return [banner];
	return stageOf(match) === 'pick' ? seats.filter((seat) => !match.picks[seat]) : [];
}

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
		if (banning(match) !== seat) return match.bans[seat] === wish.variant ? { match } : refuse(stage === 'ban' ? 'not-your-turn' : 'not-now');
		return open(match).includes(wish.variant) ? accept({ bans: { ...match.bans, [seat]: wish.variant } }) : refuse('illegal');
	}

	if (wish.type === 'pick') {
		if (stage !== 'pick') return refuse('not-now');
		// It can't be changed. Otherwise someone could wait for the other player and then think again.
		if (match.picks[seat]) return refuse('not-now');
		const { pick, reserve } = wish;
		const left = pickable(match);
		if (pick === reserve || !left.includes(pick) || !left.includes(reserve)) return refuse('illegal');
		const picks = { ...match.picks, [seat]: { pick, reserve } };
		return accept({ picks, ...(picks.host && picks.guest && nextRound({ ...match, picks }, chance, now)) });
	}

	if (stage !== 'corner') return refuse('not-now');
	if (wish.bout !== boutNumber(match)) return refuse('old');
	const bout = boutNow(match)!;
	const corner = match.corner!;

	if (wish.type === 'side') {
		if (match.rounds.at(-1)!.chooser !== seat || bout.kind !== 'full' || corner.ready[seat]) return refuse('not-now');
		return accept(withBout(match, { ...bout, white: wish.side === 'white' ? seat : otherSeat(seat) }));
	}

	if (corner.ready[seat]) return { match };
	if (!bout.white && match.rounds.at(-1)!.chooser === seat) return refuse('not-now');
	return accept({ corner: { ...corner, ready: { ...corner.ready, [seat]: true } } });
}

const withBout = ({ rounds }: Match, bout: Bout): Pick<Match, 'rounds'> => {
	const round = rounds.at(-1)!;
	return { rounds: [...rounds.slice(0, -1), { ...round, bouts: [...round.bouts.slice(0, -1), bout] }] };
};

const newBout = (kind: GameKind, white: Seat | null, tossed = false): Bout => ({ kind, white, tossed, game: null, result: null, winner: null, record: null });

const rest = (kind: GameKind, now: number): Pick<Match, 'corner'> => ({ corner: { until: now + breaks[kind], ready: { host: false, guest: false } } });

/** Works out the next variant and who chooses the sides. */
function nextRound({ rounds, toss: first, picks, bans }: Match, chance: Chance, now: number): Pick<Match, 'rounds' | 'corner'> {
	const host = picks.host!;
	const guest = picks.guest!;
	const same = host.pick === guest.pick;
	const of = (seat: Seat, reserve = false) => ({ variant: reserve ? picks[seat]!.reserve : picks[seat]!.pick, pickedBy: seat, reserve, chooser: otherSeat(seat) });
	const next = (): Omit<Round, 'bouts' | 'winner'> => {
		// Both picked it, so neither may choose the sides.
		if (rounds.length === 0) return same ? { variant: host.pick, pickedBy: 'both', reserve: false, chooser: null } : of(first!);
		if (rounds.length === 1) return same ? of(otherSeat(rounds[0].winner!), true) : of(otherSeat(first!));
		const left = open({ bans });
		const unplayed = left.filter((variant) => rounds.every((round) => round.variant !== variant));
		return { variant: left.includes(decider) ? decider : unplayed[chance(unplayed.length)], pickedBy: null, reserve: false, chooser: null };
	};
	const round = next();
	const bout = round.chooser ? newBout('full', null) : newBout('full', tossed(chance), true);
	return { rounds: [...rounds, { ...round, bouts: [bout], winner: null }], ...rest('full', now) };
}

/** Whether the next game should begin: both are ready, or the break is over. */
export const isDue = ({ corner, ended }: Match, now: number): boolean => !!corner && !ended && ((corner.ready.host && corner.ready.guest) || now >= corner.until);

/** If nobody chose the sides before the break ended, a coin does. Save this before making the game. */
export function settleSides(match: Match, chance: Chance): Match {
	const bout = boutNow(match)!;
	return bout.white ? match : { ...match, ...withBout(match, { ...bout, white: tossed(chance), tossed: true }) };
}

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
		seats: { white: seat(white!), black: seat(otherSeat(white!)) }
	};
}

/** The game has been made. */
export const began = (match: Match, game: string, now: number): Match => ({ ...match, ...withBout(match, { ...boutNow(match)!, game }), corner: null, touched: now });

/** A game has ended. Changes nothing if it is not the one being played, such as after someone claimed the match. */
export function gameOver(match: Match, ended: { game: string; result: Result; winner: Side | null; record: GameRecord }, chance: Chance, now: number): Match {
	const bout = boutNow(match);
	if (stageOf(match) !== 'playing' || !bout || bout.game !== ended.game) return match;
	const white = bout.white!;
	const side = ended.winner ?? (bout.kind === 'last' ? 'black' : null);
	const winner = side && (side === 'white' ? white : otherSeat(white));
	const played: Match = { ...match, ...withBout(match, { ...bout, result: ended.result, winner, record: ended.record }), touched: now };
	const round = played.rounds.at(-1)!;
	const before = played.rounds.slice(0, -1);

	if (!winner) {
		const kind = gameKinds[gameKinds.indexOf(bout.kind) + 1];
		// The last game is better for one side in some variants, so a coin decides who gets it.
		const next = kind === 'last' ? newBout(kind, tossed(chance), true) : newBout(kind, otherSeat(white));
		return { ...played, rounds: [...before, { ...round, bouts: [...round.bouts, next] }], ...rest(kind, now) };
	}
	const won: Match = { ...played, rounds: [...before, { ...round, winner }] };
	if (scoreOf(won)[winner] >= won.needed) return { ...won, ended: { winner, how: 'won' } };
	return { ...won, ...nextRound(won, chance, now) };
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
	if (stageOf(match) !== 'playing') return waitingFor(match).includes(other);
	const { white } = boutNow(match)!;
	return idle !== null && (idle === 'white' ? white : otherSeat(white!)) === other;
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
 * What one player may see. Everything is named here one by one, so that nothing secret can slip in: not the
 * secrets, and not a single pick, even your own, until both are in.
 */
export function viewFor(match: Match, seat: Seat, connection: { connected: boolean; awaySince: number | null }, now: number): MatchView {
	const { picks, people, rounds, corner } = match;
	const revealed = picks.host && picks.guest ? { host: picks.host, guest: picks.guest } : null;
	return {
		match: match.match,
		you: seat,
		names: { host: people.host.name, guest: people.guest?.name ?? null },
		needed: match.needed,
		stage: stageOf(match),
		toss: match.toss,
		banning: banning(match),
		bans: match.bans,
		picked: { host: !!picks.host, guest: !!picks.guest },
		picks: revealed,
		rounds: rounds.map(({ variant, pickedBy, reserve, chooser, bouts, winner }) => ({
			variant,
			pickedBy,
			reserve,
			chooser,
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

