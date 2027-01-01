/** Decides which puzzle gets which day. No files and no clock here, so tests can pretend it is any date. */

export interface Stored {
	id: string;
	variant: string;
	date?: string;
	difficulty?: number;
	solution: string[];
	[field: string]: unknown;
}

/** Games from different traditions in turn. */
export const order = ['atomic', 'xiangqi', 'chess', 'shogi', 'antichess', 'janggi', 'chaturanga'];
/** Fewer days left than this, and the list is filled up to `full`. */
export const few = 30;
export const full = 90;

const day = 86_400_000;
const isoDate = (time: number) => new Date(time).toISOString().slice(0, 10);
/** Today where the day starts first, 14 hours ahead of UTC. Someone may already be solving that day's puzzle. */
const newestToday = (now: number) => isoDate(now + 14 * 3_600_000);
/** The first day that nobody has reached yet. */
export const firstFree = (now: number) => isoDate(Date.parse(newestToday(now)) + day);

export const daysLeft = (scheduled: Stored[], now: number) => scheduled.filter(({ date }) => date! > isoDate(now)).length;

/** The variants to find more of. Each comes up about once a week, so ten is about ten weeks. */
export function low(scheduled: Stored[], spare: Stored[], now: number): string[] {
	const enough = daysLeft(scheduled, now) < few ? Math.ceil(full / order.length) : 10;
	const have = [...scheduled.filter(({ date }) => date! > isoDate(now)), ...spare];
	return order.filter((variant) => have.filter((each) => each.variant === variant).length < enough);
}

/** The first puzzles have no difficulty, so go by their length. */
const level = ({ difficulty, solution }: Stored) => difficulty ?? Math.ceil(solution.length / 2);

/** Gives puzzles from `spare` the days after the last one, going round the variants. Every day in `fixed` stays as it is. */
export function giveDays(fixed: Stored[], spare: Stored[], now: number): { days: Stored[]; left: Stored[] } {
	const days = [...fixed];
	const left = [...spare];
	let turn = order.indexOf(fixed.at(-1)?.variant ?? '') + 1;
	if (!fixed.some(({ variant }) => variant !== 'chess')) turn = 0;
	for (;;) {
		const last = days.at(-1);
		const stocked = order.filter((variant) => variant !== last?.variant && left.some((puzzle) => puzzle.variant === variant));
		// With few variants left it would hardly be a rotation, so keep the rest for when there are more.
		// When days are running out, any puzzle that is not the same variant twice running is better than none.
		const variants = new Set(left.map(({ variant }) => variant)).size;
		if (!stocked.length || (variants < 4 && daysLeft(days, now) >= few)) break;
		// If the list ran out, carry on from the first free day. Days that have passed are never filled in.
		const next = last ? isoDate(Date.parse(last.date!) + day) : '';
		const date = next > firstFree(now) ? next : firstFree(now);
		// Seven variants in seven days would give each its own weekday for ever, and videos come out on
		// only three of them. So slip by one every Monday.
		if (new Date(date).getUTCDay() === 1) turn++;
		while (!stocked.includes(order[turn % order.length])) turn++;
		const choices = left.filter(({ variant }) => variant === order[turn % order.length]);
		const chosen = choices.find((puzzle) => level(puzzle) === (days.length % 3) + 1) ?? choices[0];
		left.splice(left.indexOf(chosen), 1);
		const { id, variant, date: _, ...rest } = chosen;
		days.push({ id, variant, date, ...rest });
		turn++;
	}
	return { days, left };
}

/** What is wrong with the new list, if anything: every old day must be as it was, and new ones only on days nobody has reached. */
export function changed(before: Stored[], after: Stored[], now: number): string[] {
	const wrong = before.filter((puzzle, n) => JSON.stringify(puzzle) !== JSON.stringify(after[n])).map(({ id, date }) => `${id} on ${date} was changed, moved or removed.`);
	const added = after.slice(before.length);
	for (const { id, date } of added) if (!(date! >= firstFree(now))) wrong.push(`${id} was added on ${date}, which is not after today.`);
	return wrong;
}
