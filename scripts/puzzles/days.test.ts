import { describe, expect, it } from 'vitest';
import { changed, daysLeft, firstFree, full, giveDays, low, order, type Stored } from './days.ts';

const at = (date: string, time = '02:23') => Date.parse(`${date}T${time}:00Z`);
let made = 0;
/** So many new puzzles of each variant. */
const some = (count: number, variants = order): Stored[] =>
	variants.flatMap((variant) => Array.from({ length: count }, (_, n) => ({ id: `${variant}-${made++}`, variant, difficulty: (n % 3) + 1, solution: ['e2e4'] })));
/** A list that starts on a date, seven variants in turn. */
const listFrom = (date: string, count: number): Stored[] =>
	Array.from({ length: count }, (_, n) => ({ id: `old-${made++}`, variant: order[n % 7], date: new Date(Date.parse(date) + n * 86_400_000).toISOString().slice(0, 10), solution: ['e2e4'] }));
const twice = (days: Stored[]) => days.filter(({ variant }, n) => variant === days[n - 1]?.variant);

describe('giving puzzles days', () => {
	it('only adds after the last day, and changes nothing before it', () => {
		const before = listFrom('2027-01-01', 40);
		const { days, left } = giveDays(before, some(3), at('2027-01-10'));
		expect(days.slice(0, 40)).toEqual(before);
		expect(days[40].date).toBe('2027-02-10');
		expect(changed(before, days, at('2027-01-10'))).toEqual([]);
		expect(twice(days)).toEqual([]);
		expect(days.length + left.length).toBe(40 + 21);
	});

	it('never fills in today or the past, even after the list ran out long ago', () => {
		const before = listFrom('2027-01-01', 10);
		const now = at('2027-03-01', '11:00');
		const { days } = giveDays(before, some(5), now);
		// On 1 March at 11:00 in UTC it is already 2 March in Kiribati, so 3 March is the first day nobody has reached.
		expect(firstFree(now)).toBe('2027-03-03');
		expect(days[10].date).toBe('2027-03-03');
		expect(changed(before, days, now)).toEqual([]);
	});

	it('keeps a few variants for later, unless days are running out', () => {
		const spare = some(20, ['chess', 'shogi']);
		expect(giveDays(listFrom('2027-01-01', 60), spare, at('2027-01-02')).days).toHaveLength(60);
		const { days } = giveDays(listFrom('2027-01-01', 10), spare, at('2027-01-02'));
		expect(daysLeft(days, at('2027-01-02'))).toBe(30);
		expect(twice(days)).toEqual([]);
	});

	it('never runs out in three years of Mondays, when every search finds ten', () => {
		let [days, spare] = [listFrom('2027-01-01', 20), [] as Stored[]];
		const now = at('2027-01-04');
		for (let week = 0; week < 156; week++) {
			const monday = now + week * 7 * 86_400_000;
			const before = days;
			const result = giveDays(days, [...spare, ...some(10, low(days, spare, monday))], monday);
			[days, spare] = [result.days, result.left];
			expect(changed(before, days, monday)).toEqual([]);
			expect(daysLeft(days, monday)).toBeGreaterThanOrEqual(30);
		}
		const first = Date.parse(days[0].date!);
		days.forEach(({ date }, n) => expect(Date.parse(date!)).toBe(first + n * 86_400_000));
		expect(twice(days)).toEqual([]);
	});
});

describe('what to look for', () => {
	it('fills up to 90 days when fewer than 30 are left', () => {
		const list = listFrom('2027-01-01', 30);
		const now = at('2027-01-04');
		const wanted = low(list, [], now);
		expect(wanted).toEqual(order);
		const { days } = giveDays(list, some(13, wanted), now);
		expect(daysLeft(days, now)).toBeGreaterThanOrEqual(full);
	});

	it('otherwise looks only for variants with under ten left', () => {
		const list = listFrom('2027-01-01', 77);
		expect(low(list, [], at('2026-12-31'))).toEqual([]);
		expect(low(list, some(1, ['chess']), at('2027-01-10'))).not.toContain('chess');
		expect(low(list, [], at('2027-01-10'))).toContain('atomic');
	});
});

describe('the last check before saving', () => {
	const before = listFrom('2027-01-01', 10);
	const now = at('2027-01-04');
	const extra = (date: string) => [...before, { ...some(1, ['chess'])[0], date }];

	it('refuses a changed, moved or missing day', () => {
		expect(changed(before, before.map((each, n) => (n === 3 ? { ...each, solution: ['a2a3'] } : each)), now)).toHaveLength(1);
		expect(changed(before, [before[1], before[0], ...before.slice(2)], now)).toHaveLength(2);
		expect(changed(before, before.slice(0, 9), now)).toHaveLength(1);
	});

	it('refuses a new puzzle for today or earlier', () => {
		expect(changed(before, extra('2027-01-04'), now)).toHaveLength(1);
		expect(changed(before, extra('2027-01-11'), now)).toEqual([]);
	});
});
