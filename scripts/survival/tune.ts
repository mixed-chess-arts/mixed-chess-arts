/**
 * Makes the ladder in src/lib/survival/ladder.ts, by having the computer play itself.
 *   nice node scripts/survival/tune.ts <players at once> <variant>...
 * It writes results/<variant>.json, and carries on from there if it was stopped. Copy the steps into ladder.ts by hand. README.md explains how it works.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import type { VariantId } from '../../src/lib/rules/types.ts';
import type { Step } from '../../src/lib/survival/ladder.ts';
import type { Score } from './games.ts';
import { startPool } from './pool.ts';

/** How many steps to make. The last one in ladder.ts, full strength, is added by hand. */
const count = 12;
/** In Elo points: the stronger of two players this far apart scores 67.5%. */
const gap = 127;
/** What a step may score against the one below. */
const fine = { from: 0.64, to: 0.71 };

/**
 * Ways to play, from weakest to strongest, and how often each plays a random move. A step uses the first
 * one that is strong enough, so early challengers are weak all the time, not brilliant half the time.
 */
const usual = [
	{ skill: -20, depth: 1, randomness: [0.8, 0.6, 0.4, 0.2, 0] },
	{ skill: 0, depth: 2, randomness: [0.7, 0.5, 0.3, 0.15, 0] },
	// A few random moves stay in, or it would play the same game every time.
	{ skill: 20, depth: 4, randomness: [0.4, 0.3, 0.2, 0.1, 0.05] },
	{ skill: 20, depth: 6, randomness: [0.2, 0.1, 0.05] }
];
/** In these two, one random move can lose at once, and looking a little further ahead gains little. */
const deep = [...usual, { skill: 20, depth: 8, randomness: [0.1, 0.05] }, { skill: 20, depth: 10, randomness: [0.05, 0.02] }, { skill: 20, depth: 12, randomness: [0.03, 0.01] }];
const stylesOf = (variant: VariantId) => (variant === 'antichess' || variant === 'atomic' ? deep : usual);

interface Point extends Step {
	strength: number;
}

const pool = await startPool(Number(process.argv[2]));
const folder = new URL('results/', import.meta.url);
const share = ({ won, drawn, lost }: Score) => (won + drawn / 2) / (won + drawn + lost);

/** Everyone plays those near them in the list, and the results give each a strength. This is the usual Bradley-Terry model. */
async function measure(variant: VariantId): Promise<Point[]> {
	const games = 16;
	const near = 6;
	const steps: Step[] = stylesOf(variant).flatMap(({ skill, depth, randomness }) => randomness.map((each) => ({ randomness: each, skill, depth })));
	const points = steps.map(() => steps.map(() => 0));
	await Promise.all(
		steps.flatMap((lower, i) =>
			steps.slice(i + 1, i + 1 + near).map(async (upper, n) => {
				const score = share(await pool.play({ variant, lower, upper }, games)) * games;
				points[i + 1 + n][i] = score;
				points[i][i + 1 + n] = games - score;
			})
		)
	);
	const strength = steps.map(() => 0);
	for (let round = 0; round < 4000; round++) {
		for (let i = 0; i < steps.length; i++) {
			let [got, expected, spread] = [0, 0, 0];
			for (let j = 0; j < steps.length; j++) {
				if (i === j || Math.abs(i - j) > near) continue;
				const chance = 1 / (1 + 10 ** ((strength[j] - strength[i]) / 400));
				got += points[i][j] + 0.1; // a tenth of a game each way, so that nobody is infinitely strong
				expected += (games + 0.2) * chance;
				spread += (games + 0.2) * chance * (1 - chance);
			}
			strength[i] += Math.max(-50, Math.min(50, ((got - expected) / spread) * 87));
		}
	}
	return steps.map((step, i) => ({ ...step, strength: Math.round(strength[i] - strength[0]) }));
}

