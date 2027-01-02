import { describe, expect, it } from 'vitest';
import { variantIds } from '#lib/rules/index.ts';
import { playAll, withGame } from '#lib/rules/testing.ts';
import { Engine, isCancelled, type Line } from './engine.ts';
import { startEngine } from './testing.ts';

const engine = await startEngine();
/** White wins at once by blowing up the king, in two ways. */
const winning = { variant: 'atomic' as const, history: 'g1f3 a7a6 f3e5 b7b6'.split(' ') };
const strong = { skill: 20, milliseconds: 100 };

/** What a promise failed with, or undefined if it did not fail. */
const failure = (promise: Promise<unknown>) => promise.then(() => undefined, (error: unknown) => error);

describe('analysing a position', () => {
	it.each(variantIds)('finds three different legal lines in %s', async (variant) => {
		const lines = await engine.analyse({ variant, history: [] }, { milliseconds: 150 });
		expect(lines).toHaveLength(3);
		expect(new Set(lines.map(({ moves }) => moves[0])).size).toBe(3);
		for (const { moves, depth } of lines) {
			expect(depth).toBeGreaterThan(1);
			withGame(variant, undefined, (game) => playAll(game, moves.join(' ')));
		}
	});

	it('puts the best first, and counts the moves to a win', async () => {
		const [first, second, third] = await engine.analyse(winning, { milliseconds: 150 });
		expect([first.moves[0], second.moves[0]].sort()).toEqual(['e5d7', 'e5f7']);
		expect(first.score).toEqual({ kind: 'mate', value: 1 });
		expect(third.score).not.toEqual({ kind: 'mate', value: 1 });
	});

	it('says when the side to move is losing', async () => {
		// The king has to step to g8, and then the rook mates.
		const [best] = await engine.analyse({ variant: 'chess', start: '7k/8/6K1/8/8/8/8/R7 b - - 0 1', history: [] }, { milliseconds: 150 });
		expect(best.score).toEqual({ kind: 'mate', value: -1 });
	});

	it('gives fewer lines when there are fewer moves, and none when the game is over', async () => {
		const oneMove = { variant: 'chess' as const, start: '6k1/8/6K1/8/8/8/8/R7 b - - 0 1', history: [] };
		const legal = withGame('chess', oneMove.start, (game) => game.legalMoves().length);
		expect(await engine.analyse(oneMove, { milliseconds: 100, lines: 5 })).toHaveLength(legal);
		expect(await engine.analyse({ ...winning, history: [...winning.history, 'e5f7'] }, { milliseconds: 100 })).toEqual([]);
	});

	it('reports lines while it works', async () => {
		const seen: Line[][] = [];
		const lines = await engine.analyse({ variant: 'chess', history: [] }, { milliseconds: 300, onprogress: (found) => seen.push(found) });
		expect(seen.length).toBeGreaterThan(2);
		expect(seen.every((found) => found.length === 3)).toBe(true);
		expect(seen.at(-1)![0].moves[0]).toBe(lines[0].moves[0]);
	});

	it('leaves the levels as they were: one line, at the strength asked for', async () => {
		await engine.analyse(winning, { milliseconds: 50, lines: 5 });
		expect(['e5f7', 'e5d7']).toContain(await engine.bestMove('atomic', winning.history, strong));
	});
});

describe('when the engine runs out of time in the middle of a set', () => {
	type Said = [place: number, score: string, move: string];

	/** The first moves of the lines we keep, if the engine says this. */
	async function kept(...said: Said[]): Promise<string[]> {
		let hear: (line: string) => void;
		const pretend = await Engine.start({
			addMessageListener: (listener) => (hear = listener),
			postMessage(command) {
				if (command === 'uci') hear('uciok');
				if (command === 'isready') hear('readyok');
				if (!command.startsWith('go')) return;
				for (const [place, score, move] of said) hear(`info depth 9 seldepth 9 multipv ${place} score ${score} nodes 1 nps 1 tbhits 0 time 1 pv ${move}`);
				hear('bestmove e2e4');
			}
		});
		const lines = await pretend.analyse({ variant: 'chess', history: [] }, { milliseconds: 1 });
		return lines.map(({ moves }) => moves[0]);
	}

	const full: Said[] = [[1, 'cp 30', 'e2e4'], [2, 'cp 30', 'd2d4'], [3, 'cp 30', 'c2c4']];

	it('uses the last full set', async () => {
		expect(await kept(...full, [1, 'cp 40', 'd2d4'], [2, 'cp 35 upperbound', 'e2e4'], [3, 'cp 20', 'c2c4'])).toEqual(['e2e4', 'd2d4', 'c2c4']);
	});

	it('never finishes one set with a line from the next', async () => {
		// What it really said once in atomic. Joined up, these gave e2e4 twice.
		const unfinished: Said[] = [[1, 'cp 107', 'b1c3'], [2, 'cp 63', 'e2e4'], [3, 'cp 53 upperbound', 'd2d4']];
		const next: Said[] = [[1, 'cp 76 upperbound', 'b1c3'], [2, 'cp 53', 'd2d4'], [3, 'cp 63', 'e2e4']];
		expect(await kept(...full, ...unfinished, ...next)).toEqual(['e2e4', 'd2d4', 'c2c4']);
	});
});

describe('cancelling', () => {
	const long = { milliseconds: 60_000 };

	it('a new question stops an analysis, which then fails', async () => {
		const old = failure(engine.analyse({ variant: 'chess', history: [] }, long));
		const newer = engine.analyse(winning, { milliseconds: 50 });
		expect(isCancelled(await old)).toBe(true);
		expect((await newer)[0].score.kind).toBe('mate');
	}, 5000);

	it('stops an analysis or a move that has begun, and the next question still works', async () => {
		for (const ask of [
			(signal: AbortSignal) => engine.analyse({ variant: 'chess', history: [] }, { ...long, signal }),
			(signal: AbortSignal) => engine.bestMove('chess', [], { skill: 20, milliseconds: 60_000 }, undefined, signal)
		]) {
			const cancel = new AbortController();
			const old = failure(ask(cancel.signal));
			await new Promise((resolve) => setTimeout(resolve, 100));
			cancel.abort();
			expect(isCancelled(await old)).toBe(true);
			expect(['e5f7', 'e5d7']).toContain(await engine.bestMove('atomic', winning.history, strong));
		}
	}, 5000);

	it('cancelling an old question does not stop the newer one', async () => {
		const cancel = new AbortController();
		const old = failure(engine.analyse({ variant: 'chess', history: [] }, { ...long, signal: cancel.signal }));
		let count = 0;
		const newer = engine.analyse({ variant: 'chess', history: [] }, { milliseconds: 300, onprogress: () => count++ });
		cancel.abort();
		expect(isCancelled(await old)).toBe(true);
		expect(await newer).toHaveLength(3);
		expect(count).toBeGreaterThan(2);
	}, 5000);

	it('does nothing if cancelled before it starts', async () => {
		expect(isCancelled(await failure(engine.analyse(winning, { ...long, signal: AbortSignal.abort() })))).toBe(true);
	}, 5000);
});
