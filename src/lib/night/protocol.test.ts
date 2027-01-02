import { describe, expect, it } from 'vitest';
import { act, begin, replay, undo, undos, type Action, type Details, type Entry } from './night.ts';
import { hostView, playerView, readDetails, readHost, readJoin, readWish, viewOf } from './protocol.ts';

const details: Details = { name: 'Friday', when: 1, place: '', featured: null, speed: '5+3', real: false };
const id = (letter: string) => letter.repeat(22);

function night(...actions: [Action, ('host' | 'player')?][]) {
	let entries: readonly Entry[] = begin(details, 0);
	for (const [action, by = 'host'] of actions) {
		const after = act(entries, action, by, 0);
		expect(after.refused).toBeUndefined();
		entries = after.entries;
	}
	return entries;
}
const join = (name: string): [Action, 'player'] => [{ type: 'join', person: id(name), name: name.repeat(3), secret: `secret ${name}` }, 'player'];

describe('what pages see', () => {
	const entries = night(join('a'), join('b'), join('c'), join('d'), [{ type: 'hide', person: id('b'), on: true }], [{ type: 'call', throne: 0, people: [id('a'), id('b')] }], [{ type: 'out', person: id('c') }, 'player']);
	const now = replay(entries);

	it('never has a secret, and only the host sees a hidden name', () => {
		const everyone = viewOf(now, 5);
		const player = playerView(now, now.people.get(id('d'))!, 5);
		const host = hostView(now, entries, () => null, 5);
		for (const view of [everyone, player, host]) expect(JSON.stringify(view)).not.toContain('secret');
		for (const view of [everyone, player]) expect(JSON.stringify(view)).not.toContain('"bbb"');
		expect(everyone.thrones[0].bout!.players).toEqual([{ id: id('a'), name: 'aaa' }, { id: id('b'), name: null }]);
		expect(host.people.map(({ name, hidden }) => [name, hidden])).toContainEqual(['bbb', true]);
	});
	it('say where you are', () => {
		const you = (letter: string) => playerView(now, now.people.get(id(letter))!, 5).you;
		expect(you('a')).toMatchObject({ throne: 0, place: null, bout: '7' });
		expect(you('b')).toMatchObject({ name: 'bbb', throne: 0, bout: '7' });
		expect(you('c')).toMatchObject({ place: null, out: true });
		expect(you('d')).toMatchObject({ place: 1, throne: null, bout: null });
	});
	it('tell the host what can be undone, with names', () => {
		const [call, hide] = hostView(now, entries, () => null, 5).deeds;
		expect(call).toMatchObject({ type: 'call', names: ['aaa', 'bbb'], throne: 0, clear: true });
		expect(hide).toMatchObject({ type: 'hide', names: ['bbb'], on: true, clear: true });
	});
	it('name someone whose arrival was undone', () => {
		const added = night([{ type: 'add', person: id('z'), name: 'Zoe' }]);
		const without = undo(added, undos(added)[0].entry.id)!;
		expect(hostView(replay(without), without, () => null, 0).redo).toMatchObject({ type: 'add', names: ['Zoe'] });
	});
});

describe('messages', () => {
	const read = (value: unknown) => readWish(JSON.stringify(value));
	it('are read if they are right', () => {
		for (const wish of [
			{ type: 'there' }, { type: 'redo' }, { type: 'next', throne: 2 }, { type: 'begin-title', variant: 'shogi', rounds: 3 }, { type: 'undo', id: 4 },
			{ type: 'pick', bout: '12', variant: 'atomic' }, { type: 'side', bout: '12.1', side: 'black' }, { type: 'guest', person: id('a'), on: true },
			{ type: 'result', bout: '12', winner: null }, { type: 'result', bout: '12', winner: id('a'), variant: 'chess' }, { type: 'vacate', person: id('a'), throne: 0 }, { type: 'details', details }
		]) expect(read(wish)).toEqual(wish);
	});
	it('are refused if anything is wrong', () => {
		for (const wish of [
			null, [], 5, {}, { type: 'call', throne: 0, people: [] }, { type: 'join', person: id('a'), name: 'Ann', secret: 's' }, { type: 'next', throne: -1 }, { type: 'pick', bout: 'x', variant: 'atomic' },
			{ type: 'pick', bout: '1', variant: 'checkers' }, { type: 'begin-title', variant: 'shogi', rounds: 99 }, { type: 'rename', person: id('a'), name: ' ' }, { type: 'result', bout: '1' }, { type: 'details', details: { ...details, speed: '1+0' } }
		]) expect(read(wish), JSON.stringify(wish)).toBeNull();
		expect(readWish('{"type":"there"')).toBeNull();
		expect(readWish(`{"type":"there","x":"${'x'.repeat(2000)}"}`)).toBeNull();
	});
	it('clean every name', () => {
		expect(read({ type: 'add-person', name: '  Ann\u202e  Lee ' })).toEqual({ type: 'add-person', name: 'Ann Lee' });
		expect(readDetails({ ...details, name: ' Friday\u200b  night ', place: '   ' })).toMatchObject({ name: 'Friday night', place: '' });
		expect(readDetails({ ...details, name: 'x'.repeat(61) })).toBeNull();
		expect(readJoin(JSON.stringify({ name: 'x', secret: 's'.repeat(43) }))).toEqual({ name: null, secret: 's'.repeat(43) });
		expect(readJoin(JSON.stringify({ name: 'Ann', secret: 'short' }))).toBeNull();
		expect(readHost(JSON.stringify({ key: 'k' }))).toBeNull();
	});
});
