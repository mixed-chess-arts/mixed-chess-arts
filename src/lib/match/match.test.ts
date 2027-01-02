import { describe, expect, it } from 'vitest';
import type { Seat } from '#lib/challenge/protocol.ts';
import { keptFinished, keptUnfinished } from '#lib/challenge/table.ts';
import type { GameRecord } from '#lib/games/record.ts';
import { variantIds, type Result, type Side, type VariantId } from '#lib/rules/types.ts';
import {
	ask, banning, began, boutNumber, claim, deletedAt, dueAt, gameFor, gameOver, isDue, join, left, look, newMatch, otherSeat, picking, scoreOf, seatOf, settle, stageOf, viewFor,
	type Chance, type Match
} from './match.ts';
import { readEntry, readMatchAsk, readNewMatch, type MatchAsk } from './protocol.ts';
import { abandonedAfter, breaks, claimAfter, formatIds, formats, type Format } from './settings.ts';

const person = (name: string) => ({ id: name, name, account: null });
const heads: Chance = () => 0; // the host
const tails: Chance = () => 1;
const secret = 'A'.repeat(43);
const seats = ['host', 'guest'] as const;

type Wish = Exclude<MatchAsk, { type: 'there' | 'claim' }>;
/** Without the numbers, which the test fills in. */
type Short = { type: 'ban' | 'pick'; variant: VariantId } | { type: 'ready' | 'again' };
const tell = (match: Match, seat: Seat, wish: Short, toss = heads, now = 0) => ask(match, seat, { match: match.match, bout: boutNumber(match), ...wish } as Wish, toss, now);

/** Asks, and fails the test if it is refused. */
function does(match: Match, seat: Seat, wish: Short, toss = heads, now = 0): Match {
	const outcome = tell(match, seat, wish, toss, now);
	expect(outcome.refused, `${seat} ${JSON.stringify(wish)}`).toBeUndefined();
	return outcome.match;
}

const made = (format: Format = 'normal') => newMatch(format, person('Tom'), 'h', 0);
const joined = (format: Format = 'normal', toss = heads) => join(made(format), person('Ana'), 'g', toss, 0)!;
/** Bans these in turn. A normal match is left with xiangqi, janggi and shogi, and a championship with chess and chaturanga too. */
function banned(format: Format = 'normal', toss = heads, variants: VariantId[] = ['atomic', 'antichess', 'chess', 'chaturanga']) {
	let match = joined(format, toss);
	for (const variant of variants.slice(0, 2 * formats[format].bans)) match = does(match, banning(match)!, { type: 'ban', variant });
	return match;
}
const pick = (match: Match, variant: VariantId) => does(match, picking(match)!, { type: 'pick', variant });
/** Round 1 is about to begin: the guest picked xiangqi, and the host plays White. */
const usual = (format: Format = 'normal') => pick(banned(format), 'xiangqi');

let games = 0;
const start = (match: Match) => began(match, `game-${++games}`, 0);
function report(match: Match, winner: Seat | null) {
	const round = match.rounds.at(-1)!;
	const bout = round.bouts.at(-1)!;
	const side: Side | null = winner && (bout.white === winner ? 'white' : 'black');
	const result: Result = { winner: side, reason: side ? 'checkmate' : 'repetition' };
	const player = { kind: 'person' } as const;
	const record: GameRecord = { variant: round.variant, moves: [], result, players: { white: player, black: player }, from: 'match' };
	return { game: bout.game!, result, winner: side, record };
}
/** Plays one game after another. Picks the first variant left when one has to be picked. */
function play(match: Match, winners: (Seat | null)[], toss = heads): Match {
	for (const winner of winners) {
		if (picking(match)) match = pick(match, left(match)[0]);
		const going = start(match);
		match = gameOver(going, report(going, winner), toss, 0);
	}
	return match;
}
const last = (match: Match) => match.rounds.at(-1)!;
const won = (winner: Seat) => ({ winner, how: 'won' });

