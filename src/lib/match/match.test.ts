import { describe, expect, it } from 'vitest';
import type { Seat } from '#lib/challenge/protocol.ts';
import { keptFinished, keptUnfinished } from '#lib/challenge/table.ts';
import type { GameRecord } from '#lib/games/record.ts';
import { otherSide, variantIds, type Result, type Side, type VariantId } from '#lib/rules/types.ts';
import {
	ask, banning, began, boutNumber, claim, claimable, dueAt, deletedAt, gameFor, gameOver, isDue, join, look, newMatch, open, otherSeat, pickable, scoreOf, seatOf, settle, settleSides, stageOf,
	viewFor, type Chance, type Match
} from './match.ts';
import { readEntry, readMatchAsk, type MatchAsk } from './protocol.ts';
import { abandonedAfter, breaks, claimAfter, decider } from './settings.ts';

const person = (name: string) => ({ id: name, name, account: null });
const heads: Chance = () => 0; // the host
const tails: Chance = () => 1;
const secret = 'A'.repeat(43);

type Wish = Exclude<MatchAsk, { type: 'there' | 'claim' }>;
/** Without the numbers, which the test fills in. */
type Short = { type: 'ban'; variant: VariantId } | { type: 'pick'; pick: VariantId; reserve: VariantId } | { type: 'side'; side: Side } | { type: 'ready' } | { type: 'again' };
const full = (match: Match, wish: Short) => ({ match: match.match, bout: boutNumber(match), ...wish }) as Wish;
const tell = (match: Match, seat: Seat, wish: Short, toss = heads, now = 0) => ask(match, seat, full(match, wish), toss, now);

/** Asks, and fails the test if it is refused. */
function does(match: Match, seat: Seat, wish: Short, toss = heads, now = 0): Match {
	const outcome = tell(match, seat, wish, toss, now);
	expect(outcome.refused, `${seat} ${JSON.stringify(wish)}`).toBeUndefined();
	return outcome.match;
}

const made = () => newMatch(person('Tom'), 'h', 0);
const joined = (toss = heads) => join(made(), person('Ana'), 'g', toss, 0)!;
/** The host wins the toss and bans atomic, and the guest bans chess. */
const banned = (toss = heads) => {
	const match = joined(toss);
	const first = match.toss!;
	return does(does(match, first, { type: 'ban', variant: 'atomic' }), otherSeat(first), { type: 'ban', variant: 'chess' });
};
function picked(host: [VariantId, VariantId], guest: [VariantId, VariantId], toss = heads) {
	const one = does(banned(toss), 'host', { type: 'pick', pick: host[0], reserve: host[1] }, toss);
	return does(one, 'guest', { type: 'pick', pick: guest[0], reserve: guest[1] }, toss);
}
const usual = (toss = heads) => picked(['xiangqi', 'janggi'], ['shogi', 'xiangqi'], toss);

let games = 0;
const start = (match: Match, toss = heads) => began(settleSides(match, toss), `game-${++games}`, 0);

function report(match: Match, winner: Seat | null, drawWins = false) {
	const round = match.rounds.at(-1)!;
	const bout = round.bouts.at(-1)!;
	const side: Side | null = winner && (bout.white === winner ? 'white' : 'black');
	const result: Result = drawWins ? { winner: null, reason: 'repetition' } : { winner: side, reason: side ? 'checkmate' : 'repetition' };
	const player = { kind: 'person' } as const;
	const record: GameRecord = { variant: round.variant, moves: [], result, players: { white: player, black: player }, from: 'match' };
	return { game: bout.game!, result, winner: side, record };
}
/** Plays the next game. */
const play = (match: Match, winner: Seat | null, toss = heads) => {
	const going = start(match, toss);
	return gameOver(going, report(going, winner), toss, 0);
};
const last = (match: Match) => match.rounds.at(-1)!;

