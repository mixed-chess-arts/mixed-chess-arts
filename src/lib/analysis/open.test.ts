import { describe, expect, it } from 'vitest';
import type { GameRecord } from '#lib/games/record.ts';
import { janggiStart, variantIds, type VariantId } from '#lib/rules/index.ts';
import { rules, withGame } from '#lib/rules/testing.ts';
import { matchMove, moveNames } from './names.ts';
import { openGame, OpenError, people, readLink, readPasted, writeLink, type Problem } from './open.ts';

/** A random game that is the same every time. */
function randomGame(variant: VariantId, seed: number, length = 80): string[] {
	let state = seed;
	const random = () => ((state = (state * 1103515245 + 12345) % 2 ** 31) / 2 ** 31);
	return withGame(variant, undefined, (game) => {
		while (!game.status().over && game.history().length < length) {
			const legal = game.legalMoves();
			game.play(legal[Math.floor(random() * legal.length)].uci);
		}
		return game.history();
	});
}

const record = (variant: VariantId, moves: string[], more: Partial<GameRecord> = {}): GameRecord => {
	const result = withGame(variant, more.start, (game) => {
		moves.forEach((move) => game.play(move));
		const status = game.status();
		return status.over ? { winner: status.winner, reason: status.reason } : null;
	});
	return { variant, moves, result, players: people, from: 'analysis', ...more };
};

/** Why it could not be opened. */
function problem(run: () => unknown): Problem {
	try {
		run();
	} catch (error) {
		if (error instanceof OpenError) return error.problem;
		throw error;
	}
	throw new Error('It opened');
}
const read = (text: string, variant: VariantId = 'chess') => readPasted(rules, text, variant);

