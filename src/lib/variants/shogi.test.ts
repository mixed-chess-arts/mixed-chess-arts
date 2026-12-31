import { describe, expect, it } from 'vitest';
import { playAll, movesIn, repeatUntilOver, statusOf, withGame } from '#lib/rules/testing.ts';
import { exampleOf, targets } from './testing.ts';

const v = 'shogi';
const example = (id: string) => exampleOf(v, id);
const dropsOf = (letter: string, fen: string) =>
	movesIn(v, fen).filter((uci) => uci.startsWith(`${letter}@`)).map((uci) => uci.slice(2)).sort();

/** The rules page must agree with ffish. */
describe('the shogi rules', () => {
	it('the setup is the real starting position, and White moves first', () => {
		withGame(v, undefined, (game) => {
			expect(game.fen()).toBe(example('setup').fen);
			expect(game.turn()).toBe('white');
		});
	});

	it.each([
		['king', 'e3'],
		['rook', 'c4'],
		['bishop', 'e4'],
		['gold', 'e4'],
		['silver', 'e4'],
		['knight', 'e3'],
		['lance', 'e2'],
		['pawn', 'e4'],
		['zone', 'e6'],
		['forced', 'e8'],
		['becomesGold', 'e5'],
		['dragon', 'e5'],
		['dragonHorse', 'e5'],
		['repetition', 'e9']
	])('the dots and rings are exactly where the piece can go: %s', (id, from) => {
		const { fen, marks } = example(id);
		expect(targets(v, fen, from)).toEqual([...(marks.dots ?? []), ...(marks.rings ?? [])].sort());
	});

	it('you may promote going into the zone, inside it and out of it, but not elsewhere', () => {
		const { fen } = example('zone');
		expect(movesIn(v, fen)).toEqual(expect.arrayContaining(['e6e7', 'e6e7+']));
		expect(movesIn(v, fen)).not.toContain('e6d5+');
		const inside = 'k8/9/4S4/9/9/9/9/9/8K[] w - - 0 1';
		expect(movesIn(v, inside)).toEqual(expect.arrayContaining(['e7e8', 'e7e8+', 'e7d6', 'e7d6+']));
	});

	it('you must promote if the piece would be stuck', () => {
		expect(movesIn(v, example('forced').fen).filter((uci) => uci.startsWith('e8'))).toEqual(['e8e9+']);
		const knight = 'k8/9/9/4N4/9/9/9/9/8K[] w - - 0 1';
		expect(movesIn(v, knight).filter((uci) => uci.startsWith('e6'))).toEqual(expect.arrayContaining(['e6d8+', 'e6f8+']));
		expect(movesIn(v, knight)).not.toContain('e6d8');
	});

	it.each(['S', 'N', 'L', 'P'])('a promoted %s moves like a gold', (letter) => {
		const { fen, marks } = example('becomesGold');
		expect(targets(v, fen.replace('+S', `+${letter}`), 'e5')).toEqual([...marks.dots!].sort());
	});

	it('kings and golds never promote', () => {
		expect(movesIn(v, 'k8/9/9/4G4/9/9/9/9/8K[] w - - 0 1').filter((uci) => uci.endsWith('+'))).toEqual([]);
	});

	it('a captured piece joins your hand unpromoted, and is dropped instead of a move', () => {
		for (const fen of [example('capture').fen, example('capture').fen.replace('6s2', '6+s2')]) {
			withGame(v, fen, (game) => {
				playAll(game, 'g3g6');
				expect(game.hands().white.sort()).toEqual(['p', 's']);
			});
		}
		withGame(v, example('drop').fen, (game) => {
			playAll(game, 'S@d7');
			expect(game.hands().white).toEqual(['p']);
			expect(game.turn()).toBe('black');
		});
	});

	it('no second pawn in a column, unless the first has promoted', () => {
		const { fen, marks } = example('twoPawns');
		const drops = dropsOf('P', fen);
		for (const square of marks.crosses!) expect(drops).not.toContain(square);
		expect(drops).toEqual(expect.arrayContaining(['b4', 'd4']));
		expect(dropsOf('P', fen.replace('2P6', '2+P6'))).toContain('c4');
	});

	it('no piece where it could never move again', () => {
		const { fen, marks } = example('stuck');
		for (const letter of ['P', 'L', 'N']) for (const square of marks.crosses!) expect(dropsOf(letter, fen)).not.toContain(square);
		expect(dropsOf('L', fen)).toContain('a8');
		expect(dropsOf('N', fen)).not.toContain('a8');
		expect(dropsOf('N', fen)).toContain('a7');
	});

	it('no pawn drop that gives checkmate', () => {
		const { fen } = example('pawnMate');
		expect(dropsOf('P', fen)).not.toContain('e8');
		expect(dropsOf('P', fen)).toContain('e6');
		expect(statusOf(v, fen.replace('[P]', '[S]'), 'S@e8')).toMatchObject({ winner: 'white', reason: 'checkmate' });
	});

	it('checkmate wins, and so does leaving no legal move', () => {
		expect(statusOf(v, example('checkmate').fen)).toMatchObject({ winner: 'white', reason: 'checkmate' });
		expect(statusOf(v, '4k4/9/4P4/9/9/9/9/9/8K[G] w - - 0 1', 'G@e8')).toMatchObject({ reason: 'checkmate' });
		expect(statusOf(v, example('noMoves').fen)).toEqual({ over: true, winner: 'white', reason: 'stalemate', check: false });
	});

	it('the same position four times is a draw, unless one side kept giving check', () => {
		withGame(v, 'k8/9/9/9/9/9/9/9/8K[] w - - 0 1', (game) => {
			expect(repeatUntilOver(game, 'i1i2 a9a8 i2i1 a8a9')).toBe(12);
			expect(game.status()).toMatchObject({ winner: null, reason: 'repetition' });
		});
		withGame(v, example('repetition').fen, (game) => {
			repeatUntilOver(game, 'e9e8 i9i8 e8e9 i8i9');
			expect(game.status()).toMatchObject({ winner: 'black', reason: 'repetition' });
		});
	});

	it('there is no move limit', () => {
		expect(statusOf(v, 'k8/9/9/9/9/9/9/9/8K[] w - - 400 300', 'i1i2')).toMatchObject({ over: false });
	});
});