it('the numbers of each kind of match fit together', () => {
	for (const { bans, wins } of Object.values(formats)) expect(variantIds.length - 2 * bans).toBe(2 * wins - 1);
});

describe('joining', () => {
	it('one person waits, and the link gives only their name and the kind of match', () => {
		expect(stageOf(made())).toBe('waiting');
		expect(look(made('championship'))).toEqual({ state: 'open', host: 'Tom', format: 'championship' });
		expect(look(joined())).toEqual({ state: 'full' });
	});
	it('the coin is tossed when the second person joins', () => {
		expect(made().toss).toBeNull();
		expect([joined('normal', heads).toss, joined('normal', tails).toss]).toEqual(['host', 'guest']);
	});
	it('a third person gets no seat, and joining twice changes nothing', () => {
		const match = joined();
		expect(join(match, person('Eve'), 'e', heads, 0)).toBeNull();
		expect(join(match, person('Other'), 'g', tails, 9)).toBe(match);
		expect(join(match, person('Other'), 'h', tails, 9)).toBe(match);
		expect([seatOf(match, 'h'), seatOf(match, 'g'), seatOf(match, 'e')]).toEqual(['host', 'guest', null]);
	});
});

describe('bans', () => {
	it('the players take turns: two each, or one each in a championship', () => {
		for (const [format, toss] of [['normal', heads], ['normal', tails], ['championship', heads], ['championship', tails]] as const) {
			let match = joined(format, toss);
			const order: Seat[] = [];
			while (stageOf(match) === 'ban') {
				const seat = banning(match)!;
				expect(tell(match, otherSeat(seat), { type: 'ban', variant: left(match)[0] }).refused).toBe('not-your-turn');
				order.push(seat);
				match = does(match, seat, { type: 'ban', variant: left(match)[0] });
			}
			const first = match.toss!;
			expect(order).toEqual(format === 'normal' ? [first, otherSeat(first), first, otherSeat(first)] : [first, otherSeat(first)]);
			expect(left(match)).toHaveLength(format === 'normal' ? 3 : 5);
			expect(stageOf(match)).toBe('pick');
			expect(tell(match, first, { type: 'ban', variant: left(match)[0] }).refused).toBe('not-now');
		}
	});
	it('any of the seven, and not one that is gone', () => {
		for (const variant of variantIds) expect(tell(joined(), 'host', { type: 'ban', variant }).refused, variant).toBeUndefined();
		expect(tell(does(joined(), 'host', { type: 'ban', variant: 'shogi' }), 'guest', { type: 'ban', variant: 'shogi' }).refused).toBe('illegal');
	});
	it('a ban sent twice counts once', () => {
		const one = does(joined(), 'host', { type: 'ban', variant: 'shogi' });
		expect(tell(one, 'host', { type: 'ban', variant: 'shogi' })).toEqual({ match: one });
	});
});

