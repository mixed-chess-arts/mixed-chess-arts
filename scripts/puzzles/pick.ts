/**
 * Chooses the best of the judged puzzles and rates them. Leaves out unfair ones, near copies, and
 * any already in the files named after the count.
 *   node scripts/puzzles/pick.ts <how many> [puzzles.json ...] < judged.jsonl > puzzles/waiting.json
 */
import { readFileSync } from 'node:fs';
import { features, type Found } from './features.ts';

/** A wrong move worth this much or more, in hundredths of a pawn, wins too. */
const alsoWins = 200;
const [wanted, ...files] = process.argv.slice(2);
const taken = new Set(files.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')).map(({ source }: Found) => source.split('#')[0])));

const why: Record<string, number> = {};
const reject = (reason: string) => void (why[reason] = (why[reason] ?? 0) + 1);

const good = readFileSync(0, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as Found & { second: number }).flatMap((puzzle) => {
	const about = features(puzzle);
	const reason = about.unfit ?? (puzzle.second >= alsoWins ? 'another move wins too' : taken.has(puzzle.source.split('#')[0]) ? 'already used' : null);
	if (reason) return reject(reason) ?? [];
	return [{ puzzle, ...about }];
});

// The best first: surprising moves in full positions, from stronger players. In antichess most replies
// are forced, so one that leaves a choice is worth more.
const merit = (p: (typeof good)[number]) =>
	(p.quiet ? 3 : 0) + (p.puzzle.variant === 'antichess' && p.replies > 1 ? 2 : 0) + (p.given <= -3 ? 2 : 0) + Math.min(p.replies, 20) / 10 + p.count / 16 + (p.puzzle.elo - 1700) / 400 - Math.max(0, p.puzzle.second) / 200;
good.sort((a, b) => merit(b) - merit(a));
const used = new Set<string>();
const fresh = good.filter(({ copies }) => {
	if (copies.some((each) => used.has(each))) return reject('near copy');
	copies.forEach((each) => used.add(each));
	return true;
});

// Take each difficulty in turn, and avoid starting with the same piece twice running.
const picked: typeof good = [];
for (let n = 0; picked.length < Number(wanted) && fresh.length; n++) {
	const fits = fresh.filter((each) => each.difficulty === (n % 3) + 1);
	if (!fits.length) continue;
	const next = fits.find((each) => each.first !== picked.at(-1)?.first) ?? fits[0];
	picked.push(next);
	fresh.splice(fresh.indexOf(next), 1);
}
console.error('left out:', why, 'fit to use:', fresh.length + picked.length);
for (const { puzzle, difficulty, own, first, choices, replies, count } of picked) console.error({ level: difficulty, own, first, choices, replies, count, second: puzzle.second, elo: puzzle.elo, line: puzzle.solution.join(' ') });
const ready = picked.map(({ puzzle: { variant, position, solution, source, setup }, difficulty }) => ({
	id: `${variant}-${source.split('/').at(-1)!.replace('#', '-')}`,
	variant,
	position,
	solution,
	difficulty,
	source,
	setup
}));
console.log(JSON.stringify(ready, null, '\t'));
