import { expect, it } from 'vitest';
import { handsIn, piecesIn } from './position.ts';
import { withGame } from './testing.ts';

it('reads an 8x8 position', () => {
	const pieces = withGame('chess', undefined, (game) => piecesIn(game.fen()));
	expect(pieces.size).toBe(32);
	expect([pieces.get('a1'), pieces.get('e1'), pieces.get('d8'), pieces.get('e4')]).toEqual(['R', 'K', 'q', undefined]);
});

it('reads ten rows, hands and promoted pieces', () => {
	expect(withGame('xiangqi', undefined, (game) => piecesIn(game.fen())).get('e10')).toBe('k');
	const shogi = piecesIn('k8/9/9/9/4+S4/9/9/9/8K[Pp] w - - 0 1');
	expect([...shogi]).toEqual([['a9', 'k'], ['e5', '+S'], ['i1', 'K']]);
});

it('reads captured pieces the same way ffish does', () => {
	expect(handsIn('8/8/8/8/8/8/8/8 w - - 0 1')).toEqual({ white: [], black: [] });
	withGame('shogi', 'k8/9/9/9/9/9/9/9/8K[PPGrb] w - - 0 1', (game) => {
		const sorted = (letters: string[]) => [...letters].sort();
		expect(sorted(handsIn(game.fen()).white)).toEqual(sorted(game.hands().white));
		expect(sorted(handsIn(game.fen()).black)).toEqual(['b', 'r']);
	});
});