describe('picks', () => {
	it('whoever banned second picks round 1, and the other player moves first', () => {
		for (const toss of [heads, tails]) {
			const match = banned('normal', toss);
			const second = otherSeat(match.toss!);
			expect(picking(match)).toBe(second);
			expect(tell(match, match.toss!, { type: 'pick', variant: 'shogi' }).refused).toBe('not-your-turn');
			expect(last(pick(match, 'shogi'))).toMatchObject({ variant: 'shogi', pickedBy: second, bouts: [{ kind: 'full', white: match.toss, tossed: false }] });
		}
	});
	it('then the loser picks, and moves first', () => {
		for (const winner of seats) {
			const match = play(usual(), [winner]);
			const loser = otherSeat(winner);
			expect(picking(match)).toBe(loser);
			expect(tell(match, winner, { type: 'pick', variant: 'shogi' }).refused).toBe('not-your-turn');
			expect(last(pick(match, 'shogi'))).toMatchObject({ pickedBy: loser, bouts: [{ white: loser }] });
		}
	});
	it('after a draw, whoever picked picks again', () => {
		const one = play(usual('championship'), [null]);
		expect(picking(one)).toBe('guest');
		const two = play(one, ['guest']);
		expect(picking(two)).toBe('host');
		const three = play(two, [null]);
		expect(picking(three)).toBe('host');
		expect(last(pick(three, left(three)[0])).bouts[0].white).toBe('host');
	});
	it('only a variant nobody has banned or played', () => {
		const match = play(usual(), ['host']);
		for (const variant of variantIds) expect(tell(match, 'guest', { type: 'pick', variant }).refused, variant).toBe(variant === 'janggi' || variant === 'shogi' ? undefined : 'illegal');
	});
	it('the last variant needs no picking', () => {
		const match = play(usual(), ['host', 'guest']);
		expect(stageOf(match)).toBe('corner');
		expect(last(match)).toMatchObject({ variant: left({ bans: match.bans, rounds: match.rounds.slice(0, 2) })[0], pickedBy: 'host', bouts: [{ white: 'host' }] });
	});
	it('not early, not twice, and not from a late message', () => {
		expect(tell(joined(), 'host', { type: 'pick', variant: 'shogi' }).refused).toBe('not-now');
		expect(tell(usual(), 'guest', { type: 'pick', variant: 'shogi' }).refused).toBe('not-now');
		expect(ask(usual(), 'guest', { type: 'pick', match: 0, bout: 0, variant: 'shogi' }, heads, 0).refused).toBe('old');
	});
});

describe('the break before a game', () => {
	it('ends when both are ready, or after five minutes', () => {
		const match = does(usual(), 'guest', { type: 'ready' });
		expect(does(match, 'guest', { type: 'ready' })).toBe(match);
		expect([isDue(match, breaks.full - 1), isDue(match, breaks.full)]).toEqual([false, true]);
		expect(isDue(does(match, 'host', { type: 'ready' }), 1)).toBe(true);
		expect(dueAt(match)).toBe(breaks.full);
	});
	it('gives the game room 10 minutes plus 5 seconds, and the right seats', () => {
		expect(gameFor(usual(), 'm')).toEqual({
			event: { kind: 'match', id: 'm' },
			variant: 'xiangqi',
			clock: { minutes: 10, bonusSeconds: 5 },
			seats: { white: { person: person('Tom'), secret: 'h' }, black: { person: person('Ana'), secret: 'g' } }
		});
	});
	it('limits only shogi to 500 moves', () => {
		expect(gameFor(pick(banned(), 'shogi'), 'm')).toMatchObject({ variant: 'shogi', moveLimit: 500 });
		expect(gameFor(usual(), 'm')).not.toHaveProperty('moveLimit');
	});
	it('a message about an earlier game does nothing', () => {
		const match = play(usual(), ['guest']);
		expect(ask(match, 'host', { type: 'ready', match: 0, bout: 0 }, heads, 0)).toEqual({ match, refused: 'old' });
	});
});

describe('winning', () => {
	const ends = (format: Format, winners: (Seat | null)[], winner: Seat) => {
		expect(play(usual(format), winners.slice(0, -1)).ended, `${winners} too soon`).toBeNull();
		expect(play(usual(format), winners).ended, `${winners}`).toEqual(won(winner));
	};
	it('first to two, or first to three in a championship', () => {
		ends('normal', ['host', 'host'], 'host');
		ends('normal', ['host', 'guest', 'guest'], 'guest');
		ends('championship', ['guest', 'guest', 'guest'], 'guest');
		ends('championship', ['host', 'guest', 'guest', 'host', 'host'], 'host');
	});
	it('a draw gives nobody a point, and whoever is ahead at the end wins', () => {
		const match = play(usual(), [null]);
		expect([scoreOf(match), last(match).winner]).toEqual([{ host: 0, guest: 0 }, null]);
		ends('normal', ['host', null, null], 'host');
		ends('normal', [null, null, 'guest'], 'guest');
		ends('championship', [null, 'host', null, 'guest', 'host'], 'host');
	});
	it('ends as soon as the other player can’t catch up', () => {
		ends('championship', ['host', 'host', null, null], 'host');
		expect(play(usual('championship'), ['host', 'host', null]).ended).toBeNull();
	});
});

