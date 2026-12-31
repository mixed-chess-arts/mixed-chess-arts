import { describe, expect, it } from 'vitest';
import { movesIn, statusOf, withGame } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { atomicExamples } from './atomic.ts';

const example = (id: string) => atomicExamples.find((each) => each.id === id)!;
const placement = (fen: string) => fen.split(' ')[0];

function blastAfter(id: string, move: string) {
	return withGame('atomic', example(id).fen, (game) => {
		expect(game.play(move)).toBe(true);
		return { ...game.lastBlast()!, fen: game.fen(), status: game.status() };
	});
}

/** The rules page must agree with ffish. */
describe('the atomic rules page', () => {
	it('has a picture for every rule', () => {
		expect(atomicExamples.map((each) => each.id)).toEqual(Object.keys(en.atomicRules.steps));
	});

	it('the blast removes exactly the faint pieces', () => {
		const { marks } = example('blast');
		const blast = blastAfter('blast', 'd1d5');
		expect(blast.centre).toBe(marks.blast);
		expect(blast.emptied.sort()).toEqual(marks.gone);
	});

	it('pawns survive that same blast', () => {
		expect(placement(blastAfter('blast', 'd1d5').fen)).toBe(placement(example('pawns').fen));
	});

	it('a king cannot capture', () => {
		const moves = movesIn('atomic', example('kingCapture').fen);
		expect(moves).toContain('e3f3');
		expect(moves).not.toContain('e3f4');
	});

	it('capturing beside the king wins', () => {
		const { marks } = example('win');
		const blast = blastAfter('win', 'g5f7');
		expect(blast.centre).toBe(marks.blast);
		expect(blast.emptied.sort()).toEqual(marks.gone);
		expect(blast.status).toMatchObject({ winner: 'white', reason: 'king-exploded' });
	});

	it('you cannot blow up your own king', () => {
		const moves = movesIn('atomic', example('ownKing').fen);
		expect(moves).toContain('a3d3');
		expect(moves).not.toContain('a3e3');
	});

	it('touching kings are not in check, but the same rook checks a king standing apart', () => {
		expect(statusOf('atomic', example('touching').fen)).toMatchObject({ over: false, check: false });
		expect(statusOf('atomic', '4k3/8/8/8/r3K3/8/7P/8 w - - 0 1')).toMatchObject({ over: false, check: true });
	});

	it('checkmate wins', () => {
		expect(statusOf('atomic', example('checkmate').fen)).toMatchObject({ winner: 'white', reason: 'checkmate' });
	});
});
