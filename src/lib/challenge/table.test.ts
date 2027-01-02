import { describe, expect, it } from 'vitest';
import { timeLeft } from '#lib/games/clock.ts';
import { piecesIn } from '#lib/rules/position.ts';
import { rules } from '#lib/rules/testing.ts';
import type { VariantId } from '#lib/rules/index.ts';
import type { EventGame } from './event.ts';
import { games } from './testing.ts';
import { isGameId, isSecret, randomText, readAsk, readNewGame, readSecret, type Ask, type Seat, type Time } from './protocol.ts';
import { ask, choosing, deletedAt, dueAt, heard, idleSide, join, keptFinished, keptUnfinished, look, newEventTable, newTable, notHeard, reportOf, seatOf, sentAt, settle, startOf, viewFor, type Table } from './table.ts';

const host = 'h'.repeat(43);
const guest = 'g'.repeat(43);
const minute = 60_000;

/** A game both people have joined, where the host is White. */
const begun = (variant: VariantId = 'chess', time: Time = 'none'): Table => join(newTable({ variant, time, side: 'white', secret: host }, 0), guest, 0)!;

type Wish = Exclude<Ask, { type: 'there' }>;
const say = (table: Table, seat: Seat, wish: Wish, now = 0) => ask(rules, table, seat, wish, now);
const move = (table: Table, seat: Seat, uci: string, now = 0, n = table.moves.length) => say(table, seat, { type: 'move', round: table.round, n, uci }, now);

/** Plays moves in turn, starting with the host. Every one must be accepted. */
function playAll(table: Table, moves: string, now = 0): Table {
	moves.split(' ').forEach((uci, index) => {
		const outcome = move(table, index % 2 ? 'guest' : 'host', uci, now);
		expect(outcome.refused, uci).toBeUndefined();
		table = outcome.table;
	});
	return table;
}

describe('seats', () => {
	it('looking takes no seat, and shows no position', () => {
		const table = newTable({ variant: 'xiangqi', time: '5+3', side: 'black', secret: host }, 0);
		expect(look(table)).toEqual({ state: 'open', variant: 'xiangqi', time: '5+3', side: 'white' });
		expect(look(join(table, guest, 0)!)).toEqual({ state: 'full' });
	});
	it('a third person gets no seat, but asking twice is fine', () => {
		const table = begun();
		expect(join(table, 'x'.repeat(43), 1)).toBeNull();
		expect(join(table, guest, 1)).toBe(table);
		expect(join(table, host, 1)).toBe(table);
		expect([host, guest, 'x'.repeat(43)].map((secret) => seatOf(table, secret))).toEqual(['host', 'guest', null]);
	});
	it('nobody can play until both are there', () => {
		const alone = newTable({ variant: 'chess', time: 'none', side: 'white', secret: host }, 0);
		expect(move(alone, 'host', 'e2e4')).toEqual({ table: alone, refused: 'not-now' });
		expect(say(alone, 'host', { type: 'resign', round: 0 }).refused).toBe('not-now');
	});
	it('a player never sees a secret', () => {
		const text = JSON.stringify([viewFor(begun(), 'host', true, 0), viewFor(begun(), 'guest', true, 0), look(begun())]);
		expect(text).not.toMatch(/hhh|ggg/);
	});
});

describe('moves', () => {
	it.each(Object.entries(games) as [VariantId, (typeof games)[VariantId]][])('a full game of %s', (variant, { moves, result }) => {
		let table = begun(variant);
		if (variant === 'janggi') table = bothUsual(table);
		table = playAll(table, moves);
		expect(table.result).toEqual(result);
		expect(move(table, 'host', 'e2e4').refused).toBe('not-now');
	});
	it('refuses an illegal move, and one out of turn, and changes nothing', () => {
		const table = begun();
		expect(move(table, 'host', 'e2e5')).toEqual({ table, refused: 'illegal' });
		expect(move(table, 'host', 'rubbish')).toEqual({ table, refused: 'illegal' });
		expect(move(table, 'guest', 'e7e5')).toEqual({ table, refused: 'not-your-turn' });
		expect(move(table, 'guest', 'e2e4')).toEqual({ table, refused: 'not-your-turn' });
	});
	it('a move sent twice counts once, even if the other player has already replied', () => {
		const one = move(begun(), 'host', 'e2e4').table;
		expect(move(one, 'host', 'e2e4', 0, 0)).toEqual({ table: one });
		const two = move(one, 'guest', 'e7e5').table;
		expect(move(two, 'host', 'e2e4', 0, 0)).toEqual({ table: two });
		expect(move(two, 'host', 'd2d4', 0, 0)).toEqual({ table: two, refused: 'old' });
		expect(move(two, 'host', 'd2d4', 0, 5)).toEqual({ table: two, refused: 'not-now' });
	});
	it('refuses anything meant for an earlier game', () => {
		const table = { ...begun(), round: 3 };
		expect(say(table, 'host', { type: 'move', round: 2, n: 0, uci: 'e2e4' })).toEqual({ table, refused: 'old' });
		expect(say(table, 'guest', { type: 'resign', round: 2 })).toEqual({ table, refused: 'old' });
	});
	it('resigning ends the game', () => {
		const { table } = say(begun(), 'guest', { type: 'resign', round: 0 });
		expect(table.result).toEqual({ winner: 'white', reason: 'resigned' });
		expect(say(table, 'host', { type: 'resign', round: 0 })).toEqual({ table, refused: 'not-now' });
	});
});