describe('the tie-break', () => {
	const levels: (Seat | null)[][] = [[null, null, null], [null, 'host', 'guest'], ['host', null, 'guest'], ['guest', 'host', null]];
	it('plays the last variant again at 3+2, with sides swapped', () => {
		for (const winners of levels) {
			const match = play(usual(), winners);
			expect(match.ended).toBeNull();
			expect(match.rounds).toHaveLength(4);
			const [before, tie] = match.rounds.slice(-2);
			expect(tie).toMatchObject({ variant: before.variant, pickedBy: null, bouts: [{ kind: 'replay', white: otherSeat(before.bouts[0].white), tossed: false }] });
			expect(gameFor(match, 'm')).toMatchObject({ clock: { minutes: 3, bonusSeconds: 2 } });
			expect(gameFor(match, 'm')).not.toHaveProperty('drawWins');
			expect(match.corner!.until).toBe(breaks.replay);
			for (const winner of seats) expect(play(match, [winner]).ended).toEqual(won(winner));
		}
		expect(play(usual('championship'), ['host', 'guest', null, 'host', 'guest']).rounds).toHaveLength(6);
	});
	it('then one last game: White has 5 minutes and must win, Black has 4', () => {
		for (const [toss, white] of [[heads, 'host'], [tails, 'guest']] as const) {
			const match = play(usual(), [null, null, null, null], toss);
			expect(last(match).bouts).toMatchObject([{ kind: 'replay', winner: null }, { kind: 'last', white, tossed: true }]);
			expect(gameFor(match, 'm')).toMatchObject({ clock: { minutes: { white: 5, black: 4 } }, drawWins: 'black' });
			expect(play(match, [white]).ended).toEqual(won(white));
		}
	});
	it('a draw in the last game wins the match for Black, and every record still says draw', () => {
		const match = play(usual(), [null, null, null, null, null]);
		expect(match.ended).toEqual(won('guest'));
		expect(scoreOf(match)).toEqual({ host: 0, guest: 1 });
		for (const { bouts } of match.rounds) for (const { result, record } of bouts) expect([result!.winner, record!.result!.winner]).toEqual([null, null]);
	});
});

it('a result that comes twice, or from another game, changes nothing', () => {
	const going = start(usual());
	const first = report(going, 'host');
	const match = gameOver(going, first, heads, 0);
	expect(gameOver(match, first, heads, 0)).toBe(match);
	expect(gameOver(going, { ...first, game: 'other' }, heads, 0)).toBe(going);
	const next = start(pick(match, 'shogi'));
	expect(gameOver(next, first, heads, 0)).toBe(next);
});

