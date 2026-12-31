import { expect, it } from 'vitest';
import type { VariantId } from '#lib/rules/index.ts';
import { playAll, withGame } from '#lib/rules/testing.ts';
import { en } from '#lib/text/en.ts';
import { describeMove } from './describe.ts';

/** Plays every move, and says the last one. */
const say = (variant: VariantId, moves: string, fen?: string) =>
	withGame(variant, fen, (game) => {
		const all = moves.split(' ');
		playAll(game, all.slice(0, -1).join(' '));
		const before = game.fen();
		playAll(game, all.at(-1)!);
		return describeMove(en, variant, game.lastMove()!, before, game.fen());
	});

it.each<[VariantId, string, string, string?]>([
	['chess', 'e2e4', 'White pawn, e2 to e4.'],
	['chess', 'e2e4 d7d5 e4d5', 'White pawn on e4 takes pawn on d5.'],
	['chess', 'g1f3 a7a6 g2g3 a6a5 f1g2 a5a4 e1g1', 'White castles. King to g1.'],
	['chess', 'e2e4 a7a6 e4e5 d7d5 e5d6', 'White pawn on e5 takes pawn on d6.'],
	['chess', 'a7a8q', 'White pawn, a7 to a8. It becomes a queen.', '8/P6k/8/8/8/8/8/K7 w - - 0 1'],
	['atomic', 'g1f3 a7a6 f3e5 a6a5 e5f7', 'White knight on e5 takes pawn on f7. They explode, and so do black bishop on f8, black knight on g8, black king on e8.'],
	['atomic', 'e2e4 d7d5 e4d5', 'White pawn on e4 takes pawn on d5. They explode.'],
	['xiangqi', 'h3h10', 'White cannon on h3 takes horse on h10.'],
	['xiangqi', 'a6b6', 'White soldier, a6 to b6.', '4k4/9/9/9/P8/9/9/9/9/3K5 w - - 0 1'],
	['janggi', 'e2e2', 'White passes.'],
	['shogi', 'c3c4 g7g6 b2h8+', 'White bishop on b2 takes bishop on h8. It becomes a dragon horse.'],
	['shogi', 'c3c4 g7g6 b2h8+ g9h8 B@e5', 'White drops a bishop on e5.']
])('%s: %s', (variant, moves, words, fen) => {
	const said = say(variant, moves, fen);
	const parts = (text: string) => text.replace(/\.$/, '').split(/, | so do /).sort();
	expect(parts(said)).toEqual(parts(words)); // the order of an explosion does not matter
});
