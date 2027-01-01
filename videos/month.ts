/**
 * Plans a month of puzzle Shorts: Monday, Wednesday and Friday, each showing that day's puzzle on the website.
 *   node month.ts plan 2027-02     writes months/2027-02.json, and a blank line in ideas.json for each
 *   node month.ts check 2027-02    stops if anything is missing or wrong
 *   node month.ts list 2027-02     the month as a table, for the pull request
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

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
}
export type Ideas = Record<string, string>;

const names: Record<string, { short: string; long: string; about: string; tag: string }> = {
	atomic: { short: 'Atomic chess', long: 'Atomic chess', about: 'In atomic chess every capture explodes. Blow up the enemy king and you win.', tag: '#atomicchess' },
	antichess: { short: 'Antichess', long: 'Antichess', about: 'In antichess you win by losing all your pieces, and if you can take, you must.', tag: '#antichess' },
	chess: { short: 'Chess', long: 'Chess', about: 'This one comes from a real game.', tag: '#chesspuzzle' },
	chaturanga: { short: 'Chaturanga', long: 'Chaturanga (ancient Indian chess)', about: 'Chaturanga is the old Indian game that chess grew from.', tag: '#chaturanga' },
	xiangqi: { short: 'Xiangqi', long: 'Xiangqi (Chinese chess)', about: 'Xiangqi is Chinese chess. The pieces sit on the lines, and a river runs across the middle.', tag: '#xiangqi' },
	janggi: { short: 'Janggi', long: 'Janggi (Korean chess)', about: 'Janggi is Korean chess. The king and his guards never leave the palace.', tag: '#janggi' },
	shogi: { short: 'Shogi', long: 'Shogi (Japanese chess)', about: 'Shogi is Japanese chess. Pieces you capture can come back on your side.', tag: '#shogi' }
};

/** 14:00 UTC is the same date nearly everywhere, from Hawaii to Japan, so the website shows the same puzzle. */
const publishTime = 'T14:00:00Z';
const weekdays = [1, 3, 5];

interface Words {
	short: string;
	long: string;
	side: string;
	goal: string;
	/** The goal after a verb: "a win in two", but "checkmate in two". */
	aGoal: string;
}
const titles: ((w: Words) => string)[] = [
	({ long, goal }) => `Can you find the ${goal}? ${long}`,
	({ long, side }) => `${long} puzzle: ${side} to move and win`,
	({ short, aGoal }) => `One move forces ${aGoal}. Can you see it? ${short} puzzle`,
	({ long }) => `10 seconds to solve this. ${long}`,
	({ short, side }) => `${short}: what would you play as ${side}?`,
	({ long, goal }) => `${long} puzzle, ${goal}`
];
const openings: ((w: Words) => string)[] = [
	({ side, goal }) => `${side} to move. There is a forced ${goal}, and only one first move does it in time.`,
	({ side, aGoal }) => `You are ${side}. Find the move that forces ${aGoal}.`,
	({ side, goal }) => `Ten seconds on the clock, ${side} to move, ${goal}. Pause if you want longer.`,
	({ side, goal }) => `How fast can you see it? ${side} to move, ${goal}.`
];
const endings = [
	'Did you find it? Tell me how long it took.',
	'What was the first move you looked at?',
	'Which variant should I do more of?',
	'Did you see it before the clock ran out?',
	'If you found a different move, tell me which.'
];

/** Where the month starts in each list of words, so that months differ too. */
const offset = (month: string) => Number(month.slice(0, 4)) * 12 + Number(month.slice(5));

export function plan(month: string, puzzles: Puzzle[]): Video[] {
	const [year, number] = month.split('-').map(Number);
	const days = new Date(Date.UTC(year, number, 0)).getUTCDate();
	const dates = Array.from({ length: days }, (_, n) => `${month}-${String(n + 1).padStart(2, '0')}`).filter((date) => weekdays.includes(new Date(date).getUTCDay()));
	return dates.map((date, n) => {
		const puzzle = puzzles.find((each) => each.date === date);
		if (!puzzle) throw new Error(`There is no puzzle for ${date}. puzzles/README.md says how to add more.`);
		const { short, long, about, tag } = names[puzzle.variant];
		const moves = ['', 'one', 'two', 'three'][Math.ceil(puzzle.solution.length / 2)];
		const win = puzzle.variant === 'atomic' || puzzle.variant === 'antichess';
		const goal = `${win ? 'win' : 'checkmate'} in ${moves}`;
		const words = { short, long, side: puzzle.position.split(' ')[1] === 'w' ? 'White' : 'Black', goal, aGoal: win ? `a ${goal}` : goal };
		const at = offset(month) + n;
		const pick = <T>(list: T[]) => list[at % list.length];
		return {
			id: puzzle.id,
			date,
			variant: puzzle.variant,
			publishAt: date + publishTime,
			title: pick(titles)(words),
			description: [pick(openings)(words), about, pick(endings), `#shorts ${tag} #mixedchessarts`].join('\n\n')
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
		if (!ideas[id]?.trim()) wrong('it needs a line in ideas.json.');
		if (!title.trim() || title.length > 100) wrong('the title must have 1 to 100 letters.');
		if (/[<>]/.test(title + description)) wrong('YouTube does not allow < or >.');
		if (/https?:|www\.|\.(com|org|net|dev|gg)\b/i.test(title + description)) wrong('no links in the title or description.');
	});
	return found;
}

export const table = (videos: Video[], ideas: Ideas) =>
	['| Date | Variant | Title | Idea |', '|---|---|---|---|', ...videos.map(({ id, date, variant, title }) => `| ${date} | ${variant} | ${title} | ${ideas[id]?.trim() || `**blank** (\`${id}\`)`} |`)].join('\n');

const here = (path: string) => new URL(path, import.meta.url);
const read = (path: string) => JSON.parse(readFileSync(here(path), 'utf8'));
const write = (path: string, value: unknown) => writeFileSync(here(path), JSON.stringify(value, null, '\t') + '\n');

export function readMonth(month: string): Video[] {
	if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new Error(`"${month}" is not a month such as 2027-02.`);
	return read(`months/${month}.json`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
	const [command, month = ''] = process.argv.slice(2);
	if (!/^20\d\d-(0[1-9]|1[0-2])$/.test(month)) throw new Error(`"${month}" is not a month such as 2027-02.`);
	const puzzles: Puzzle[] = read('../puzzles/puzzles.json');
	const ideas: Ideas = read('ideas.json');
	if (command === 'plan') {
		if (existsSync(here(`months/${month}.json`))) throw new Error(`${month} is already planned.`);
		const videos = plan(month, puzzles);
		write(`months/${month}.json`, videos);
		for (const { id } of videos) ideas[id] ??= '';
		write('ideas.json', ideas);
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