describe('dropping out', () => {
	const gone = { since: 0, idle: null };
	const claims = (match: Match, seat: Seat, away = gone as Parameters<typeof claim>[3], now = claimAfter) => claim(match, seat, { match: match.match }, away, now);

	it('while banning or picking: only if it is their turn', () => {
		for (const [match, turn] of [[joined(), 'host'], [banned(), 'guest'], [play(usual(), ['guest']), 'host']] as const) {
			expect(claims(match, otherSeat(turn)).match.ended).toEqual({ winner: otherSeat(turn), how: 'claimed' });
			expect(claims(match, turn).refused).toBe('not-now');
		}
	});
	it('in a break: never, because the next game begins by itself', () => {
		for (const seat of seats) expect(claims(usual(), seat).refused).toBe('not-now');
	});
	it('in a game: only if no clock is going down and it is waiting for them', () => {
		const going = start(usual()); // the host plays White
		expect(claims(going, 'guest', { since: 0, idle: 'white' }).match.ended).toEqual({ winner: 'guest', how: 'claimed' });
		expect(claims(going, 'guest', { since: 0, idle: 'black' }).refused).toBe('not-now');
		expect(claims(going, 'host', { since: 0, idle: 'black' }).match.ended).toEqual({ winner: 'host', how: 'claimed' });
		expect(claims(going, 'host', { since: 0, idle: null }).refused).toBe('not-now');
	});
	it('not before five minutes, not while they are there, and not before or after the match', () => {
		expect(claims(joined(), 'guest', gone, claimAfter - 1).refused).toBe('not-now');
		expect(claims(joined(), 'guest', { since: null, idle: null }).refused).toBe('not-now');
		expect(claims(made(), 'host').refused).toBe('not-now');
		expect(claims(claims(joined(), 'guest').match, 'host').refused).toBe('not-now');
		expect(claim(joined(), 'guest', { match: 1 }, gone, claimAfter).refused).toBe('old');
	});
	it('a result that arrives after the match was claimed changes nothing', () => {
		const going = start(usual());
		const over = claims(going, 'guest', { since: 0, idle: 'white' }).match;
		expect(gameOver(over, report(going, 'host'), heads, 9)).toBe(over);
	});
	it('ends with no result 24 hours after anything happened, in every stage but waiting', () => {
		for (const match of [joined(), banned(), usual(), start(usual()), play(usual(), ['host'])]) {
			expect(settle(match, abandonedAfter - 1)).toBe(match);
			expect(settle(match, abandonedAfter).ended, stageOf(match)).toEqual({ winner: null, how: 'abandoned' });
			expect(dueAt(match)).toBeLessThanOrEqual(abandonedAfter);
		}
		expect(settle(made(), abandonedAfter * 3)).toEqual(made());
		const over = play(usual(), ['host', 'host']);
		expect(settle(over, abandonedAfter * 3)).toBe(over);
	});
	it('is deleted like any other game', () => {
		expect([deletedAt(made()), dueAt(made())]).toEqual([keptUnfinished, keptUnfinished]);
		expect(dueAt(play(usual(), ['host', 'host']))).toBe(keptFinished);
	});
});

describe('a rematch', () => {
	it('needs both, keeps the kind of match, and starts again from a new toss', () => {
		const offered = does(play(usual('championship'), ['host', 'host', 'host']), 'guest', { type: 'again' });
		expect(stageOf(offered)).toBe('over');
		expect(does(offered, 'guest', { type: 'again' })).toBe(offered);
		const match = does(offered, 'host', { type: 'again' }, tails);
		expect(match).toMatchObject({ match: 1, format: 'championship', toss: 'guest', rounds: [], bans: { host: [], guest: [] }, ended: null, offer: null, people: { host: { name: 'Tom' } } });
		expect(stageOf(match)).toBe('ban');
		expect(ask(match, 'guest', { type: 'ban', match: 0, variant: 'atomic' }, heads, 0).refused).toBe('old');
	});
	it('only after the match', () => expect(tell(usual(), 'host', { type: 'again' }).refused).toBe('not-now'));
});

describe('messages', () => {
	it('no view ever has a secret or an id in it', () => {
		const match = { ...usual(), secrets: { host: 'SECRET-H', guest: 'SECRET-G' }, people: { host: { ...person('Tom'), id: 'ID-H' }, guest: { ...person('Ana'), id: 'ID-G' } } };
		for (const seat of seats) expect(JSON.stringify(viewFor(match, seat, { connected: true, awaySince: null }, 0))).not.toMatch(/SECRET|ID-/);
	});
	it('reads good ones, and nothing else', () => {
		const good: MatchAsk[] = [
			{ type: 'ban', match: 0, variant: 'atomic' }, { type: 'pick', match: 0, bout: 0, variant: 'atomic' }, { type: 'ready', match: 0, bout: 1 },
			{ type: 'claim', match: 0 }, { type: 'again', match: 3 }, { type: 'there' }
		];
		for (const each of good) expect(readMatchAsk(JSON.stringify({ ...each, extra: 1 }))).toEqual(each);
		for (const bad of ['', 'null', '[]', '{"type":"ban","match":0}', '{"type":"ban","match":0,"variant":"toString"}', '{"type":"ready","match":0}', '{"type":"claim","match":-1}', '{"type":"pick","match":0,"variant":"atomic"}', '{"type":"pick","match":0,"bout":0}']) {
			expect(readMatchAsk(bad), bad).toBeNull();
		}
	});
	it('cleans a name, and refuses a bad one or a kind of match there isn’t', () => {
		expect(readEntry(JSON.stringify({ name: '  Tom\u202E  Ward ', secret }))).toEqual({ name: 'Tom Ward', secret });
		for (const name of ['', 'T', 5, 'x'.repeat(21), undefined]) expect(readEntry(JSON.stringify({ name, secret }))).toBeNull();
		for (const format of formatIds) expect(readNewMatch(JSON.stringify({ name: 'Tom', secret, format }))).toEqual({ name: 'Tom', secret, format });
		for (const format of [undefined, 'toString', 3]) expect(readNewMatch(JSON.stringify({ name: 'Tom', secret, format }))).toBeNull();
	});
});

