/**
 * Adds `second`: how good the engine thinks the best wrong first move is for the solver, in
 * hundredths of a pawn, or 100000 if it also wins by force. A fair puzzle needs this to be low.
 * Skips puzzles that are unfit for another reason.
 *   node scripts/puzzles/second.ts <part> <parts> < found.jsonl > judged.jsonl
 */
import { readFileSync } from 'node:fs';
import { analyse } from './analyse.ts';
import { features } from './features.ts';

const [part, parts] = process.argv.slice(2).map(Number);
const lines = readFileSync(0, 'utf8').split('\n').filter(Boolean).filter((_, n) => n % parts === part);
for (const line of lines) {
	const puzzle = JSON.parse(line);
	if (features(puzzle).unfit) continue;
	const best = await analyse(puzzle.variant, puzzle.position, 'depth 14 movetime 4000');
	// If the engine prefers another move, or never saw the answer, `others` shows that too.
	const others = best.filter(({ move }) => move !== puzzle.solution[0]).map(({ score }) => score);
	console.log(JSON.stringify({ ...puzzle, second: others.length ? Math.max(...others) : null }));
}
process.exit(0);
