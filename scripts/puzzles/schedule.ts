/**
 * Gives every approved puzzle a day, going round the variants. It never changes today, tomorrow or
 * the past, so it is safe to run again after approving more. To take puzzles out first, name them:
 *   node scripts/puzzles/schedule.ts [id ...]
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

const unwanted = new Set(process.argv.slice(2));
// It is already tomorrow somewhere, so leave a day to spare.
const fixedUntil = new Date(Date.now() + 2 * day).toISOString().slice(0, 10);
const scheduled = read('puzzles.json');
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
	while (!stocked.includes(order[turn % order.length]) || order[turn % order.length] === last?.variant) turn++;
	const choices = pool.filter(({ variant }) => variant === order[turn % order.length]);
	const next = choices.find((puzzle) => level(puzzle) === (days.length % 3) + 1) ?? choices[0];
	pool.splice(pool.indexOf(next), 1);
	const date = new Date(last ? Date.parse(last.date!) + day : Date.now()).toISOString().slice(0, 10);
	const { id, variant, date: _, ...rest } = next;
	days.push({ id, variant, date, ...rest });
	turn++;
}
write('puzzles.json', days);
write('approved.json', pool.map(({ date: _, ...puzzle }) => puzzle as Stored));
console.log(`${days.length - fixed.length} days scheduled, the last on ${days.at(-1)?.date}. ${pool.length} puzzles left over.`);
