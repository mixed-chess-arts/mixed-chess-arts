/**
 * Says how many days of puzzles are left, and fails if it is under 30. Run by .github/workflows/puzzles.yml.
 *   node scripts/puzzles/stock.ts --low   the variants that need more, as a JSON list
 */
import { readFileSync } from 'node:fs';

interface Stored {
	variant: string;
	date?: string;
}
const read = (name: string): Stored[] => JSON.parse(readFileSync(new URL(`../../puzzles/${name}`, import.meta.url), 'utf8'));
const today = new Date().toISOString().slice(0, 10);
const list = read('puzzles.json');
const left = list.filter(({ date }) => date! > today);

if (process.argv[2] === '--low') {
	// Each variant comes up about once a week, so this is about ten weeks.
	const enough = 10;
	const have = [...left, ...read('approved.json')];
	const low = [...new Set(list.map(({ variant }) => variant))].filter((variant) => have.filter((each) => each.variant === variant).length < enough);
	console.log(JSON.stringify(low));
} else {
	console.log(`${left.length} days of puzzles left, until ${list.at(-1)?.date}.`);
	if (left.length < 30) {
		console.error('That is under 30. puzzles/README.md says how to add more.');
		process.exit(1);
	}
}
