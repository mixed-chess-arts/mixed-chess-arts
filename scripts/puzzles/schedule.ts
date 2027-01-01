/**
 * Gives every approved puzzle a day after the last one, going round the variants. Days that are already set
 * stay as they are, because their videos may be on YouTube, so it is safe to run again after approving more.
 * To take puzzles out, name them, and give the first day that may change. It must be over ten days away:
 *   node scripts/puzzles/schedule.ts [--from=2027-04-01] [id ...]
 */
import { readFileSync, writeFileSync } from 'node:fs';

interface Stored {
	id: string;
	variant: string;
	date?: string;
	difficulty?: number;
	solution: string[];
	[field: string]: unknown;
}

/** Games from different traditions in turn. */
const order = ['atomic', 'xiangqi', 'chess', 'shogi', 'antichess', 'janggi', 'chaturanga'];
const day = 86_400_000;
const folder = new URL('../../puzzles/', import.meta.url);
const read = (name: string): Stored[] => JSON.parse(readFileSync(new URL(name, folder), 'utf8'));
const write = (name: string, list: Stored[]) => writeFileSync(new URL(name, folder), JSON.stringify(list, null, '\t') + '\n');

const given = process.argv.slice(2);
const from = given.find((each) => each.startsWith('--from='))?.slice(7);
const unwanted = new Set(given.filter((each) => !each.startsWith('--')));
const scheduled = read('puzzles.json');
const soon = new Date(Date.now() + 10 * day).toISOString().slice(0, 10);
if (from && from <= soon) throw new Error(`Videos are made up to eight days early, so nothing up to ${soon} can change.`);
if (unwanted.size && !from) throw new Error('To take puzzles out, also give --from.');
const fixedUntil = from ? new Date(Date.parse(from) - day).toISOString().slice(0, 10) : (scheduled.at(-1)?.date ?? '');
const fixed = scheduled.filter(({ date }) => date! <= fixedUntil);
const pool = [...scheduled.filter(({ date }) => date! > fixedUntil), ...read('approved.json')].filter(({ id }) => !unwanted.has(id));

/** The first puzzles have no difficulty, so go by their length. */
const level = ({ difficulty, solution }: Stored) => difficulty ?? Math.ceil(solution.length / 2);

const days = [...fixed];
let turn = order.indexOf(fixed.at(-1)?.variant ?? '') + 1;
if (!fixed.some(({ variant }) => variant !== 'chess')) turn = 0;
for (;;) {
	const last = days.at(-1);
	const stocked = order.filter((variant) => pool.some((puzzle) => puzzle.variant === variant));
	// With few variants left it would hardly be a rotation. Keep the rest for when there are more.
	if (stocked.length < 4) break;
	const date = new Date(last ? Date.parse(last.date!) + day : Date.now());
	// Seven variants in seven days would give each its own weekday for ever, and the videos come out on
	// only three of them. So slip by one every Monday.
	if (date.getUTCDay() === 1) turn++;
	while (!stocked.includes(order[turn % order.length]) || order[turn % order.length] === last?.variant) turn++;
	const choices = pool.filter(({ variant }) => variant === order[turn % order.length]);
	const next = choices.find((puzzle) => level(puzzle) === (days.length % 3) + 1) ?? choices[0];
	pool.splice(pool.indexOf(next), 1);
	const { id, variant, date: _, ...rest } = next;
	days.push({ id, variant, date: date.toISOString().slice(0, 10), ...rest });
	turn++;
}
write('puzzles.json', days);
write('approved.json', pool.map(({ date: _, ...puzzle }) => puzzle as Stored));
console.log(`${days.length - fixed.length} days scheduled, the last on ${days.at(-1)?.date}. ${pool.length} puzzles left over.`);