it('3,000 random matches all end properly', () => {
	let seed = 7;
	const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
	const any = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
	const chance: Chance = (outcomes) => Math.floor(random() * outcomes);
	const seen = new Set<string>();
	for (let n = 0; n < 3000; n++) {
		const format = any(formatIds);
		const { bans, wins } = formats[format];
		let match = joined(format, chance);
		for (let steps = 0; stageOf(match) !== 'over'; steps++) {
			// Most wishes are refused, so this is high. A stuck match would still reach it. Calling `expect` at each step is slow.
			if (steps > 5000) throw new Error(`Stuck: ${JSON.stringify(match)}`);
			const stage = stageOf(match);
			if (stage === 'playing') match = gameOver(match, report(match, any(['host', 'guest', null, null])), chance, 0);
			else if (stage === 'corner' && isDue(match, 0)) match = start(match);
			else match = tell(match, any(seats), any<Short>([{ type: 'ban', variant: any(variantIds) }, { type: 'pick', variant: any(variantIds) }, { type: 'ready' }, { type: 'again' }]), chance).match;
		}
		const winner = match.ended!.winner!;
		const score = scoreOf(match);
		const rounds = match.rounds.filter(({ pickedBy }) => pickedBy);
		const tie = match.rounds.slice(rounds.length);
		const used = [...match.bans.host, ...match.bans.guest, ...rounds.map(({ variant }) => variant)];
		expect([match.bans.host.length, match.bans.guest.length]).toEqual([bans, bans]);
		expect(new Set(used).size).toBe(used.length);
		expect(score[winner]).toBeGreaterThan(score[otherSeat(winner)]);
		expect(score[winner]).toBeLessThanOrEqual(wins);
		for (const [index, { pickedBy, bouts }] of rounds.entries()) {
			const before = rounds[index - 1];
			expect(pickedBy).toBe(!before ? otherSeat(match.toss!) : before.winner ? otherSeat(before.winner) : before.pickedBy);
			expect(bouts.map(({ kind, white }) => [kind, white])).toEqual([['full', before ? pickedBy : match.toss]]);
		}
		expect(tie.length).toBeLessThanOrEqual(1);
		if (tie.length) {
			const level = scoreOf({ rounds });
			expect(level.host).toBe(level.guest);
			expect(rounds).toHaveLength(2 * wins - 1);
			expect(tie[0]).toMatchObject({ variant: rounds.at(-1)!.variant, winner });
		}
		seen.add(`${format}, ${rounds.length} rounds${tie.length ? `, ${tie[0].bouts.at(-1)!.kind}` : ''}`);
	}
	expect([...seen].sort()).toEqual([
		'championship, 3 rounds', 'championship, 4 rounds', 'championship, 5 rounds', 'championship, 5 rounds, last', 'championship, 5 rounds, replay',
		'normal, 2 rounds', 'normal, 3 rounds', 'normal, 3 rounds, last', 'normal, 3 rounds, replay'
	]);
}, 30_000);
