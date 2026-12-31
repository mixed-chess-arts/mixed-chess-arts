import { describe, expect, it } from 'vitest';
import type { Game, VariantId } from '#lib/rules/index.ts';
import { piecesIn } from '#lib/rules/position.ts';
import { playAll, rules, withGame } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { playable } from '#lib/variants/index.ts';
import { levelsFor, pickMove, type Level, type Position } from './levels.ts';
import { startEngine } from './testing.ts';

const engine = await startEngine();
const quick = (level: Level): Level => (level.milliseconds ? { ...level, milliseconds: 100 } : level);
const read = (game: Game): Position => ({
	variant: game.variant,
	start: game.start,
	history: game.history(),
	legal: game.legalMoves().map((move) => move.uci)
});

/** Someone who takes a win if there is one this move, and otherwise plays anything. */
function beginner(game: Game): string {
	const me = game.turn();
	const { legal } = read(game);
	const win = legal.find((uci) => {
		game.play(uci);
		const status = game.status();
		game.undo();
		return status.over && status.winner === me;
	});
	return win ?? legal[Math.floor(Math.random() * legal.length)];
}

/** Someone who has understood antichess: loses as much as possible on the next reply. */
function giver(game: Game): string {
	const me = game.turn();
	const left = () => [...piecesIn(game.fen()).values()].filter((letter) => (letter === letter.toUpperCase()) === (me === 'white')).length;
	const kept = (uci: string) => {
		game.play(uci);
		const status = game.status();
		let sum = 0;
		const { legal } = read(game);
		for (const reply of legal) {
			game.play(reply);
			sum += left();
			game.undo();
		}
		game.undo();
		if (status.over) return status.winner === me ? -1 : 99;
		return sum / legal.length;
	};
	const scored = read(game).legal.map((uci) => ({ uci, kept: kept(uci) }));
	const best = Math.min(...scored.map((each) => each.kept));
	const choice = scored.filter((each) => each.kept === best);
	return choice[Math.floor(Math.random() * choice.length)].uci;
}

/** Plays level 1, taking turns to go first. Returns how many games `person` won. */
async function winsAgainstLevel1(variant: VariantId, person: (game: Game) => string, games: number): Promise<number> {
	let won = 0;
	for (let n = 0; n < games; n++) {
		const side = n % 2 === 0 ? 'white' : 'black';
		const game = rules.newGame(variant);
		while (!game.status().over && game.history().length < 200) {
			const uci = game.turn() === side ? person(game) : await pickMove(engine, read(game), levelsFor(variant)[0]);
			expect(game.play(uci)).toBe(true);
		}
		const status = game.status();
		if (status.over && status.winner === side) won++;
		game.dispose();
	}
	return won;
}

/** Where a move such as `h3h10`, `e7e8q` or `P@e5` ends. */
const target = (uci: string) => /([a-i]\d+)[a-z+]?$/.exec(uci)![1];

/** What a beginner thinks each piece is worth, by ffish's letters. */
const worth: Partial<Record<VariantId, Record<string, number>>> = {
	chess: { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 },
	chaturanga: { p: 1, n: 3, b: 1.5, r: 5, q: 1.5, k: 0 },
	xiangqi: { p: 1, a: 2, b: 2, n: 4, c: 4.5, r: 9, k: 0 },
	janggi: { p: 2, a: 3, b: 3, n: 5, c: 7, r: 13, k: 0 },
	shogi: { p: 1, l: 3, n: 3, s: 5, g: 6, b: 8, r: 10, k: 0, '+p': 6, '+l': 6, '+n': 6, '+s': 6, '+b': 10, '+r': 12 }
};

/**
 * A full win can take hundreds of moves, so this plays 40 moves each. The person takes a win if
 * there is one, else the best piece on offer, else plays anything. Returns how many games they
 * won or led.
 */
async function aheadOfLevel1(variant: VariantId, games: number): Promise<number> {
	const value = (letter = '') => worth[variant]![letter.toLowerCase()] ?? 0;
	const person = (game: Game) => {
		const pieces = piecesIn(game.fen());
		const { legal } = read(game);
		const best = Math.max(...legal.map((uci) => value(pieces.get(target(uci)))));
		const usual = beginner(game);
		game.play(usual);
		const wins = game.status().over;
		game.undo();
		if (wins || best === 0) return usual;
		return legal.find((uci) => value(pieces.get(target(uci))) === best)!;
	};
	let ahead = 0;
	for (let n = 0; n < games; n++) {
		const side = n % 2 === 0 ? 'white' : 'black';
		const game = rules.newGame(variant);
		while (!game.status().over && game.history().length < 80) {
			const uci = game.turn() === side ? person(game) : await pickMove(engine, read(game), levelsFor(variant)[0]);
			expect(game.play(uci)).toBe(true);
		}
		const status = game.status();
		let lead = 0;
		for (const letter of piecesIn(game.fen()).values()) lead += (letter === letter.toUpperCase()) === (side === 'white') ? value(letter) : -value(letter);
		if (status.over ? status.winner === side : lead > 0) ahead++;
		game.dispose();
	}
	return ahead;
}

describe('the five levels', () => {
	it.each(playable)('each have a description in %s', (variant) => {
		expect(levelsFor(variant)).toHaveLength(5);
		for (const { text } of levelsFor(variant)) expect(en.play.levels[text]).toBeTruthy();
	});

	it('never play a move our rules do not allow', async () => {
		const wrong = { bestMove: async () => 'e2e5' };
		const position = { variant: 'atomic' as const, history: [], legal: ['e2e4', 'd2d4'] };
		for (const level of levelsFor('atomic')) expect(position.legal).toContain(await pickMove(wrong, position, level));
	});

	it('level 1 of atomic loses most games to a beginner', async () => {
		expect(await winsAgainstLevel1('atomic', beginner, 20)).toBeGreaterThan(10);
	}, 30_000);

	it('level 1 of antichess loses most games to someone who gives pieces away', async () => {
		expect(await winsAgainstLevel1('antichess', giver, 10)).toBeGreaterThan(5);
	}, 30_000);

	it.each(['chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'] as const)('level 1 of %s falls behind a beginner who takes what is free', async (variant) => {
		expect(await aheadOfLevel1(variant, 10)).toBeGreaterThan(5);
	}, 30_000);

	it('levels 4 and 5 take a win when there is one', async () => {
		for (const level of [levelsFor('atomic')[3], quick(levelsFor('atomic')[4])]) {
			const uci = await withGame('atomic', undefined, (game) => {
				playAll(game, 'g1f3 a7a6 f3e5 b7b6');
				return pickMove(engine, read(game), level);
			});
			expect(['e5f7', 'e5d7']).toContain(uci);
		}
	});

	it('knows where the game began, if not in the usual place', async () => {
		await Promise.all(
			[levelsFor('janggi')[4]].map(async (level) => {
				const start = '4k4/R8/9/9/8R/9/9/9/9/3K5 w - - 0 1';
				const uci = await withGame('janggi', start, (game) => pickMove(engine, read(game), quick(level)));
				expect(uci).toBe('i6i10');
			})
		);
	});

	it('a newer question replaces an older one', async () => {
		const older = engine.bestMove('atomic', [], { skill: 20, milliseconds: 10_000 });
		const newer = engine.bestMove('atomic', ['g1f3', 'a7a6', 'f3e5', 'b7b6'], { skill: 20, milliseconds: 100 });
		expect(await older).toMatch(/^[a-h][1-8]/);
		expect(['e5f7', 'e5d7']).toContain(await newer);
	}, 5000);
});
