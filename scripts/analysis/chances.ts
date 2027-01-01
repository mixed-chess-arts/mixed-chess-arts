/**
 * Measures what an engine score is worth in each variant, for src/lib/analysis/chance.ts. A score of
 * +200 nearly wins one game and means little in another, so play games and count who wins.
 *   node scripts/analysis/chances.ts atomic <seconds> <file>
 * Both sides play quickly and make mistakes, as people do. Each game is added to the file, so several can
 * run at once and share one. Then it prints the steepness that fits every game in the file, and each half
 * of them alone: if the halves disagree, play more. Positions in one game go together, so count games.
 */
import { appendFileSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { startEngine } from '../../src/lib/engine/testing.ts';
import type { VariantId } from '../../src/lib/rules/types.ts';

const variant = process.argv[2] as VariantId;
const stop = Date.now() + Number(process.argv[3]) * 1000;
const file = process.argv[4];
const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();
const engine = await startEngine();

while (Date.now() < stop) {
	const board = new ffish.Board(variant);
	const history: string[] = [];
	const scores: number[] = [];
	const offset = Math.floor(Math.random() * 10);
	while (!board.isGameOver(true) && history.length < 300) {
		const legal = board.legalMoves().split(' ').filter(Boolean);
		if (history.length >= 6 && history.length % 10 === offset) {
			const [best] = await engine.analyse({ variant, history }, { milliseconds: 30, lines: 1 });
			if (best?.score.kind === 'centipawns') scores.push(board.turn() ? best.score.value : -best.score.value);
		}
		let move = legal[Math.floor(Math.random() * legal.length)];
		if (history.length >= 6 && Math.random() > 0.03) {
			const chosen = await engine.bestMove(variant, history, { skill: 8, depth: 5 });
			if (legal.includes(chosen)) move = chosen;
		}
		board.push(move);
		history.push(move);
	}
	const result = board.result(true);
	const got = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
	// A game still going when time ran out would count as a draw, so leave it out.
	if (board.isGameOver(true) || history.length >= 300) appendFileSync(file, JSON.stringify({ got, scores }) + '\n');
	board.delete();
}

interface Played {
	/** What White got in the end: 1, 0.5 or 0. */
	got: number;
	/** White's score every ten moves. */
	scores: number[];
}
const games: Played[] = readFileSync(file, 'utf8').trim().split('\n').map((line) => JSON.parse(line));
const chance = (score: number, steepness: number) => 1 / (1 + Math.exp(-steepness * score));

/** The curve that best explains what happened. */
function fit(some: Played[]): number {
	const misfit = (steepness: number) => {
		let sum = 0;
		for (const { got, scores } of some)
			for (const score of scores) {
				const p = Math.min(1 - 1e-9, Math.max(1e-9, chance(score, steepness)));
				sum -= got * Math.log(p) + (1 - got) * Math.log(1 - p);
			}
		return sum;
	};
	let best = { steepness: 0, misfit: Infinity };
	for (let steepness = 0.0001; steepness < 0.02; steepness += 0.0001) {
		const now = misfit(steepness);
		if (now < best.misfit) best = { steepness, misfit: now };
	}
	return best.steepness;
}
const best = fit(games);
const halves = [0, 1].map((half) => fit(games.filter((_, n) => n % 2 === half)).toFixed(4));
console.log(`${variant}: steepness ${best.toFixed(4)}, halves ${halves.join(' and ')}, ${games.length} games, ${games.filter(({ got }) => got === 0.5).length} draws`);

const seen = games.flatMap(({ got, scores }) => scores.map((score) => ({ got, score })));
const edges = [-Infinity, -800, -400, -150, 150, 400, 800, Infinity];
for (let n = 1; n < edges.length; n++) {
	const some = seen.filter(({ score }) => score >= edges[n - 1] && score < edges[n]);
	if (!some.length) continue;
	const mean = (values: number[]) => (values.reduce((sum, each) => sum + each, 0) / values.length).toFixed(2);
	console.log(`  ${edges[n - 1]} to ${edges[n]}: won ${mean(some.map(({ got }) => got))}, curve ${mean(some.map(({ score }) => chance(score, best)))} (${some.length})`);
}
process.exit(0);
