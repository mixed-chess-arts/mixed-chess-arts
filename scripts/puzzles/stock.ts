/** Fails if fewer than 30 days of puzzles are left. Run by .github/workflows/puzzles.yml. */
import { readFileSync } from 'node:fs';

const enough = 30;
const list: { date: string }[] = JSON.parse(readFileSync(new URL('../../puzzles/puzzles.json', import.meta.url), 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const left = list.filter(({ date }) => date > today).length;
console.log(`${left} days of puzzles left, until ${list.at(-1)?.date}.`);
if (left < enough) {
	console.error(`That is under ${enough}. puzzles/README.md says how to add more.`);
	process.exit(1);
}
