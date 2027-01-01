/**
 * Plans a month of puzzle Shorts: Monday, Wednesday and Friday, each showing that day's puzzle on the website.
 *   node month.ts plan 2027-02     writes months/2027-02.json, and blank lines for the ideas
 *   node month.ts check 2027-02    stops if anything is missing or wrong
 *   node month.ts list 2027-02     the month as a table, for the pull request
 *   node month.ts touched <commit> the months whose idea lines have changed since then
 */
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { langFor, post, type VideoLang } from './words.ts';

export interface Puzzle {
	id: string;
	variant: string;
	date: string;
	position: string;
	solution: string[];
	source: string;
}
export interface Video {
	/** The puzzle's id. */
	id: string;
	date: string;
	variant: string;
	/** When YouTube makes it public. */
	publishAt: string;
	title: string;
	description: string;
	/** What they mean, if they are in another language. Only for whoever approves them. */
	english?: { title: string; description: string };
}
/** From ideas.json and, for videos in another language, ideas-native.json. */
export interface Ideas {
	english: Record<string, string>;
	native: Record<string, string>;
}

/** 14:00 UTC is the same date nearly everywhere, from Hawaii to Japan, so the website shows the same puzzle. */
const publishTime = 'T14:00:00Z';
const weekdays = [1, 3, 5];

/** Where the month starts in each list of words, so that months differ too. */
const offset = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5));

export function plan(month: string, puzzles: Puzzle[]): Video[] {
	const [year, number] = month.split('-').map(Number);
	const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
	const dates = Array.from({ length: days }, (_, n) => `${month}-${String(n + 1).padStart(2, '0')}`).filter((date) => weekdays.includes(new Date(date).getUTCDay()));
	return dates.map((date, n) => {
		const puzzle = puzzles.find((each) => each.date === date);
		if (!puzzle) throw new Error(`There is no puzzle for ${date}. puzzles/README.md says how to add more.`);
		const lang = langFor(puzzle.variant);
		const say = (each: VideoLang) => post(each, puzzle.variant, puzzle.position.split(' ')[1] === 'w' ? 'white' : 'black', Math.ceil(puzzle.solution.length / 2), offset(month) + n);
		return {
			id: puzzle.id,
			date,
			variant: puzzle.variant,
			publishAt: date + publishTime,
			...say(lang),
			...(lang === 'en' ? {} : { english: say('en') })
		};
	});
}

/** Everything wrong with a month. Empty if it can go out. */
export function problems(month: string, videos: Video[], puzzles: Puzzle[], ideas: Ideas): string[] {
	const found: string[] = [];
	if (!videos.length) found.push('There are no videos.');
	if (new Set(videos.map(({ id }) => id)).size < videos.length) found.push('A puzzle is in the month twice.');
	videos.forEach(({ id, date, variant, publishAt, title, description }, n) => {
		const wrong = (text: string) => found.push(`${date} ${id}: ${text}`);
		const puzzle = puzzles.find((each) => each.id === id);
		if (puzzle?.date !== date || puzzle?.variant !== variant) wrong('the website shows a different puzzle that day.');
		if (!date.startsWith(month) || publishAt !== date + publishTime) wrong('the date or the publish time is wrong.');
		if (videos[n - 1]?.variant === variant) wrong('the video before it is the same variant.');
		if (!ideas.english[id]?.trim()) wrong('it needs a line in ideas.json.');
		if (langFor(variant) !== 'en' && !ideas.native[id]?.trim()) wrong('it needs a line in ideas-native.json.');
		if (!title.trim() || title.length > 100) wrong('the title must have 1 to 100 letters.');
		if (/[<>]/.test(title + description)) wrong('YouTube does not allow < or >.');
		if (/https?:|www\.|\.(com|org|net|dev|gg)\b/i.test(title + description)) wrong('no links in the title or description.');
	});
	return found;
}

/** The months with a video whose idea line is not what it was. */
export const touched = (before: Ideas, after: Ideas, months: Record<string, Video[]>): string[] =>
	Object.keys(months).filter((month) => months[month].some(({ id }) => before.english[id] !== after.english[id] || before.native[id] !== after.native[id]));

export const table = (videos: Video[], ideas: Ideas) => {
	const line = (from: Record<string, string>, id: string) => from[id]?.trim() || `**blank** (\`${id}\`)`;
	return [
		'| Date | Variant | Title | Idea |',
		'|---|---|---|---|',
		...videos.map(({ id, date, variant, title, english }) =>
			english
				? `| ${date} | ${variant} | ${title}<br>${english.title} | ${line(ideas.native, id)}<br>${line(ideas.english, id)} |`
				: `| ${date} | ${variant} | ${title} | ${line(ideas.english, id)} |`
		)
	].join('\n');
};

const here = (path: string) => new URL(path, import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(here(path), 'utf8'));
const write = (path: string, value: unknown) => writeFileSync(here(path), JSON.stringify(value, null, '\t') + '\n');

export const readIdeas = (): Ideas => ({ english: read('ideas.json'), native: read('ideas-native.json') });

export function readMonth(month: string): Video[] {
	if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new Error(`"${month}" is not a month such as 2027-02.`);
	return read(`months/${month}.json`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const [command, month = ''] = process.argv.slice(2);
	if (command === 'touched') {
		const then = (file: string) => JSON.parse(execFileSync('git', ['show', `${month}:videos/${file}`], { encoding: 'utf8' }));
		const names = readdirSync(here('months/')).filter((name) => name.endsWith('.json'));
		const months = Object.fromEntries(names.map((name) => [`videos/months/${name}`, read(`months/${name}`)]));
		console.log(touched({ english: then('ideas.json'), native: then('ideas-native.json') }, readIdeas(), months).join('\n'));
		process.exit(0);
	}
	if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new Error(`"${month}" is not a month such as 2027-02.`);
	const puzzles: Puzzle[] = read('../puzzles/puzzles.json');
	const ideas = readIdeas();
	if (command === 'plan') {
		if (existsSync(here(`months/${month}.json`))) throw new Error(`${month} is already planned.`);
		const videos = plan(month, puzzles);
		write(`months/${month}.json`, videos);
		for (const { id, english } of videos) {
			ideas.english[id] ??= '';
			if (english) ideas.native[id] ??= '';
		}
		write('ideas.json', ideas.english);
		write('ideas-native.json', ideas.native);
		console.log(table(videos, ideas));
	} else if (command === 'check') {
		const wrong = problems(month, readMonth(month), puzzles, ideas);
		for (const each of wrong) console.error(each);
		if (wrong.length) process.exit(1);
		console.log(`${month} is ready.`);
	} else if (command === 'list') console.log(table(readMonth(month), ideas));
	else if (command === 'ids') console.log(JSON.stringify(readMonth(month).map(({ id }) => id)));
	else throw new Error('Say plan, check, list or ids, then a month.');
}
