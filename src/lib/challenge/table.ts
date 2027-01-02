/**
 * A game between two people as plain data, and everything that may happen to it. The server keeps it
 * and decides with it. Nothing here knows about Cloudflare or reads the time, so the tests are quick.
 * Every function returns a new table and leaves the old one as it was.
 */
import type { GameRecord } from '#lib/games/record.ts';
import { afterMove, newClock, outOfTime, pause, runsOutAt, type Clock } from '#lib/games/clock.ts';
import { isTooLong } from '#lib/games/limit.ts';
import type { Person } from '#lib/players/person.ts';
import type { Rules } from '#lib/rules/index.ts';
import { janggiStart, type Swaps } from '#lib/rules/janggi.ts';
import { otherSide, type Result, type Side, type VariantId } from '#lib/rules/types.ts';
import { waitAfter, type EventGame, type EventOf, type GameReport } from './event.ts';
import { times, type Ask, type Look, type Refusal, type Seat, type Time, type View } from './protocol.ts';

const day = 24 * 60 * 60 * 1000;
/** How long a game is kept after the last thing that happened in it. The privacy policy says so too. */
export const keptUnfinished = 14 * day;
export const keptFinished = 7 * day;

export interface Table {
	/** Goes up when the shape changes. Games saved by an older server must still open. */
	readonly version: 1;
	readonly variant: VariantId;
	/** Null in a night or a match, which choose a clock of their own. */
	readonly time: Time | null;
	/** Scrambled, so reading the storage is not enough to play for someone. */
	readonly secrets: { readonly host: string; readonly guest: string | null };
	readonly hostSide: Side;
	readonly round: number;
	/** Janggi: what each side chose. Null until it has, and in every other variant. */
	readonly setup: Readonly<Record<Side, Swaps | null>>;
	readonly moves: readonly string[];
	readonly clock: Clock | null;
	readonly result: Result | null;
	readonly offer: { readonly by: Seat; readonly variant: VariantId } | null;
	/** When something last happened. */
	readonly touched: number;

	// Only games in a night or a match have these. Older games don't, so version 1 still fits both.
	/** What it belongs to, and the game's own id. */
	readonly event?: EventOf & { readonly game: string };
	readonly people?: Readonly<Record<Side, Person>>;
	readonly start?: string;
	readonly drawWins?: Side;
	readonly moveLimit?: number;
	/** The night or match hasn't heard the result yet. Try again at `due`. */
	readonly unsent?: { readonly tries: number; readonly due: number };
}

/** What came of asking. `table` is the same object if nothing changed. */
export interface Outcome {
	table: Table;
	refused?: Refusal;
}

const sideOf = (table: Table, seat: Seat): Side => (seat === 'host' ? table.hostSide : otherSide(table.hostSide));

function clockFor(time: Time | null): Clock | null {
	const length = time && times[time];
	return length && newClock(length[0], length[1]);
}

const fresh = { setup: { white: null, black: null }, moves: [], result: null, offer: null } as const;

export const newTable = (details: { variant: VariantId; time: Time; side: Side; secret: string }, now: number): Table => ({
	version: 1,
	variant: details.variant,
	time: details.time,
	secrets: { host: details.secret, guest: null },
	hostSide: details.side,
	round: 0,
	...fresh,
	clock: clockFor(details.time),
	touched: now
});

/** A game for a night or a match. Both seats are taken from the start, and the host sits at White. */
export function newEventTable({ event, variant, start, clock, drawWins, moveLimit, seats }: EventGame, game: string, now: number): Table {
	return {
		version: 1,
		variant,
		time: null,
		secrets: { host: seats.white.secret, guest: seats.black.secret },
		hostSide: 'white',
		round: 0,
		...fresh,
		clock: clock && newClock(clock.minutes, clock.bonusSeconds),
		touched: now,
		event: { kind: event.kind, id: event.id, game },
		people: { white: seats.white.person, black: seats.black.person },
		...(start !== undefined && { start }),
		...(drawWins && { drawWins }),
		...(moveLimit && { moveLimit })
	};
}