describe('joining', () => {
	it('one person waits, and the link gives only their name', () => {
		expect(stageOf(made())).toBe('waiting');
		expect(look(made())).toEqual({ state: 'open', host: 'Tom' });
		expect(look(joined())).toEqual({ state: 'full' });
	});
	it('the coin is tossed when the second person joins', () => {
		expect(made().toss).toBeNull();
		expect(joined(heads).toss).toBe('host');
		expect(joined(tails).toss).toBe('guest');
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
	it('whoever won the toss bans first, then the other', () => {
		for (const toss of [heads, tails]) {
			const match = joined(toss);
			const first = match.toss!;
			expect(banning(match)).toBe(first);
			expect(tell(match, otherSeat(first), { type: 'ban', variant: 'atomic' }).refused).toBe('not-your-turn');
			const next = does(match, first, { type: 'ban', variant: 'atomic' });
			expect(banning(next)).toBe(otherSeat(first));
			expect(tell(next, first, { type: 'ban', variant: 'chess' }).refused).toBe('not-your-turn');
		}
	});
	it('any of the seven, and not the same one twice', () => {
		for (const variant of variantIds) expect(tell(joined(), 'host', { type: 'ban', variant }).refused, variant).toBeUndefined();
		const one = does(joined(), 'host', { type: 'ban', variant: 'shogi' });
		expect(tell(one, 'guest', { type: 'ban', variant: 'shogi' }).refused).toBe('illegal');
	});
	it('five are left, and all but chaturanga can be picked', () => {
		expect(open(banned())).toEqual(['antichess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'].sort((a, b) => variantIds.indexOf(a as VariantId) - variantIds.indexOf(b as VariantId)));
		expect(pickable(banned())).toEqual(['antichess', 'xiangqi', 'janggi', 'shogi']);
		expect(stageOf(banned())).toBe('pick');
		for (const [pick, reserve] of [['chaturanga', 'shogi'], ['shogi', 'chaturanga']] as const) expect(tell(banned(), 'host', { type: 'pick', pick, reserve }).refused).toBe('illegal');
	});
	it('a ban sent twice counts once', () => {
		const one = does(joined(), 'host', { type: 'ban', variant: 'shogi' });
		expect(tell(one, 'host', { type: 'ban', variant: 'shogi' })).toEqual({ match: one });
	});
});

describe('secret picks', () => {
	const away = { connected: true, awaySince: null };
	it('nobody is sent a pick until both are in, not even their own', () => {
		for (const first of ['host', 'guest'] as const) {
			const one = does(banned(), first, { type: 'pick', pick: 'xiangqi', reserve: 'janggi' });
			for (const seat of ['host', 'guest'] as const) {
				const view = viewFor(one, seat, away, 0);
				expect(view.picks).toBeNull();
				expect(view.picked).toEqual({ host: first === 'host', guest: first === 'guest' });
				expect(JSON.stringify(view)).not.toMatch(/xiangqi|janggi/);
			}
		}
		for (const seat of ['host', 'guest'] as const) {
			expect(viewFor(usual(), seat, away, 0).picks).toEqual({ host: { pick: 'xiangqi', reserve: 'janggi' }, guest: { pick: 'shogi', reserve: 'xiangqi' } });
		}
	});
	it('no view ever has a secret or an id in it', () => {
		const match = { ...usual(), secrets: { host: 'SECRET-H', guest: 'SECRET-G' }, people: { host: { ...person('Tom'), id: 'ID-H' }, guest: { ...person('Ana'), id: 'ID-G' } } };
		for (const seat of ['host', 'guest'] as const) expect(JSON.stringify(viewFor(match, seat, away, 0))).not.toMatch(/SECRET|ID-/);
	});
	it('must be two different variants that are not banned, and not chaturanga', () => {
		for (const [pick, reserve] of [['xiangqi', 'xiangqi'], ['atomic', 'xiangqi'], ['xiangqi', 'chess'], ['chaturanga', 'xiangqi'], ['xiangqi', 'chaturanga']] as const) {
			expect(tell(banned(), 'host', { type: 'pick', pick, reserve }).refused).toBe('illegal');
		}
	});
	it('can’t be changed, or made early', () => {
		const one = does(banned(), 'host', { type: 'pick', pick: 'xiangqi', reserve: 'janggi' });
		expect(tell(one, 'host', { type: 'pick', pick: 'shogi', reserve: 'janggi' }).refused).toBe('not-now');
		expect(tell(joined(), 'host', { type: 'pick', pick: 'shogi', reserve: 'janggi' }).refused).toBe('not-now');
	});
});

describe('the rounds', () => {
	it('round 1 is the pick of whoever won the toss, and the other player chooses the side', () => {
		expect(last(usual(heads))).toMatchObject({ variant: 'xiangqi', pickedBy: 'host', reserve: false, chooser: 'guest' });
		expect(last(usual(tails))).toMatchObject({ variant: 'shogi', pickedBy: 'guest', reserve: false, chooser: 'host' });
	});
	it('round 2 is the other pick, whoever won round 1', () => {
		for (const winner of ['host', 'guest'] as const) {
			const match = play(usual(), winner);
			expect(match.rounds).toHaveLength(2);
			expect(last(match)).toMatchObject({ variant: 'shogi', pickedBy: 'guest', chooser: 'host' });
		}
	});
	it('two wins end it', () => {
		const match = play(play(usual(), 'guest'), 'guest');
		expect(match.ended).toEqual({ winner: 'guest', how: 'won' });
		expect(match.rounds).toHaveLength(2);
		expect(scoreOf(match)).toEqual({ host: 0, guest: 2 });
	});
	it('at 1 to 1, chaturanga settles it, with a toss for the sides', () => {
		const level = play(play(usual(), 'guest'), 'host', tails);
		expect(last(level)).toMatchObject({ variant: 'chaturanga', pickedBy: null, chooser: null, bouts: [{ white: 'guest', tossed: true }] });
		for (const seat of ['host', 'guest'] as const) expect(tell(level, seat, { type: 'side', side: 'white' }).refused).toBe('not-now');
		expect(play(level, 'host').ended).toEqual({ winner: 'host', how: 'won' });
	});
	it('if chaturanga was banned, chance settles on one nobody has banned or played', () => {
		const first = does(does(joined(), 'host', { type: 'ban', variant: 'chaturanga' }), 'guest', { type: 'ban', variant: 'chess' });
		expect(pickable(first)).toHaveLength(5);
		const one = does(first, 'host', { type: 'pick', pick: 'xiangqi', reserve: 'janggi' });
		const level = play(play(does(one, 'guest', { type: 'pick', pick: 'shogi', reserve: 'xiangqi' }), 'guest'), 'host');
		// The same match, with each answer chance can give when it is asked to choose between three.
		const found = [0, 1, 2].map((n) => {
			const before = play(does(one, 'guest', { type: 'pick', pick: 'shogi', reserve: 'xiangqi' }), 'guest');
			return last(play(before, 'host', (outcomes) => (outcomes === 3 ? n : 0)));
		});
		expect(found.map(({ variant }) => variant).sort()).toEqual(['antichess', 'atomic', 'janggi']);
		for (const round of found) expect(round).toMatchObject({ pickedBy: null, chooser: null, bouts: [{ kind: 'full', tossed: true }] });
		expect(play(level, 'guest').ended).toEqual({ winner: 'guest', how: 'won' });
	});
	it('the same pick is played once, then the loser’s reserve', () => {
		const same = picked(['xiangqi', 'janggi'], ['xiangqi', 'shogi'], tails);
		expect(last(same)).toMatchObject({ variant: 'xiangqi', pickedBy: 'both', chooser: null, bouts: [{ tossed: true, white: 'guest' }] });
		expect(last(play(same, 'host'))).toMatchObject({ variant: 'shogi', pickedBy: 'guest', reserve: true, chooser: 'host' });
		expect(last(play(same, 'guest'))).toMatchObject({ variant: 'janggi', pickedBy: 'host', reserve: true, chooser: 'guest' });
		expect(last(play(play(same, 'host'), 'guest')).variant).toBe('chaturanga');
	});
});

describe('the break before a round', () => {
	it('only whoever did not pick the variant chooses, and only until they are ready', () => {
		const match = usual();
		expect(tell(match, 'host', { type: 'side', side: 'white' }).refused).toBe('not-now');
		expect(tell(match, 'guest', { type: 'ready' }).refused).toBe('not-now');
		const white = does(match, 'guest', { type: 'side', side: 'white' });
		const black = does(white, 'guest', { type: 'side', side: 'black' });
		expect([last(white).bouts[0].white, last(black).bouts[0].white]).toEqual(['guest', 'host']);
		expect(tell(does(black, 'guest', { type: 'ready' }), 'guest', { type: 'side', side: 'white' }).refused).toBe('not-now');
	});
	it('ends when both are ready, or after five minutes', () => {
		const match = does(does(usual(), 'guest', { type: 'side', side: 'black' }), 'guest', { type: 'ready' });
		expect(isDue(match, breaks.full - 1)).toBe(false);
		expect(isDue(match, breaks.full)).toBe(true);
		expect(isDue(does(match, 'host', { type: 'ready' }), 1)).toBe(true);
		expect(dueAt(match)).toBe(breaks.full);
	});
	it('a coin chooses the sides if nobody has', () => {
		expect(last(settleSides(usual(), tails)).bouts[0]).toMatchObject({ white: 'guest', tossed: true });
		const chosen = does(usual(), 'guest', { type: 'side', side: 'black' });
		expect(settleSides(chosen, tails)).toBe(chosen);
	});
	it('gives the game room 10 minutes plus 5 seconds, and the right seats', () => {
		const match = does(usual(), 'guest', { type: 'side', side: 'white' });
		expect(gameFor(match, 'm')).toEqual({
			event: { kind: 'match', id: 'm' },
			variant: 'xiangqi',
			clock: { minutes: 10, bonusSeconds: 5 },
			seats: { white: { person: person('Ana'), secret: 'g' }, black: { person: person('Tom'), secret: 'h' } }
		});
	});
	it('limits only shogi to 500 moves, in every kind of game', () => {
		expect(gameFor(settleSides(usual(tails), heads), 'm')).toMatchObject({ variant: 'shogi', moveLimit: 500 });
		const replay = play(settleSides(usual(tails), heads), null);
		expect(gameFor(replay, 'm')).toMatchObject({ variant: 'shogi', clock: { minutes: 3 }, moveLimit: 500 });
		expect(gameFor(settleSides(usual(), heads), 'm')).not.toHaveProperty('moveLimit');
	});
	it('a message about an earlier game does nothing', () => {
		const match = play(usual(), 'guest');
		for (const type of ['ready', 'side'] as const) expect(ask(match, 'host', { type, match: 0, bout: 1, side: 'white' } as Wish, heads, 0)).toEqual({ match, refused: 'old' });
	});
});

describe('a round is never drawn', () => {
	const drawn = (toss = heads) => play(does(usual(), 'guest', { type: 'side', side: 'white' }), null, toss);
	it('first a replay at 3+2 with sides swapped', () => {
		const match = drawn();
		expect(match.rounds).toHaveLength(1);
		expect(last(match).bouts).toMatchObject([{ kind: 'full', white: 'guest', winner: null }, { kind: 'replay', white: 'host', tossed: false }]);
		expect(gameFor(match, 'm')).toMatchObject({ variant: 'xiangqi', clock: { minutes: 3, bonusSeconds: 2 } });
		expect(gameFor(match, 'm')).not.toHaveProperty('drawWins');
		expect(match.corner!.until).toBe(breaks.replay);
		expect(tell(match, 'guest', { type: 'side', side: 'white' }).refused).toBe('not-now');
	});
	it('then one last game: White has 5 minutes and must win, Black has 4', () => {
		for (const [toss, white] of [[heads, 'host'], [tails, 'guest']] as const) {
			const match = play(drawn(toss), null, toss);
			expect(last(match).bouts.at(-1)).toMatchObject({ kind: 'last', white, tossed: true });
			expect(gameFor(match, 'm')).toMatchObject({ clock: { minutes: { white: 5, black: 4 } }, drawWins: 'black' });
		}
	});
	it('a draw in the last game wins the round for Black, and the record still says draw', () => {
		const going = start(play(drawn(), null));
		const match = gameOver(going, report(going, 'guest', true), heads, 0);
		const round = match.rounds[0];
		expect(round.winner).toBe('guest');
		expect(round.bouts.map(({ result }) => result!.winner)).toEqual([null, null, null]);
		expect(round.bouts.map(({ record }) => record!.result!.winner)).toEqual([null, null, null]);
		expect(round.bouts.at(-1)).toMatchObject({ kind: 'last', winner: 'guest' });
	});
	it('White can win the last game, and the replay can settle it', () => {
		expect(play(play(drawn(), null), 'host').rounds[0].winner).toBe('host');
		const match = play(drawn(), 'guest');
		expect(match.rounds[0]).toMatchObject({ winner: 'guest', bouts: [{ kind: 'full' }, { kind: 'replay', winner: 'guest' }] });
		expect(match.rounds).toHaveLength(2);
	});
	it('works in the decider too', () => {
		const level = play(play(usual(), 'guest'), 'host');
		const match = play(play(play(level, null), null), 'host');
		expect(match.ended).toEqual({ winner: 'host', how: 'won' });
		expect(match.rounds).toHaveLength(3);
	});
});

describe('a result', () => {
	it('that comes twice, or from another game, changes nothing', () => {
		const going = start(usual());
		const first = report(going, 'host');
		const match = gameOver(going, first, heads, 0);
		expect(gameOver(match, first, heads, 0)).toBe(match);
		expect(gameOver(going, { ...first, game: 'other' }, heads, 0)).toBe(going);
		const next = start(match);
		expect(gameOver(next, first, heads, 0)).toBe(next);
	});
});

describe('dropping out', () => {
	const gone = { since: 0, idle: null };
	const claims = (match: Match, seat: Seat, away = gone as Parameters<typeof claim>[3], now = claimAfter) => claim(match, seat, { match: match.match }, away, now);

	it('while banning: only if it is their turn', () => {
		expect(claims(joined(), 'guest').match.ended).toEqual({ winner: 'guest', how: 'claimed' });
		expect(claims(joined(), 'host').refused).toBe('not-now');
	});
	it('while picking: only if they have not picked', () => {
		const one = does(banned(), 'host', { type: 'pick', pick: 'xiangqi', reserve: 'janggi' });
		expect(claims(one, 'host').match.ended).toEqual({ winner: 'host', how: 'claimed' });
		expect(claims(one, 'guest').refused).toBe('not-now');
	});
	it('in a break: never, because the next game begins by itself', () => {
		for (const seat of ['host', 'guest'] as const) expect(claims(usual(), seat).refused).toBe('not-now');
	});
	it('in a game: only if no clock is going down and it is waiting for them', () => {
		const going = start(does(usual(), 'guest', { type: 'side', side: 'white' }));
		expect(claims(going, 'host', { since: 0, idle: 'white' }).match.ended).toEqual({ winner: 'host', how: 'claimed' });
		expect(claims(going, 'host', { since: 0, idle: 'black' }).refused).toBe('not-now');
		expect(claims(going, 'guest', { since: 0, idle: 'black' }).match.ended).toEqual({ winner: 'guest', how: 'claimed' });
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
		const going = start(does(usual(), 'guest', { type: 'side', side: 'white' }));
		const over = claims(going, 'host', { since: 0, idle: 'white' }).match;
		expect(gameOver(over, report(going, 'guest'), heads, 9)).toBe(over);
	});
	it('ends with no result 24 hours after anything happened, in every stage but waiting', () => {
		const one = does(banned(), 'host', { type: 'pick', pick: 'xiangqi', reserve: 'janggi' });
		for (const match of [joined(), banned(), one, usual(), start(usual())]) {
			expect(settle(match, abandonedAfter - 1)).toBe(match);
			expect(settle(match, abandonedAfter).ended, stageOf(match)).toEqual({ winner: null, how: 'abandoned' });
			expect(dueAt(match)).toBeLessThanOrEqual(abandonedAfter);
		}
		expect(settle(made(), abandonedAfter * 3)).toEqual(made());
		const over = play(play(usual(), 'host'), 'host');
		expect(settle(over, abandonedAfter * 3)).toBe(over);
	});
	it('is deleted like any other game', () => {
		expect(deletedAt(made())).toBe(keptUnfinished);
		expect(dueAt(made())).toBe(keptUnfinished);
		expect(dueAt(play(play(usual(), 'host'), 'host'))).toBe(keptFinished);
	});
});

describe('a rematch', () => {
	const over = () => play(play(usual(), 'host'), 'host');
	it('needs both, and starts again from a new toss', () => {
		const offered = does(over(), 'guest', { type: 'again' });
		expect(stageOf(offered)).toBe('over');
		expect(does(offered, 'guest', { type: 'again' })).toBe(offered);
		const match = does(offered, 'host', { type: 'again' }, tails);
		expect(match).toMatchObject({ match: 1, toss: 'guest', rounds: [], bans: { host: null, guest: null }, picks: { host: null, guest: null }, ended: null, offer: null, people: { host: { name: 'Tom' } } });
		expect(stageOf(match)).toBe('ban');
		expect(ask(match, 'guest', { type: 'ban', match: 0, variant: 'atomic' }, heads, 0).refused).toBe('old');
	});
	it('only after the match', () => expect(tell(usual(), 'host', { type: 'again' }).refused).toBe('not-now'));
});

describe('messages', () => {
	it('reads good ones, and nothing else', () => {
		const good: MatchAsk[] = [
			{ type: 'ban', match: 0, variant: 'atomic' }, { type: 'pick', match: 0, pick: 'atomic', reserve: 'chess' }, { type: 'side', match: 1, bout: 2, side: 'black' },
			{ type: 'ready', match: 0, bout: 1 }, { type: 'claim', match: 0 }, { type: 'again', match: 3 }, { type: 'there' }
		];
		for (const each of good) expect(readMatchAsk(JSON.stringify({ ...each, extra: 1 }))).toEqual(each);
		for (const bad of ['', 'null', '[]', '{"type":"ban","match":0}', '{"type":"ban","match":0,"variant":"toString"}', '{"type":"ready","match":0}', '{"type":"side","match":0,"bout":1,"side":"red"}', '{"type":"claim","match":-1}', '{"type":"pick","match":0,"pick":"atomic"}']) {
			expect(readMatchAsk(bad), bad).toBeNull();
		}
	});
	it('cleans a name, and refuses a bad one', () => {
		expect(readEntry(JSON.stringify({ name: '  Tom\u202E  Ward ', secret }))).toEqual({ name: 'Tom Ward', secret });
		for (const name of ['', 'T', 5, 'x'.repeat(21), undefined]) expect(readEntry(JSON.stringify({ name, secret }))).toBeNull();
		expect(readEntry(JSON.stringify({ name: 'Tom', secret: 'short' }))).toBeNull();
	});
});

it('3,000 random matches all end properly', () => {
	let seed = 7;
	const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
	const any = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];
	const chance: Chance = (outcomes) => Math.floor(random() * outcomes);
	const seen = new Set<string>();
	for (let n = 0; n < 3000; n++) {
		let match = joined(chance);
		for (let steps = 0; stageOf(match) !== 'over'; steps++) {
			// Most wishes are refused, so this is high. A stuck match would still reach it. Calling `expect` at each step is slow.
			if (steps > 5000) throw new Error(`Stuck: ${JSON.stringify(match)}`);
			const seat = any(['host', 'guest'] as const);
			const stage = stageOf(match);
			if (stage === 'playing') match = gameOver(match, report(match, any(['host', 'guest', null, null] as const)), chance, 0);
			else if (stage === 'corner' && (isDue(match, 0) || random() < 0.1)) match = start(match, chance);
			else {
				const variant = () => any(variantIds);
				const wishes: Short[] = [{ type: 'ban', variant: variant() }, { type: 'pick', pick: variant(), reserve: variant() }, { type: 'side', side: any(['white', 'black'] as const) }, { type: 'ready' }, { type: 'again' }];
				match = tell(match, seat, any(wishes), chance).match;
			}
		}
		const { rounds, ended, bans, picks } = match;
		const score = scoreOf(match);
		expect(score[ended!.winner!]).toBe(2);
		expect(score[otherSeat(ended!.winner!)]).toBe(rounds.length - 2);
		expect(new Set(rounds.map(({ variant }) => variant)).size).toBe(rounds.length);
		const settles = rounds[2]?.variant;
		const gone = bans.host === decider || bans.guest === decider;
		expect(rounds.slice(0, 2).map(({ variant }) => variant)).not.toContain(decider);
		if (settles) expect(settles === decider).toBe(!gone);
		if (settles && gone) seen.add(`settled by ${settles}`);
		for (const { variant, bouts, winner, chooser, pickedBy } of rounds) {
			expect([bans.host, bans.guest]).not.toContain(variant);
			expect(bouts.map(({ kind }) => kind)).toEqual(['full', 'replay', 'last'].slice(0, bouts.length));
			expect(bouts.at(-1)!.winner).toBe(winner);
			for (const bout of bouts.slice(0, -1)) expect(bout.winner).toBeNull();
			if (bouts[1]) expect(bouts[1].white).toBe(otherSeat(bouts[0].white!));
			if (chooser) expect(pickedBy).toBe(otherSeat(chooser));
			seen.add(`${bouts.length} games`);
		}
		seen.add(`${rounds.length} rounds`).add(picks.host!.pick === picks.guest!.pick ? 'same pick' : 'two picks');
	}
	expect([...seen].sort()).toEqual(['1 games', '2 games', '2 rounds', '3 games', '3 rounds', 'same pick', 'two picks', ...variantIds.filter((variant) => variant !== decider).map((variant) => `settled by ${variant}`)].sort());
}, 30_000);

it('says when someone could claim, for the page', () => {
	const going = start(does(usual(), 'guest', { type: 'side', side: 'white' }));
	expect(claimable(going, 'host', 'white')).toBe(true);
	expect(claimable(going, 'guest', otherSide('black'))).toBe(false);
});
