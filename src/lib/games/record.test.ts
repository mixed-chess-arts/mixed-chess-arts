import { describe, expect, it } from 'vitest';
import { janggiStart, variantIds, type Game, type VariantId } from '#lib/rules/index.ts';
import { playAll, rules, withGame } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { openRecord, readRecord, recordOf, RecordError, writeRecord, type GameRecord, type Player } from './record.ts';

const person: Player = { kind: 'person' };
const details = { players: { white: person, black: { kind: 'computer', level: 2 } as Player }, from: 'computer' as const };

/** The same numbers every time, so a failure can be found again. */
function dice(seed: number): () => number {
	return () => {
		seed = (seed * 1103515245 + 12345) % 2147483648;
		return seed / 2147483648;
	};
}

const everything = (game: Game) => ({
	fen: game.fen(), turn: game.turn(), status: game.status(), history: game.history(), lastMove: game.lastMove(), blast: game.lastBlast(),
	hands: game.hands(), points: game.points(), facing: game.facingKings(), legal: game.legalMoves(), start: game.start
});

/** Saves a game as text, opens it, and checks that nothing is different. */
function checkSame(game: Game): void {
	const record = recordOf(game, details);
	const text = writeRecord(record);
	expect(readRecord(text)).toEqual(record);
	expect(writeRecord(readRecord(text))).toBe(text);
	const again = openRecord(rules, readRecord(text));
	try {
		expect(everything(again)).toEqual(everything(game));
		// Repetition depends on the past, so the history has to have come back too.
		while (game.undo()) again.undo();
		expect(again.fen()).toBe(game.fen());
	} finally {
		again.dispose();
	}
}

describe('a saved game opens again exactly', () => {
	it.each(variantIds)('%s, part way through and at the end', (variant) => {
		for (let seed = 1; seed <= 6; seed++) {
			for (const length of [0, 1, 25, 400]) {
				withGame(variant, undefined, (game) => {
					const random = dice(seed);
					while (game.history().length < length) {
						const legal = game.legalMoves();
						if (legal.length === 0) break;
						game.play(legal[Math.floor(random() * legal.length)].uci);
					}
					checkSame(game);
				});
			}
		}
	}, 60_000);

	const special: [name: string, VariantId, start: string | undefined, moves: string][] = [
		['an explosion that wins', 'atomic', undefined, 'g1f3 a7a6 f3g5 a6a5 g5f7'],
		['drops and promotions', 'shogi', undefined, 'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 B@b4 d9e8 c3i9+ a7a6 L@h8 e7e6 i9h9 a9a8 N@c2 e8e7 h9f7 g6g5 b4e7 g9h8 G@d9'],
		['passes', 'janggi', undefined, 'e2e2 e9e9'],
		['a chosen setup', 'janggi', janggiStart({ white: { a: true, i: false }, black: { a: false, i: true } }), 'a4a5'],
		['rank 10', 'xiangqi', undefined, 'h3h5 h8h1 b3e3 b8b7 e3e7 a10a9 h5e5'],
		['castling', 'chess', undefined, 'e2e4 e7e5 g1f3 g8f6 f1c4 f8c5 e1g1'],
		['a draw by repetition', 'chess', undefined, 'g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8'],
		['black to move first', 'chess', '7k/8/8/3p4/4P3/8/8/7K b - - 0 1', 'd5e4']
	];
	it.each(special)('%s', (_name, variant, start, moves) =>
		withGame(variant, start, (game) => {
			playAll(game, moves);
			checkSame(game);
		})
	);

	it('keeps an ending that ffish can’t know about', () =>
		withGame('chess', undefined, (game) => {
			playAll(game, 'e2e4 e7e5');
			for (const reason of ['time', 'resigned'] as const) {
				const record = recordOf(game, { ...details, result: { winner: 'black', reason } });
				expect(readRecord(writeRecord(record))).toEqual(record);
				openRecord(rules, record).dispose();
			}
			const long = recordOf(game, { ...details, result: { winner: null, reason: 'too-long' } });
			openRecord(rules, readRecord(writeRecord(long))).dispose();
			expect(() => openRecord(rules, { ...long, result: { winner: 'white', reason: 'too-long' } })).toThrow(RecordError);
			expect(en.endReason('too-long', null, 'white', null, false, 3, 'shogi')).toBe('The game reached the limit of 500 moves.');
			expect(en.endReason('time', 'black', 'white', null, false, 3, 'chess')).toBe('White ran out of time.');
			expect(en.endReason('resigned', 'white', 'white', null, false, 3, 'chess')).toBe('Black resigned.');
		}));
});

it('still reads version 1, as it was first saved', () => {
	// Never change this text. Visitors have games like it.
	const old = '{"version":1,"variant":"atomic","moves":"g1f3 a7a6 f3g5 a6a5 g5f7","result":{"winner":"white","reason":"king-exploded"},"players":{"white":{"kind":"person"},"black":{"kind":"computer","level":0}},"from":"computer"}';
	const game = openRecord(rules, readRecord(old));
	expect(game.status()).toMatchObject({ over: true, winner: 'white' });
	game.dispose();
});

describe('refuses', () => {
	const good: GameRecord = { variant: 'chess', moves: ['e2e4', 'e7e5'], result: null, ...details };
	const text = writeRecord(good);

	it.each([
		['text that is not a game', 'hello', 'not a saved game'],
		['nothing at all', 'null', 'missing'],
		['a newer version', text.replace('"version":1', '"version":2'), 'version 2'],
		['a variant we do not have', text.replace('"chess"', '"checkers"'), 'checkers'],
		['moves of the wrong kind', text.replace('"e2e4 e7e5"', '[1]'), 'moves'],
		['a reason we do not have', text.replace('"result":null', '"result":{"winner":"white","reason":"bribery"}'), 'bribery'],
		['a missing player', text.replace('{"kind":"person"}', 'null'), 'player']
	])('%s', (_name, bad, message) => {
		expect(() => readRecord(bad)).toThrow(RecordError);
		expect(() => readRecord(bad)).toThrow(message);
	});

	const open = (change: Partial<GameRecord>) => () => openRecord(rules, { ...good, ...change });
	it('an illegal move, and says which one', () => {
		expect(open({ moves: ['e2e4', 'e7e5', 'e1e8'] })).toThrow(expect.objectContaining({ name: 'RecordError', move: 3 }));
		expect(open({ moves: ['nonsense'] })).toThrow(expect.objectContaining({ move: 1 }));
	});

	it('a starting position that is not valid', () => expect(open({ start: 'x' })).toThrow('starting position'));

	it('a result that did not happen', () => {
		expect(open({ result: { winner: 'white', reason: 'checkmate' } })).toThrow('result');
		expect(open({ moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: { winner: 'white', reason: 'checkmate' } })).toThrow('result');
		expect(open({ moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'] })).toThrow('result');
	});
});