const usual = { a: false, i: false };
function bothUsual(table: Table): Table {
	table = say(table, 'guest', { type: 'setup', round: table.round, swaps: usual }).table;
	return say(table, 'host', { type: 'setup', round: table.round, swaps: usual }).table;
}

describe('janggi setup', () => {
	it('Black chooses, then White sees it and chooses, then White moves', () => {
		let table = begun('janggi');
		const setup = (seat: Seat, a: boolean, i: boolean) => say(table, seat, { type: 'setup', round: 0, swaps: { a, i } });
		expect(choosing(table)).toBe('black');
		expect(setup('host', true, true)).toEqual({ table, refused: 'not-now' });
		expect(move(table, 'host', 'e2e2').refused).toBe('not-now');

		table = setup('guest', true, false).table;
		expect(viewFor(table, 'host', true, 0).choosing).toBe('white');
		expect(piecesIn(viewFor(table, 'host', true, 0).start!).get('b10')).toBe('b');
		expect(setup('guest', false, false)).toEqual({ table, refused: 'not-now' });

		table = setup('host', false, true).table;
		expect(choosing(table)).toBeNull();
		const pieces = piecesIn(startOf(table)!);
		expect(['b1', 'c1', 'g1', 'h1', 'b10', 'c10', 'g10', 'h10'].map((at) => pieces.get(at)).join('')).toBe('NBNBbnbn');
		expect(setup('host', false, false).refused).toBe('not-now');
		expect(move(table, 'host', 'e2e2').refused).toBeUndefined(); // a pass
	});
	it('can be resigned while choosing', () => {
		const { table } = say(begun('janggi'), 'host', { type: 'resign', round: 0 });
		expect(table.result).toEqual({ winner: 'black', reason: 'resigned' });
		expect(choosing(table)).toBeNull();
	});
});

describe('time', () => {
	it('starts once both have moved, and adds the bonus', () => {
		let table = playAll(begun('chess', '5+3'), 'e2e4 e7e5', 20 * minute);
		expect(timeLeft(table.clock!, 'white', 20 * minute)).toBe(5 * minute);
		expect(dueAt(table)).toBe(25 * minute);
		table = move(table, 'host', 'g1f3', 21 * minute).table;
		expect(timeLeft(table.clock!, 'white', 21 * minute)).toBe(4 * minute + 3000);
	});
	it('a move that comes too late loses, and so does no move at all', () => {
		const table = playAll(begun('chess', '5+3'), 'e2e4 e7e5');
		const lost = { winner: 'black', reason: 'time' };
		expect(move(table, 'host', 'g1f3', 5 * minute)).toMatchObject({ refused: 'not-now', table: { result: lost, moves: ['e2e4', 'e7e5'] } });
		expect(settle(table, 5 * minute - 1)).toBe(table);
		expect(settle(table, 5 * minute).result).toEqual(lost);
	});
	it('the other clock starts when the move is sent on', () => {
		const table = sentAt(playAll(begun('chess', '5+3'), 'e2e4 e7e5', 1000), 1400);
		expect(timeLeft(table.clock!, 'white', 1400)).toBe(5 * minute);
		expect(sentAt(begun(), 5)).toEqual(begun());
	});
	it('stops when the game ends', () => {
		const table = say(playAll(begun('chess', '5+3'), 'e2e4 e7e5'), 'guest', { type: 'resign', round: 0 }, minute).table;
		expect(timeLeft(table.clock!, 'white', 9 * minute)).toBe(4 * minute);
		expect(dueAt(table)).toBe(minute + keptFinished);
	});
	it('games are deleted 14 days after the last move, or 7 after they end', () => {
		const table = move(begun(), 'host', 'e2e4', minute).table;
		expect(dueAt(table)).toBe(minute + keptUnfinished);
		expect(deletedAt(begun('chess', '5+3'))).toBe(keptUnfinished);
		expect(deletedAt(say(table, 'host', { type: 'resign', round: 0 }, minute).table)).toBe(minute + keptFinished);
	});
});