export const look = (table: Table): Look =>
	table.secrets.guest === null && table.time
		? { state: 'open', variant: table.variant, time: table.time, side: otherSide(table.hostSide) }
		: { state: 'full' };

/** Whose secret it is, or null if it is nobody's. */
export function seatOf({ secrets }: Table, secret: string): Seat | null {
	if (secret === secrets.host) return 'host';
	return secret === secrets.guest ? 'guest' : null;
}

/** Takes the free seat. Asking again with the same secret is fine, in case the first answer got lost. Null if it is full. */
export function join(table: Table, secret: string, now: number): Table | null {
	if (seatOf(table, secret)) return table;
	if (table.secrets.guest !== null) return null;
	return { ...table, secrets: { ...table.secrets, guest: secret }, touched: now };
}

/** Janggi, as in tournaments: Black chooses first, then White, who has seen it and moves first. */
export function choosing({ variant, setup, result, start }: Table): Side | null {
	if (variant !== 'janggi' || result || start !== undefined) return null;
	if (!setup.black) return 'black';
	return setup.white ? null : 'white';
}

const usual: Swaps = { a: false, i: false };

/** The position it begins from, if not the usual one. */
export const startOf = ({ variant, setup, start }: Table): string | undefined =>
	start === undefined && variant === 'janggi' ? janggiStart({ white: setup.white ?? usual, black: setup.black ?? usual }) : start;

/** Ends the game if the side to move has run out of time. Call it before anything else. */
export function settle(table: Table, now: number): Table {
	const loser = !table.result && table.clock && outOfTime(table.clock, now);
	return loser ? finish(table, { winner: otherSide(loser), reason: 'time' }, now) : table;
}

/** The clock stops too, so both players see the time that was left. */
const finish = (table: Table, result: Result, now: number): Table => ({
	...table,
	result,
	clock: table.clock && pause(table.clock, now),
	touched: now,
	// It is sent straight away. This is for when that fails.
	...(table.event && { unsent: { tries: 0, due: now + waitAfter(0) } })
});

/** Who has to do something while no clock is going down, so the game could wait for ever. Null if a clock is, or it has ended. */
export function idleSide(table: Table): Side | null {
	if (table.result || table.clock?.running) return null;
	const first: Side = table.start?.split(' ')[1] === 'b' ? 'black' : 'white';
	return choosing(table) ?? (table.moves.length % 2 ? otherSide(first) : first);
}

/** When to look at the game again if nobody does anything: a clock runs out, or it is old enough to delete. */
export function dueAt(table: Table): number {
	const runsOut = table.result || !table.clock ? null : runsOutAt(table.clock);
	return runsOut ?? Math.min(table.unsent?.due ?? Infinity, deletedAt(table));
}

/** What the night or match has to hear, or null if there is nothing new to say. */
export function reportOf(table: Table): GameReport | null {
	const { event, people, result, drawWins, variant, moves, unsent } = table;
	if (!event || !people || !result || !unsent) return null;
	const start = startOf(table);
	const person = { kind: 'person' } as const;
	const record: GameRecord = { variant, ...(start !== undefined && { start }), moves: [...moves], result, players: { white: person, black: person }, from: event.kind };
	return { event: { kind: event.kind, id: event.id }, game: event.game, result, winner: result.winner ?? drawWins ?? null, people, record };
}

/** The night or match has heard. */
export function heard({ unsent: _, ...table }: Table): Table {
	return table;
}

/** It did not answer, so ask again later. */
export function notHeard(table: Table, now: number): Table {
	const tries = (table.unsent?.tries ?? 0) + 1;
	return { ...table, unsent: { tries, due: now + waitAfter(tries) } };
}

export const deletedAt = (table: Table): number => table.touched + (table.result ? keptFinished : keptUnfinished);

