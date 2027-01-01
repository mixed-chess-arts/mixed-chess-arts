/**
 * Gives every approved puzzle a day after the last one, going round the variants. Days already set
 * stay as they are, because videos of them may be on YouTube, so it is safe to run again after approving more.
 * To take puzzles out, name them, and give the first day that may change. It must be over ten days away:
 *   node scripts/puzzles/schedule.ts [--from=2027-04-01] [id ...]
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { giveDays, type Stored } from './days.ts';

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

const fixed = from ? scheduled.filter(({ date }) => date! < from) : scheduled;
const spare = [...scheduled.slice(fixed.length), ...read('approved.json')].filter(({ id }) => !unwanted.has(id));
const { days, left } = giveDays(fixed, spare, Date.now());
write('puzzles.json', days);
write('approved.json', left.map(({ date: _, ...puzzle }) => puzzle as Stored));
console.log(`${days.length - fixed.length} days scheduled, the last on ${days.at(-1)?.date}. ${left.length} puzzles left over.`);