describe('playing again', () => {
	const over = () => say(begun('chess', '5+3'), 'host', { type: 'resign', round: 0 }).table;
	const again = (table: Table, seat: Seat, variant: VariantId) => say(table, seat, { type: 'again', round: table.round, variant });

	it('needs both, and swaps sides', () => {
		const offered = again(over(), 'host', 'chess').table;
		expect(viewFor(offered, 'guest', true, 0).offer).toEqual({ by: 'them', variant: 'chess' });
		expect(again(offered, 'host', 'chess').table).toBe(offered);
		const next = again(offered, 'guest', 'chess').table;
		expect(next).toMatchObject({ round: 1, hostSide: 'black', moves: [], result: null, offer: null });
		expect(viewFor(next, 'guest', true, 0).you).toBe('white');
		expect(timeLeft(next.clock!, 'white', 0)).toBe(5 * minute);
		expect(move(next, 'guest', 'e2e4').refused).toBeUndefined();
	});
	it('a different variant replaces the offer, and janggi starts with the setup', () => {
		const offered = again(over(), 'host', 'chess').table;
		const changed = again(offered, 'guest', 'janggi').table;
		expect(changed.offer).toEqual({ by: 'guest', variant: 'janggi' });
		const next = again(changed, 'host', 'janggi').table;
		expect(next.variant).toBe('janggi');
		expect(choosing(next)).toBe('black');
	});
	it('cannot be asked during a game', () => {
		expect(again(begun(), 'host', 'chess').refused).toBe('not-now');
	});
});

describe('messages', () => {
	it('ids and secrets are long, random and safe in an address', () => {
		expect(isGameId(randomText(16))).toBe(true);
		expect(isSecret(randomText(32))).toBe(true);
		expect(new Set(Array.from({ length: 200 }, () => randomText(16))).size).toBe(200);
		expect(isGameId('game')).toBe(false);
	});
	it('reads what the page sends, and drops anything extra', () => {
		expect(readAsk('{"type":"move","round":0,"n":3,"uci":"e2e4","extra":1}')).toEqual({ type: 'move', round: 0, n: 3, uci: 'e2e4' });
		expect(readAsk('{"type":"setup","round":1,"swaps":{"a":true,"i":false}}')).toEqual({ type: 'setup', round: 1, swaps: { a: true, i: false } });
		expect(readNewGame(JSON.stringify({ variant: 'shogi', time: 'none', side: 'black', secret: host }))?.variant).toBe('shogi');
		expect(readSecret(JSON.stringify({ secret: host }))).toBe(host);
	});
	it.each([
		'', 'null', '[]', '3', '{"type":"move"}', '{"type":"move","round":0,"n":-1,"uci":"e2e4"}', '{"type":"move","round":0,"n":0,"uci":"much too long"}',
		'{"type":"again","round":0,"variant":"checkers"}', '{"type":"setup","round":0,"swaps":null}', `{"type":"resign","round":0,"x":"${'x'.repeat(600)}"}`
	])('refuses %s', (text) => {
		expect(readAsk(text)).toBeNull();
		expect(readNewGame(text)).toBeNull();
		expect(readSecret(text)).toBeNull();
	});
	it('refuses a game with a part missing or wrong', () => {
		const good = { variant: 'chess', time: '5+3', side: 'white', secret: host };
		for (const wrong of [{ variant: 'x' }, { time: '1+0' }, { side: 'random' }, { secret: 'short' }]) expect(readNewGame(JSON.stringify({ ...good, ...wrong }))).toBeNull();
	});
});

