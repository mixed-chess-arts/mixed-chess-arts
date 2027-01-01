/**
 * A game between two people as plain data, and everything that may happen to it. The server keeps it
 * and decides with it. Nothing here knows about Cloudflare or reads the time, so the tests are quick.
 * Every function returns a new table and leaves the old one as it was.
 */
import { afterMove, newClock, outOfTime, pause, runsOutAt, type Clock } from '#lib/games/clock.ts';
import type { Rules } from '#lib/rules/index.ts';
import { janggiStart, type Swaps } from '#lib/rules/janggi.ts';
import type { Result, Side, VariantId } from '#lib/rules/types.ts';
import { times, type Ask, type Look, type Refusal, type Seat, type Time, type View } from './protocol.ts';

const day = 24 * 60 * 60 * 1000;
/** How long a game is kept after the last thing that happened in it. The privacy policy says so too. */
export const keptUnfinished = 14 * day;
export const keptFinished = 7 * day;

export interface Table {
	/** Goes up when the shape changes. Games saved by an older server must still open. */
	readonly version: 1;
	readonly variant: VariantId;
	readonly time: Time;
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
}

/** What came of asking. `table` is the same object if nothing changed. */
export interface Outcome {
	table: Table;
	refused?: Refusal;
}

const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');
const sideOf = (table: Table, seat: Seat): Side => (seat === 'host' ? table.hostSide : other(table.hostSide));

function clockFor(time: Time): Clock | null {
	const length = times[time];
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

export const look = (table: Table): Look =>
	table.secrets.guest === null
		? { state: 'open', variant: table.variant, time: table.time, side: other(table.hostSide) }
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
export function choosing({ variant, setup, result }: Table): Side | null {
	if (variant !== 'janggi' || result) return null;
	if (!setup.black) return 'black';
	return setup.white ? null : 'white';
}

const usual: Swaps = { a: false, i: false };

/** The position it begins from, if not the usual one. */
export const startOf = ({ variant, setup }: Table): string | undefined =>
	variant === 'janggi' ? janggiStart({ white: setup.white ?? usual, black: setup.black ?? usual }) : undefined;

/** Ends the game if the side to move has run out of time. Call it before anything else. */
export function settle(table: Table, now: number): Table {
	const loser = !table.result && table.clock && outOfTime(table.clock, now);
	return loser ? finish(table, { winner: other(loser), reason: 'time' }, now) : table;
}

/** The clock stops too, so both players see the time that was left. */
const finish = (table: Table, result: Result, now: number): Table => ({
	...table,
	result,
	clock: table.clock && pause(table.clock, now),
	touched: now
});

/** When to look at the game again if nobody does anything: a clock runs out, or it is old enough to delete. */
export function dueAt(table: Table): number {
	const runsOut = table.result || !table.clock ? null : runsOutAt(table.clock);
	return runsOut ?? deletedAt(table);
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
		if (!table.result) return refuse('not-now');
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

	if (wish.type === 'resign') return { table: finish(table, { winner: other(side), reason: 'resigned' }, now) };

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
		return { table: status.over ? finish(moved, { winner: status.winner, reason: status.reason }, now) : moved };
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
	hostSide: other(table.hostSide),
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
		offer: table.offer && { by: table.offer.by === seat ? 'you' : 'them', variant: table.offer.variant },
		connected,
		now
	};
}
