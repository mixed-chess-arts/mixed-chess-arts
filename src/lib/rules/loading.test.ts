import { expect, it } from 'vitest';
import { rules } from './testing.ts';

// Keep this alone in its file. It only means something on a freshly loaded ffish.
it('accepts a position before any other game has been made', () => {
	const game = rules.newGame('chess', '7k/8/8/8/8/8/4P3/7K w - - 0 1');
	expect(game.legalMoves().length).toBeGreaterThan(0);
	game.dispose();
});