/** One line per style, which only ever goes up as the random moves go down. */
function smooth(variant: VariantId, points: Point[]): Point[][] {
	return stylesOf(variant).map(({ skill, depth }) => {
		const own = points.filter((point) => point.skill === skill && point.depth === depth);
		// Neighbours in the wrong order both get their average, until none are.
		const groups = own.map(({ strength }) => [strength]);
		const mean = (group: number[]) => group.reduce((a, b) => a + b) / group.length;
		for (let n = 1; n < groups.length; ) {
			if (mean(groups[n - 1]) <= mean(groups[n])) n++;
			else {
				groups[n - 1].push(...groups.splice(n, 1)[0]);
				n = Math.max(1, n - 1);
			}
		}
		const levelled = groups.flatMap((group) => group.map(() => mean(group)));
		const line = own.map((point, n) => ({ ...point, strength: levelled[n] + n * 0.01 }));
		// Guess one weaker point, so that each style overlaps the one before. Playing the step corrects the guess.
		const [first, second] = line;
		const weaker = { ...first, randomness: 2 * first.randomness - second.randomness, strength: 2 * first.strength - second.strength };
		return weaker.randomness < 1 ? [weaker, ...line] : line;
	});
}

/** The first style, counting from `from`, that reaches this strength, and how many random moves that takes. */
function stepAt(lines: Point[][], strength: number, from: number): { step: Step; reached: boolean; index: number } {
	for (const [index, line] of lines.entries()) {
		if (index < from || strength > line.at(-1)!.strength) continue;
		const n = Math.max(1, line.findIndex((point) => point.strength >= strength));
		const [low, high] = [line[n - 1], line[n]];
		const part = Math.max(0, (strength - low.strength) / (high.strength - low.strength));
		const randomness = Math.round((low.randomness + (high.randomness - low.randomness) * part) * 100) / 100;
		return { step: { randomness, skill: low.skill, depth: low.depth }, reached: true, index };
	}
	const { strength: _, ...step } = lines.at(-1)!.at(-1)!;
	return { step, reached: false, index: lines.length - 1 };
}

async function climb(variant: VariantId): Promise<void> {
	const file = new URL(`${variant}.json`, folder);
	const old = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {};
	const strengths: Point[] = old.strengths ?? (await measure(variant));
	const lines = smooth(variant, strengths);

	const steps: { step: Step; strength: number; score?: Score; share?: number }[] = old.steps ?? [{ step: { randomness: 0.8, skill: -20, depth: 1 }, strength: 0 }];
	const save = () => writeFileSync(file, JSON.stringify({ variant, strengths, steps }, null, '\t') + '\n');
	save();

	while (steps.length < count) {
		const { step: lower, strength: below } = steps.at(-1)!;
		/** How far the real gap was from the one we expected, for each try, by style. */
		const tries: { at: number; off: number; games: number; style: string }[] = [];
		let at = below + gap;
		/** It never goes back to an earlier style, or it could swing between two for ever. */
		let from = lines.findIndex(([{ skill, depth }]) => skill === lower.skill && depth === lower.depth);
		for (let n = 0; ; n++) {
			const { step, reached, index } = stepAt(lines, at, from);
			from = index;
			const games = n < 1 ? 120 : 480;
			const score = await pool.play({ variant, lower, upper: step }, games);
			const won = Math.max(0.02, Math.min(0.98, share(score)));
			const good = won >= fine.from && won <= fine.to;
			console.log(`${variant} ${steps.length + 1}: ${JSON.stringify(step)} ${score.won}/${score.drawn}/${score.lost} ${(won * 100).toFixed(1)}%`);
			if (games === 480 && (good || n >= 6 || (!reached && won < fine.from))) {
				steps.push({ step, strength: Math.round(at), score, share: Math.round(won * 1000) / 1000 });
				break;
			}
			const style = `${step.skill}/${step.depth}`;
			tries.push({ at, off: 400 * Math.log10(won / (1 - won)) - (at - below), games, style });
			const same = tries.filter((each) => each.style === style);
			const off = same.reduce((sum, each) => sum + each.off * each.games, 0) / same.reduce((sum, each) => sum + each.games, 0);
			at = Math.max(below + 5, below + gap - off);
		}
		save();
	}
}

mkdirSync(folder, { recursive: true });
await Promise.all((process.argv.slice(3) as VariantId[]).map(climb));
pool.close();