describe('a game in a night or a match', () => {
	const details: EventGame = {
		event: { kind: 'match', id: 'final' },
		variant: 'chess',
		clock: { minutes: { white: 5, black: 4 }, bonusSeconds: 0 },
		drawWins: 'black',
		seats: { white: { person: { id: 'w', name: 'Tom', account: null }, secret: host }, black: { person: { id: 'b', name: '王明', account: null }, secret: guest } }
	};
	const made = (more: Partial<EventGame> = {}) => newEventTable({ ...details, ...more }, 'the-game', 0);
	const over = () => say(made(), 'guest', { type: 'resign', round: 0 }, 1000).table;

	it('begins with both seats taken, and each side’s own time', () => {
		expect(look(made())).toEqual({ state: 'full' });
		expect(viewFor(made(), 'guest', true, 0)).toMatchObject({ you: 'black', waiting: false, time: null, clock: { left: { white: 5 * minute, black: 4 * minute } }, event: 'match', names: { white: 'Tom', black: '王明' }, drawWins: 'black' });
	});
	it('knows who it is waiting for while no clock is going down', () => {
		expect(idleSide(made())).toBe('white');
		const one = move(made(), 'host', 'e2e4').table;
		expect(idleSide(one)).toBe('black');
		expect(idleSide(move(one, 'guest', 'e7e5').table)).toBeNull();
		expect(idleSide(over())).toBeNull();
		expect(idleSide(made({ start: '7k/8/8/6Q1/8/8/8/K7 b - - 0 1' }))).toBe('black');
		const janggi = made({ variant: 'janggi' });
		expect(idleSide(janggi)).toBe('black'); // chooses the setup first
		const ready = { type: 'setup', round: 0, swaps: { a: false, i: false } } as const;
		const chosen = say(janggi, 'guest', ready).table;
		expect(idleSide(chosen)).toBe('white');
		expect(idleSide(say(chosen, 'host', ready).table)).toBe('white');
	});
	it('says nothing until it ends, then says it until someone hears', () => {
		expect(reportOf(made())).toBeNull();
		const ended = over();
		expect(reportOf(ended)).toMatchObject({ game: 'the-game', event: details.event, winner: 'white', record: { from: 'match', moves: [] } });
		expect(dueAt(ended)).toBe(1000 + 10_000);
		const later = notHeard(ended, 11_000);
		expect(reportOf(later)).toEqual(reportOf(ended));
		expect(dueAt(later)).toBe(11_000 + minute);
		const done = heard(later);
		expect(reportOf(done)).toBeNull();
		expect(dueAt(done)).toBe(deletedAt(done));
	});
	it('tries every hour in the end, until the game is deleted', () => {
		let table = over();
		for (let n = 0; n < 9; n++) table = notHeard(table, 0);
		expect(dueAt(table)).toBe(60 * minute);
		expect(dueAt(notHeard(table, deletedAt(table) - 1))).toBe(deletedAt(table));
	});
	it('can’t be played again by the players', () => expect(say(over(), 'host', { type: 'again', round: 0, variant: 'chess' }).refused).toBe('not-now'));
	it('draw odds only matter in a draw', () => {
		const drawn = playAll(made({ clock: null, start: '7k/8/8/6Q1/8/8/8/K7 w - - 0 1' }), 'g5g6');
		expect(reportOf(drawn)).toMatchObject({ result: { winner: null }, winner: 'black', record: { result: { winner: null } } });
		expect(reportOf({ ...drawn, drawWins: undefined })!.winner).toBeNull();
		expect(reportOf(over())!.winner).toBe('white');
	});
	it('a move limit makes it a draw, unless the last move gives check', () => {
		const at = (moveLimit: number, moves: string) => playAll(made({ clock: null, moveLimit }), moves).result;
		const moves = 'e2e4 e7e5 d1h5 b8c6 h5f7';
		expect(at(4, 'e2e4 e7e5 d1h5')).toBeNull();
		expect(at(4, 'e2e4 e7e5 d1h5 b8c6')).toEqual({ winner: null, reason: 'too-long' });
		expect(at(5, moves)).toBeNull(); // check
		expect(at(5, `${moves} e8f7`)).toBeNull();
		expect(at(5, `${moves} e8f7 a2a3`)).toEqual({ winner: null, reason: 'too-long' });
		expect(at(7, 'e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7')).toEqual({ winner: 'white', reason: 'checkmate' });
		const drawn = playAll(made({ clock: null, moveLimit: 2 }), 'e2e4 e7e5');
		expect(reportOf(drawn)).toMatchObject({ result: { winner: null, reason: 'too-long' }, winner: 'black' }); // draw odds
		expect(reportOf({ ...drawn, drawWins: undefined })!.winner).toBeNull();
	});
	it('in janggi the players choose their setup, unless it has a position of its own', () => {
		expect(choosing(made({ variant: 'janggi' }))).toBe('black');
		const start = startOf(made({ variant: 'janggi' }))!;
		expect(choosing(made({ variant: 'janggi', start }))).toBeNull();
		expect(startOf(made({ variant: 'janggi', start }))).toBe(start);
	});
	it('a challenge game has none of this', () => {
		const ended = say(begun(), 'host', { type: 'resign', round: 0 }).table;
		expect(reportOf(ended)).toBeNull();
		expect(ended).not.toHaveProperty('unsent');
		expect(Object.keys(viewFor(ended, 'host', true, 0))).not.toEqual(expect.arrayContaining(['event']));
	});
});