/** Does what a player asked, if the rules allow it. */
export function ask(rules: Rules, before: Table, seat: Seat, wish: Exclude<Ask, { type: 'there' }>, now: number): Outcome {
	const table = settle(before, now);
	const refuse = (refused: Refusal): Outcome => ({ table, refused });
	if (wish.round !== table.round) return refuse('old');
	if (table.secrets.guest === null) return refuse('not-now');
	const side = sideOf(table, seat);

	if (wish.type === 'again') {
		// The night or match decides what comes next.
		if (!table.result || table.event) return refuse('not-now');
		const { offer } = table;
		const { variant } = wish;
		if (offer?.variant !== variant) return { table: { ...table, offer: { by: seat, variant }, touched: now } };
		return offer.by === seat ? { table } : { table: nextRound(table, variant, now) };
	}

	if (wish.type === 'move' && wish.n < table.moves.length) {
		// Sent again after a bad connection. It already counted.
		return table.moves[wish.n] === wish.uci ? { table } : refuse('old');
	}
	if (table.result) return refuse('not-now');

	if (wish.type === 'resign') return { table: finish(table, { winner: otherSide(side), reason: 'resigned' }, now) };

	if (wish.type === 'setup') {
		if (choosing(table) !== side) return refuse('not-now');
		return { table: { ...table, setup: { ...table.setup, [side]: wish.swaps }, touched: now } };
	}

	if (choosing(table) || wish.n !== table.moves.length) return refuse('not-now');
	return move(rules, table, side, wish.uci, now);
}

/**
 * Plays the whole game again each time, and frees it after. A game kept in memory would leak ffish's
 * memory whenever Cloudflare puts the server to sleep.
 */
function move(rules: Rules, table: Table, side: Side, uci: string, now: number): Outcome {
	const game = rules.newGame(table.variant, startOf(table));
	try {
		for (const played of table.moves) if (!game.play(played)) throw new Error(`Saved move ${played} is not legal`);
		if (game.turn() !== side) return { table, refused: 'not-your-turn' };
		if (!game.play(uci)) return { table, refused: 'illegal' };
		const status = game.status();
		const moved = { ...table, moves: [...table.moves, uci], clock: table.clock && afterMove(table.clock, side, now), touched: now };
		if (status.over) return { table: finish(moved, { winner: status.winner, reason: status.reason }, now) };
		return { table: isTooLong(moved.moves.length, status.check, table.moveLimit) ? finish(moved, { winner: null, reason: 'too-long' }, now) : moved };
	} finally {
		game.dispose();
	}
}

/** Starts the running clock when the move is sent on, not when it came. */
export const sentAt = (table: Table, now: number): Table =>
	table.clock && table.clock.since !== null ? { ...table, clock: { ...table.clock, since: now } } : table;

/** Both want to play again, so they swap sides. */
const nextRound = (table: Table, variant: VariantId, now: number): Table => ({
	...table,
	...fresh,
	variant,
	hostSide: otherSide(table.hostSide),
	round: table.round + 1,
	clock: clockFor(table.time),
	touched: now
});

/** What one player may see: everything except the secrets. */
export function viewFor(table: Table, seat: Seat, connected: boolean, now: number): View {
	const start = startOf(table);
	return {
		variant: table.variant,
		time: table.time,
		you: sideOf(table, seat),
		waiting: table.secrets.guest === null,
		round: table.round,
		choosing: choosing(table),
		...(start === undefined ? {} : { start }),
		moves: [...table.moves],
		clock: table.clock,
		result: table.result,
		...(table.event && { event: table.event.kind }),
		...(table.people && { names: { white: table.people.white.name, black: table.people.black.name } }),
		...(table.drawWins && { drawWins: table.drawWins }),
		offer: table.offer && { by: table.offer.by === seat ? 'you' : 'them', variant: table.offer.variant },
		connected,
		now
	};
}
