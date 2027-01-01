/**
 * Chooses the best of the judged puzzles and rates them. Leaves out unfair ones, near copies, and
 * any already in the files named after the count.
 *   node scripts/puzzles/pick.ts <how many> [puzzles.json ...] < judged.jsonl > puzzles/waiting.json
 */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { piecesIn } from '../../src/lib/rules/position.ts';
import { features, type Found } from './features.ts';

/** A wrong move worth this much or more, in hundredths of a pawn, wins too. */
const alsoWins = 200;
/**
 * In a checkmate puzzle the solver is usually far ahead anyway, so there, as in printed problems, a
 * wrong move is only one too many if it also forces checkmate.
 */
const limit = ({ source }: Found) => (source === 'self-play' ? 100_000 : alsoWins);
const [wanted, ...files] = process.argv.slice(2);
/** Two puzzles from one game are too alike. Self-play games have no address, so compare positions. */
const origin = ({ source, position }: Found) => (source === 'self-play' ? position : source.split('#')[0]);
const taken = new Set(files.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')).map(origin)));

const why: Record<string, number> = {};
const reject = (reason: string) => void (why[reason] = (why[reason] ?? 0) + 1);

const good = readFileSync(0, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line) as Found & { second: number }).flatMap((puzzle) => {
	const about = features(puzzle);
	const reason = about.unfit ?? (puzzle.second >= limit(puzzle) ? 'another move wins too' : taken.has(origin(puzzle)) ? 'already used' : null);
	if (reason) return reject(reason) ?? [];
	return [{ puzzle, ...about }];
});

// The best first: surprising moves in full positions, from stronger players. In antichess most replies
// are forced, so one that leaves a choice is worth more.
const merit = (p: (typeof good)[number]) =>
	(p.quiet ? 3 : 0) - (p.puzzle.source === 'self-play' ? Math.max(p.ahead, -1) * 2 : 0) + (p.puzzle.variant === 'antichess' && p.replies > 1 ? 2 : 0) + (p.given <= -3 ? 2 : 0) + Math.min(p.replies, 20) / 10 + p.count / 16 + (p.puzzle.elo - 1700) / 400 - Math.min(Math.max(0, p.puzzle.second) / 200, 5);
good.sort((a, b) => merit(b) - merit(a));
/** Whether most of the pieces stand on the same squares, as they do twice in one game. */
function alike(a: string, b: string): boolean {
	const [one, two] = [piecesIn(a), piecesIn(b)];
	let same = 0;
	for (const [square, piece] of one) if (two.get(square) === piece) same++;
	return same > 0.7 * Math.max(one.size, two.size);
}
const kept: string[] = [];
const used = new Set<string>();
const fresh = good.filter(({ copies, puzzle: { position } }) => {
	if (copies.some((each) => used.has(each)) || kept.some((each) => alike(each, position))) return reject('near copy');
	kept.push(position);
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
const ready = picked.map(({ puzzle: { variant, position, solution, source, setup }, difficulty, allChecks }) => ({
	id: `${variant}-${source === 'self-play' ? createHash('sha256').update(position).digest('hex').slice(0, 8) : source.split('/').at(-1)!.replace('#', '-')}`,
	variant,
	position,
	solution,
	difficulty,
	...(variant === 'shogi' && !allChecks ? { quiet: true } : {}),
	source,
	setup
}));
console.log(JSON.stringify(ready, null, '\t'));