describe('a link that holds a whole game', () => {
	it.each(variantIds)('%s: comes back exactly, and plays through', (variant) => {
		const saved = record(variant, randomGame(variant, 7, 200), { players: { white: { kind: 'person' }, black: { kind: 'computer', level: 2 } }, from: 'computer' });
		const link = writeLink(saved);
		expect(link).toMatch(/^#[\w-]+$/);
		expect(readLink(link)).toEqual(saved);
		const game = openGame(rules, readLink(link));
		expect(game.history()).toEqual(saved.moves);
		game.dispose();
	});

	it('keeps where the game began, and how it ended', () => {
		const start = janggiStart({ white: { a: true, i: false }, black: { a: false, i: true } });
		const saved = record('janggi', ['a4a5'], { start, result: { winner: 'white', reason: 'resigned' } });
		expect(readLink(writeLink(saved))).toEqual(saved);
	});

	it('can be pasted whole', () => {
		const saved = record('atomic', randomGame('atomic', 3));
		expect(read(`https://example.org/ja/analysis${writeLink(saved)}`).record).toEqual(saved);
	});

	it('says when it is damaged', () => {
		const link = writeLink(record('chess', ['e2e4']));
		for (const bad of ['#', '#main', link.slice(0, -9), '#???']) expect(problem(() => readLink(bad))).toEqual({ kind: 'unreadable' });
		const illegal = { ...record('chess', []), moves: ['e2e4', 'e7e5', 'e4e5'] };
		expect(problem(() => openGame(rules, illegal))).toEqual({ kind: 'move', number: 2, side: 'white', text: 'e4e5' });
	});
});

describe('fair play', () => {
	it('refuses a challenge game that is still going on, and opens it once it has a result', () => {
		const playing = record('chess', ['e2e4'], { from: 'challenge' });
		expect(problem(() => openGame(rules, playing))).toEqual({ kind: 'playing' });
		expect(problem(() => openGame(rules, readLink(writeLink(playing))))).toEqual({ kind: 'playing' });
		openGame(rules, { ...playing, result: { winner: 'black', reason: 'time' } }).dispose();
		openGame(rules, { ...playing, from: 'computer' }).dispose();
	});
});

describe('moves as people write them', () => {
	it.each(variantIds)('%s: every name is read back as the same move', (variant) => {
		for (const seed of [1, 2, 3]) {
			const moves = randomGame(variant, seed);
			const names = moveNames(rules, variant, undefined, moves).map((name) => name ?? 'pass');
			expect(names).toHaveLength(moves.length);
			expect(read(names.join(' '), variant).record.moves).toEqual(moves);
			// As in a PGN, with numbers.
			const numbered = names.map((name, n) => (n % 2 ? name : `${n / 2 + 1}. ${name}`)).join(' ');
			expect(read(`[Variant "${variant[0].toUpperCase()}${variant.slice(1)}"]\n\n${numbered} *`).record.moves).toEqual(moves);
			expect(read(moves.join(' '), variant).record.moves).toEqual(moves);
		}
	});

	it('uses our letters for the elephant and the minister in chaturanga, and reads both', () => {
		expect(moveNames(rules, 'chaturanga', undefined, ['c1a3', 'h7h6', 'd1c2'])).toEqual(['Ea3', 'h6']);
		expect(read('Ea3 h6', 'chaturanga').record.moves).toEqual(read('Ba3 h6', 'chaturanga').record.moves);
	});

	it('does not mind missing marks, and does not guess', () =>
		withGame('chess', '4k3/8/8/3p4/4P3/8/8/R3K2R w KQ - 0 1', (game) => {
			for (const text of ['exd5', 'ed5', 'exd5!?', 'e4d5', 'exd5+']) expect(matchMove(game, text)).toBe('e4d5');
			expect([matchMove(game, '0-0'), matchMove(game, 'O-O-O')]).toEqual(['e1g1', 'e1c1']);
			expect(matchMove(game, 'Rd1')).toBe('a1d1');
			expect(matchMove(game, 'Nd5')).toBe(undefined);
		}));
});

describe('pasting', () => {
	it('reads a game from Lichess, with its comments, other lines and ending', () => {
		const { record, left } = read(`[Event "Rated atomic game"]
[Site "https://lichess.org/abcdefgh"]
[White "a \\"b\\""]
[Result "0-1"]
[Variant "Atomic"]
[Termination "Normal"]

1. Nf3 { [%clk 0:03:00] } 1... f6?! { Not best. (Really) } (1... d5 2. e3 (2. d4)) 2. e3 $6 { [%eval 0.4] } 2... e6 0-1`);
		expect(record).toEqual({
			variant: 'atomic', moves: ['g1f3', 'f7f6', 'e2e3', 'e7e6'], result: { winner: 'black', reason: 'resigned' }, players: people, from: 'analysis'
		});
		expect(left).toBe(0);
	});

	it('reads a game from PyChess, from its own position and with a captured piece dropped', () => {
		const start = 'lnsgkgsnl/1r5b1/ppppppppp/9/9/9/PPPPPPPPP/1B5R1/LNSGKGSNL[-] w 0 1';
		const moves = 'a3a4 g7g6 g3g4 h8c3+ b2c3 h7h6 P@h5';
		const { record } = read(`[Site "https://www.pychess.org/abcd"]\n[Variant "Shogi"]\n[FEN "${start}"]\n[SetUp "1"]\n\n1. Pa4 Pg6 2. Pg4 Bxc3=H+ 3. Bxc3 Ph6 4. B@b4 *`);
		expect(record.moves).toEqual([...moves.split(' ').slice(0, 6), 'B@b4']);
		// It is the usual position, only written another way.
		expect(record.start).toBe(undefined);
	});

	it('reads a position, alone or with moves after it', () => {
		const start = '4k3/8/8/3p4/4P3/8/8/R3K2R w KQ - 0 1';
		expect(read(start).record).toMatchObject({ start, moves: [], result: null });
		expect(read(`${start}\nexd5 Kd7`).record).toMatchObject({ start, moves: ['e4d5', 'e8d7'] });
		expect(read(`${start} 1. exd5 Kd7`).record).toMatchObject({ start, moves: ['e4d5', 'e8d7'] });
		expect(read(`${start} e4d5`).record).toMatchObject({ start, moves: ['e4d5'] });
		for (const variant of variantIds) {
			const fen = withGame(variant, undefined, (game) => (game.play(randomGame(variant, 5)[0]), game.fen()));
			expect(read(fen, variant).record).toMatchObject({ start: fen, moves: [] });
		}
	});

	it('says which move went wrong, counting as people do', () => {
		expect(problem(() => read('1. e4 e5 2. Nf3 Nf3 3. d4'))).toEqual({ kind: 'move', number: 2, side: 'black', text: 'Nf3' });
		expect(problem(() => read('hello there'))).toEqual({ kind: 'move', number: 1, side: 'white', text: 'hello' });
		expect(problem(() => read('4k3/8/8/8/8/8/8/R3K3 b - - 0 9\nKd7 Ra9'))).toEqual({ kind: 'move', number: 2, side: 'white', text: 'Ra9' });
	});

	it('says when it can’t use the variant or the position', () => {
		expect(problem(() => read('[Variant "Crazyhouse"]\n\n1. e4'))).toEqual({ kind: 'variant', name: 'Crazyhouse' });
		expect(problem(() => read('4k3/8/8/8/8/8/8/4K3 w - - 0 1', 'xiangqi'))).toEqual({ kind: 'position', variant: 'xiangqi' });
		expect(problem(() => read('  \n '))).toEqual({ kind: 'empty' });
	});

	it('stops where our rules end the game, and says how many moves it left out', () => {
		const loop = 'Nf3 Nf6 Ng1 Ng8 ';
		const { record, left } = read(`${loop}${loop}e4 e5 d4`);
		expect(record.result).toEqual({ winner: null, reason: 'repetition' });
		expect([record.moves.length, left]).toEqual([8, 3]);
	});

	it('only says how a game ended when the text does', () => {
		const ended = (tags: string) => read(`${tags}\n\n1. e4 *`).record.result;
		expect(ended('[Result "1-0"]\n[Termination "Time forfeit"]')).toEqual({ winner: 'white', reason: 'time' });
		expect(ended('[Result "1-0"]')).toBe(null);
		expect(ended('[Result "1/2-1/2"]\n[Termination "Normal"]')).toBe(null);
	});
});
