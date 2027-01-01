/**
 * Says how many days of puzzles are left, and fails if it is under 30. Run by .github/workflows/puzzles.yml.
 *   node scripts/puzzles/stock.ts
 *   node scripts/puzzles/stock.ts --low                  the variants that need more, as a JSON list
 *   node scripts/puzzles/stock.ts --kept <old list.json>  fails if a day in the old list is different now
 */
import { readFileSync } from 'node:fs';
import { changed, daysLeft, few, low, type Stored } from './days.ts';

const read = (path: string | URL): Stored[] => JSON.parse(readFileSync(path, 'utf8'));
const ours = (name: string) => read(new URL(`../../puzzles/${name}`, import.meta.url));
const list = ours('puzzles.json');
const [, , option, old] = process.argv;

if (option === '--low') {
	console.log(JSON.stringify(low(list, ours('approved.json'), Date.now())));
} else if (option === '--kept') {
	const before = read(old);
	const wrong = changed(before, list, Date.now());
	wrong.forEach((each) => console.error(each));
	if (wrong.length) process.exit(1);
	console.log(`All ${before.length} earlier days are as they were, and ${list.length - before.length} are new.`);
} else {
	const left = daysLeft(list, Date.now());
	console.log(`${left} days of puzzles left, until ${list.at(-1)?.date}.`);
	if (left < few) {
		console.error(`That is under ${few}. puzzles/README.md says how to add more.`);
		process.exit(1);
	}
}
