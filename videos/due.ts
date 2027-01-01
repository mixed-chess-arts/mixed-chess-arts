/**
 * Works out which puzzle Shorts to make now: Monday, Wednesday and Friday of the next eight days, each showing
 * that day's puzzle on the website, if it is not on YouTube yet.
 *   node due.ts <uploads.json>         their ids, as a JSON list
 *   node due.ts <uploads.json> --list  a table, for the run's summary
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { Puzzle, Video } from './month.ts';
import type { Log } from './upload.ts';
import { langFor, post } from './words.ts';

/** 14:00 UTC is the same date nearly everywhere, from Hawaii to Japan, so the website shows the same puzzle. */
const publishTime = 'T14:00:00Z';
const weekdays = [1, 3, 5];
/** Far enough that a day that fails is tried again about seven times before it is due. */
export const daysAhead = 8;
const hour = 3_600_000;
const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);

/** Which of the ways to say things a day uses. It counts on through the month, and each month starts one further. */
function turn(date: string): number {
	const [year, month, day] = date.split('-').map(Number);
	const before = Array.from({ length: day - 1 }, (_, n) => new Date(Date.UTC(year, month - 1, n + 1)).getUTCDay()).filter((each) => weekdays.includes(each)).length;
	return year * 12 + month + before;
}

export function videoFor({ id, variant, date, position, solution }: Puzzle): Video {
	const words = post(langFor(variant), variant, position.split(' ')[1] === 'w' ? 'white' : 'black', Math.ceil(solution.length / 2), turn(date));
	return { id, date, variant, publishAt: date + publishTime, ...words };
}

/** The videos to make and send now, soonest first. Throws if a day has no puzzle. */
export function due(now: number, puzzles: Puzzle[], log: Log): Video[] {
	const dates = Array.from({ length: daysAhead + 1 }, (_, n) => isoDate(now + n * 24 * hour)).filter(
		// Rendering takes a while, and YouTube publishes at once if the time has passed.
		(date) => weekdays.includes(new Date(date).getUTCDay()) && Date.parse(date + publishTime) > now + 2 * hour
	);
	return dates
		.map((date) => {
			const puzzle = puzzles.find((each) => each.date === date);
			if (!puzzle) throw new Error(`There is no puzzle for ${date}. puzzles/README.md says how to add more.`);
			return videoFor(puzzle);
		})
		.filter(({ id }) => !log[id]);
}

export const readPuzzles = (): Puzzle[] => JSON.parse(readFileSync(new URL('../puzzles/puzzles.json', import.meta.url), 'utf8'));

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const [records, list] = process.argv.slice(2);
	const videos = due(Date.now(), readPuzzles(), JSON.parse(readFileSync(records, 'utf8')));
	if (!list) console.log(JSON.stringify(videos.map(({ id }) => id)));
	else console.log(['| Date | Variant | Title |', '|---|---|---|', ...videos.map(({ date, variant, title }) => `| ${date} | ${variant} | ${title} |`)].join('\n'));
}
