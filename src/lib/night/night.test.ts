import { describe, expect, it } from 'vitest';
import type { VariantId } from '#lib/rules/types.ts';
import {
	act, begin, boutOf, bouts, mayDo, mostDefences, next, nextDecider, nextRound, queue, redo, replay, standings, suggestThrones, undo, undone, undos, wanted, winnerOf,
	type Action, type By, type Details, type Entry, type Night
} from './night.ts';
import { resultsOf } from './results.ts';

const details: Details = { name: 'Friday', when: 0, place: 'The Crown', featured: 'xiangqi', speed: '5+3', real: false };

/** A night that fails loudly when something is refused. */
class Evening {
	entries: readonly Entry[] = begin(details, 0);

	constructor(...names: string[]) {
		for (const name of names) this.join(name);
	}
	get night(): Night {
		return replay(this.entries);
	}
	do(action: Action, by: By = 'host'): this {
		expect(this.try(action, by)).toBeUndefined();
		return this;
	}
	try(action: Action, by: By = 'host') {
		const { entries, refused } = act(this.entries, action, by, this.entries.length);
		this.entries = entries;
		return refused;
	}
	join(name: string) {
		return this.do({ type: 'join', person: name, name, secret: `secret of ${name}` }, 'player');
	}
	call(throne = 0) {
		return this.do({ type: 'call', throne, people: next(this.night, throne) });
	}
	/** Plays the game on this throne, on our server. */
	play(winner: string | null, throne = 0, variant: VariantId = 'atomic') {
		const bout = this.night.thrones[throne].bout!.id;
		this.do({ type: 'pick', bout, variant }, 'player').do({ type: 'side', bout, side: 'white' }, 'player');
		this.do({ type: 'started', bout, game: `game ${bout}` }, 'server');
		return this.do({ type: 'result', bout, winner, game: `game ${bout}` }, 'server');
	}
	undo(id = undos(this.entries)[0].entry.id) {
		this.entries = undo(this.entries, id)!;
		expect(this.entries).not.toBeNull();
		return this;
	}
	get waiting() {
		return queue(this.night).map(({ id }) => id).join(' ');
	}
	get champion() {
		return this.night.thrones[0].champion;
	}
}

describe('the throne', () => {
	it('is taken by the first in the queue, and the second challenges', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy').call();
		expect(evening.night.thrones[0]).toMatchObject({ champion: 'Ann', defences: 0, bout: { players: ['Ann', 'Bo'] } });
		expect(evening.waiting).toBe('Cy');
	});
	it('keeps the winner, and sends the loser to the back of the queue', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy').call().play('Bo');
		expect(evening.champion).toBe('Bo');
		expect(evening.night.thrones[0].defences).toBe(0);
		expect(evening.waiting).toBe('Cy Ann');
		evening.call().play('Bo');
		expect(evening.night.thrones[0].defences).toBe(1);
		expect(evening.waiting).toBe('Ann Cy');
	});
	it('keeps the champion after a draw', () => {
		const evening = new Evening('Ann', 'Bo').call().play(null);
		expect(evening.night.thrones[0]).toMatchObject({ champion: 'Ann', defences: 1, bout: null });
	});
	it('lets the challenger pick the variant, and then the champion the side', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy').call();
		const bout = evening.night.thrones[0].bout!.id;
		const pick: Action = { type: 'pick', bout, variant: 'shogi' };
		const side: Action = { type: 'side', bout, side: 'black' };
		const may = (person: string, action: Action) => mayDo(evening.night, person, action);
		expect([may('Ann', pick), may('Bo', pick), may('Cy', pick)]).toEqual([false, true, false]);
		expect([may('Ann', side), may('Bo', side), may('Cy', side)]).toEqual([true, false, false]);
		expect(evening.try(side, 'player')).toBe('not-now');
		evening.do(pick, 'player').do(side, 'player');
		expect(evening.night.thrones[0].bout).toMatchObject({ variant: 'shogi', white: 'Bo' });
		expect(evening.try(pick, 'player')).toBe('not-now');
	});
	it(`retires an undefeated champion after ${mostDefences} defences, behind everyone else`, () => {
		const evening = new Evening('Ann', 'Bo', 'Cy');
		for (let n = 0; n < mostDefences; n++) evening.call().play(n % 2 ? null : 'Ann');
		expect(evening.night.thrones[0]).toEqual({ champion: null, defences: 0, bout: null });
		expect(evening.waiting).toBe('Cy Bo Ann');
		expect(evening.night.best).toEqual({ person: 'Ann', defences: mostDefences });
	});
	it('remembers the longest reign, and the first of two equal ones', () => {
		const evening = new Evening('Ann', 'Bo').call().play('Ann').call().play('Bo').call().play('Bo');
		expect(evening.night.best).toEqual({ person: 'Ann', defences: 1 });
		evening.call().play('Bo');
		expect(evening.night.best).toEqual({ person: 'Bo', defences: 2 });
	});
	it('suggests a second from 7 people and a third from 11', () => {
		const names = Array.from({ length: 11 }, (_, n) => `p${n}`);
		const suggested = (count: number) => suggestThrones(new Evening(...names.slice(0, count)).night);
		expect([0, 2, 6, 7, 10, 11].map(suggested)).toEqual([1, 1, 1, 2, 2, 3]);
	});
	it('can’t close while a game is on it, and sends its champion to the queue', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy', 'Di').do({ type: 'thrones', count: 2 }).call(0).call(1);
		expect(evening.try({ type: 'thrones', count: 1 })).toBe('playing');
		evening.play('Cy', 1).do({ type: 'thrones', count: 1 });
		expect(evening.waiting).toBe('Di Cy');
	});
});

describe('the queue', () => {
	it('never calls one person to two thrones', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy', 'Di').do({ type: 'thrones', count: 2 });
		const [first, second] = [next(evening.night, 0), next(evening.night, 1)];
		expect(first).toEqual(second); // both thrones would call the same two
		evening.do({ type: 'call', throne: 0, people: first });
		expect(evening.try({ type: 'call', throne: 1, people: second })).toBe('not-now');
		expect(next(evening.night, 1)).toEqual(['Cy', 'Di']);
	});
	it('keeps your place while you sit out', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy', 'Di', 'Ed').do({ type: 'out', person: 'Ann' }, 'player').call();
		expect(evening.night.thrones[0].bout!.players).toEqual(['Bo', 'Cy']);
		evening.play('Bo').do({ type: 'back', person: 'Ann' }, 'player');
		expect(evening.waiting).toBe('Ann Di Ed Cy');
	});
	it('puts someone who was called and is not there back in their place', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy', 'Di').call().do({ type: 'out', person: 'Bo' });
		expect(evening.night.thrones[0]).toMatchObject({ champion: 'Ann', bout: null });
		expect(next(evening.night, 0)).toEqual(['Cy']);
		expect(evening.do({ type: 'back', person: 'Bo' }, 'player').waiting).toBe('Bo Cy Di');
	});
	it('does not let a player leave a game that has begun, or a champion one that is coming', () => {
		const evening = new Evening('Ann', 'Bo').call();
		const bout = evening.night.thrones[0].bout!.id;
		expect(evening.try({ type: 'out', person: 'Ann' }, 'player')).toBe('playing');
		evening.do({ type: 'pick', bout, variant: 'chess' }, 'player').do({ type: 'side', bout, side: 'white' }, 'player');
		expect(evening.try({ type: 'out', person: 'Bo' }, 'player')).toBe('playing');
		evening.do({ type: 'out', person: 'Bo' });
	});
	it('gives the throne to the challenger when the champion has gone', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy').call().do({ type: 'vacate', throne: 0, person: 'Ann' });
		expect(evening.night.thrones[0]).toEqual({ champion: 'Bo', defences: 0, bout: null });
		expect(evening.night.people.get('Ann')!.out).toBe(true);
		expect(evening.night.played).toEqual([]);
	});
	it('refuses a name someone here already has, and allows it once they have left', () => {
		const evening = new Evening('Ann');
		const ann: Action = { type: 'join', person: 'x', name: 'ＡＮＮ', secret: 's' };
		expect(evening.try(ann, 'player')).toBe('taken');
		evening.do({ type: 'remove', person: 'Ann' }).do(ann, 'player');
		expect(evening.try({ type: 'rename', person: 'x', name: 'ann' })).toBeUndefined();
	});
});

describe('results', () => {
	it('can be entered by hand at any time, with the variant if nobody picked one', () => {
		const evening = new Evening('Ann', 'Bo').call();
		const bout = evening.night.thrones[0].bout!.id;
		expect(evening.try({ type: 'result', bout, winner: 'Bo' })).toBe('not-now');
		evening.do({ type: 'result', bout, winner: 'Bo', variant: 'janggi' });
		expect(evening.night.played).toMatchObject([{ variant: 'janggi', winner: 'Bo', white: null, byHand: true }]);
	});
	it('count once: the game on our server comes too late after one by hand', () => {
		const evening = new Evening('Ann', 'Bo').call();
		const bout = evening.night.thrones[0].bout!.id;
		evening.do({ type: 'pick', bout, variant: 'chess' }, 'player').do({ type: 'side', bout, side: 'black' }, 'player').do({ type: 'started', bout, game: 'g' }, 'server');
		expect(evening.try({ type: 'result', bout, winner: 'Ann', game: 'another' }, 'server')).toBe('not-now');
		evening.do({ type: 'result', bout, winner: 'Ann' });
		expect(evening.try({ type: 'result', bout, winner: 'Bo', game: 'g' }, 'server')).toBe('not-now');
		expect(evening.night.played).toHaveLength(1);
	});
	it('know who won from the side', () => {
		const bout = { players: ['Ann', 'Bo'], white: 'Bo' } as never;
		expect([winnerOf(bout, 'white'), winnerOf(bout, 'black'), winnerOf(bout, null)]).toEqual(['Bo', 'Ann', null]);
	});
	it('leave out the names of guests and of names the host hid', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy').call().play('Ann', 0, 'shogi').call().play(null);
		evening.do({ type: 'end' }).do({ type: 'guest', person: 'Ann', on: true }).do({ type: 'hide', person: 'Bo', on: true });
		const results = resultsOf(evening.night, 'id', () => null);
		expect(results.players).toMatchObject([
			{ id: 'Ann', name: null, games: 2, wins: 1, draws: 1, variants: 2, defences: 2 },
			{ id: 'Cy', name: 'Cy', games: 1, wins: 0, draws: 1, variants: 1, defences: 0 },
			{ id: 'Bo', name: null, games: 1, wins: 0, draws: 0, variants: 1, defences: 0 }
		]);
		expect(JSON.stringify(results)).not.toMatch(/secret|"name":"(Ann|Bo)"/);
	});
});

describe('undo', () => {
	it('takes back a result, and everyone who joined since stays', () => {
		const evening = new Evening('Ann', 'Bo').call().play('Bo').join('Cy').undo();
		expect(evening.night.thrones[0]).toMatchObject({ champion: 'Ann', bout: { players: ['Ann', 'Bo'], variant: 'atomic' } });
		expect(evening.waiting).toBe('Cy');
		const bout = evening.night.thrones[0].bout!.id;
		evening.do({ type: 'result', bout, winner: 'Ann' });
		expect(evening.champion).toBe('Ann');
	});
	it('can go back to the start and forward again', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy').do({ type: 'rename', person: 'Cy', name: 'Cyd' }).call().play('Bo').call().play(null);
		const before = evening.night;
		let steps = 0;
		while (undos(evening.entries).length) steps += Number(!!evening.undo());
		expect(steps).toBe(5);
		expect(evening.night.played).toEqual([]);
		expect(evening.night.people.get('Cy')!.name).toBe('Cy');
		while (undone(evening.entries)) evening.entries = redo(evening.entries)!;
		expect(evening.night).toEqual(before);
	});
	it('reaches past what happened on another throne', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy', 'Di').do({ type: 'thrones', count: 2 }).call(0).call(1).play('Bo', 0);
		const result = undos(evening.entries)[0].entry.id;
		evening.play('Cy', 1);
		evening.undo(result);
		expect(evening.night.thrones).toMatchObject([{ champion: 'Ann', bout: { players: ['Ann', 'Bo'] } }, { champion: 'Cy', defences: 1 }]);
	});
	it('waits if something later rests on it', () => {
		const evening = new Evening('Ann', 'Bo', 'Cy').call().play('Bo').call();
		const [call, result] = undos(evening.entries);
		expect([call.clear, result.clear]).toEqual([true, false]);
		expect(undo(evening.entries, result.entry.id)).toBeNull();
		evening.undo().undo();
		expect(evening.champion).toBe('Ann');
	});
	it('can’t be put back once the host has done something else', () => {
		const evening = new Evening('Ann', 'Bo').call().undo();
		expect(undone(evening.entries)).toBeDefined();
		evening.join('Cy');
		expect(undone(evening.entries)).toBeDefined();
		evening.call();
		expect(undone(evening.entries)).toBeUndefined();
		expect(new Set(evening.entries.map(({ id }) => id)).size).toBe(evening.entries.length);
	});
	it('opens a night again that was ended by mistake', () => {
		const evening = new Evening('Ann', 'Bo').call();
		expect(evening.try({ type: 'end' })).toBe('playing');
		evening.play('Ann').do({ type: 'end' });
		expect(evening.try({ type: 'call', throne: 0, people: ['Bo'] })).toBe('not-now');
		evening.undo().call();
	});
});

describe('games on our server', () => {
	const chosen = (evening: Evening) => {
		const bout = evening.night.thrones[0].bout!.id;
		return evening.do({ type: 'pick', bout, variant: 'xiangqi' }, 'player').do({ type: 'side', bout, side: 'black' }, 'player');
	};
	it('are made once both have chosen, with the challenger’s variant and the night’s speed', () => {
		const evening = new Evening('Ann', 'Bo').call();
		expect(wanted(evening.night, 'n')).toEqual([]);
		const [{ bout, details }] = wanted(chosen(evening).night, 'n');
		expect(details).toEqual({
			event: { kind: 'night', id: 'n' },
			variant: 'xiangqi',
			clock: { minutes: 5, bonusSeconds: 3 },
			seats: { white: { person: { id: 'Bo', name: 'Bo', account: null }, secret: 'secret of Bo' }, black: { person: { id: 'Ann', name: 'Ann', account: null }, secret: 'secret of Ann' } }
		});
		expect(wanted(evening.do({ type: 'started', bout, game: 'g' }, 'server').night, 'n')).toEqual([]);
	});
	it('are not made for someone without a phone, or on a night with real boards', () => {
		const noPhone = chosen(new Evening('Ann').do({ type: 'add', person: 'Bo', name: 'Bo' }).call());
		expect(wanted(noPhone.night, 'n')).toEqual([]);
		const real = chosen(new Evening('Ann', 'Bo').do({ type: 'details', details: { ...details, real: true } }).call());
		expect(wanted(real.night, 'n')).toEqual([]);
	});
});

describe('a title', () => {
	const names = (count: number) => Array.from({ length: count }, (_, n) => `p${n}`);
	const start = (evening: Evening, rounds = 3) => evening.do({ type: 'title', variant: 'xiangqi', rounds, people: [...evening.night.people.keys()] });
	/** Plays the round. `better` says who wins. */
	function round(evening: Evening, better: (a: string, b: string) => string | null) {
		evening.do(nextRound(evening.night, () => 0.4)!);
		for (const { id, players } of bouts(evening.night)) evening.do({ type: 'result', bout: id, winner: better(...players) });
	}
	const lower = (a: string, b: string) => (a < b ? a : b);

	it('goes to whoever wins every game, and then the thrones go on', () => {
		const evening = start(new Evening(...names(8)));
		expect(next(evening.night, 0)).toEqual([]);
		for (let n = 0; n < 3; n++) round(evening, lower);
		expect(evening.night.titles).toEqual([{ variant: 'xiangqi', winner: 'p0' }]);
		expect(evening.night.title).toBeNull();
		expect(next(evening.night, 0)).toHaveLength(2);
	});
	it('gives an odd person a point for sitting out, and never twice', () => {
		const evening = start(new Evening(...names(5)), 5);
		for (let n = 0; n < 4; n++) round(evening, () => null);
		const rows = standings(evening.night.title!);
		expect(rows.map(({ byes }) => byes).sort()).toEqual([0, 1, 1, 1, 1]);
		expect(rows.reduce((sum, { points }) => sum + points, 0)).toBe(4 * 2 * 3);
	});
	it('is settled by a fast game when nothing else settles it', () => {
		const evening = start(new Evening(...names(4)));
		for (let n = 0; n < 3; n++) round(evening, () => null);
		expect(evening.night.title!.level).toHaveLength(4);
		for (let left = 3; left > 0; left--) {
			evening.do(nextDecider(evening.night, () => 0)!);
			const [bout] = bouts(evening.night);
			expect(wanted(evening.night, 'n')[0].details).toMatchObject({ clock: { minutes: 3, bonusSeconds: 2 }, drawWins: 'black' });
			expect(evening.try({ type: 'result', bout: bout.id, winner: null })).toBe('not-now');
			evening.do({ type: 'result', bout: bout.id, winner: lower(...bout.players) });
		}
		expect(evening.night.titles).toHaveLength(1);
	});
	it('leaves someone who sits out without a game, and lets them come back', () => {
		const evening = start(new Evening(...names(6)));
		round(evening, lower);
		evening.do({ type: 'out', person: 'p3' }, 'player');
		evening.do(nextRound(evening.night, Math.random)!);
		expect(boutOf(evening.night, 'p3')).toBeUndefined();
		expect(evening.try({ type: 'out', person: bouts(evening.night)[0].players[0] }, 'player')).toBe('playing');
	});
	it('goes to the last one left when the others leave before the fast game', () => {
		const evening = start(new Evening(...names(4)));
		for (let n = 0; n < 3; n++) round(evening, () => null);
		for (const person of ['p0', 'p1', 'p2']) evening.do({ type: 'remove', person });
		expect(evening.night.titles).toEqual([{ variant: 'xiangqi', winner: 'p3' }]);
	});
	it('can’t begin during a game, or with more rounds than people can play', () => {
		const people = names(4);
		const evening = new Evening(...people);
		expect(evening.try({ type: 'title', variant: 'chess', rounds: 4, people })).toBe('not-now');
		evening.call();
		expect(evening.try({ type: 'title', variant: 'chess', rounds: 3, people })).toBe('playing');
	});
});

/** Random numbers that are the same on every run, so that a failure can be repeated. */
function dice(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
	};
}

/** What has to be true of any night at any moment. */
function checkNight(night: Night) {
	const here = [...night.people.values()].filter(({ removed }) => !removed).map(({ id }) => id);
	const seated = night.thrones.flatMap(({ champion, bout }) => [champion, bout?.players[1]]).filter((id) => id != null);
	expect([...seated, ...queue(night).map(({ id }) => id)].sort()).toEqual(here.sort());
	const playing = bouts(night).flatMap(({ players }) => players);
	expect(new Set(playing).size).toBe(playing.length);
	for (const { champion, defences, bout } of night.thrones) {
		expect(defences).toBeLessThan(mostDefences);
		if (bout) expect(bout.players[0]).toBe(champion);
	}
	expect(night.best?.defences ?? 0).toBe(Math.max(0, ...night.reigns.values()));
	const results = resultsOf(night, 'id', () => null);
	const sum = (pick: (row: (typeof results.players)[number]) => number) => results.players.reduce((total, row) => total + pick(row), 0);
	const draws = results.list.filter(({ winner }) => winner === null).length;
	expect(sum(({ games }) => games)).toBe(2 * results.list.length);
	expect(sum(({ wins }) => wins)).toBe(results.list.length - draws);
	expect(sum((row) => row.draws)).toBe(2 * draws);
}

describe('whole nights', () => {
	it.each(Array.from({ length: 30 }, (_, seed) => seed))('12 people on three thrones, with people dropping out and a host who changes their mind: night %i', (seed) => {
		const random = dice(seed);
		const any = <T>(list: readonly T[]): T => list[Math.floor(random() * list.length)];
		const evening = new Evening(...Array.from({ length: 12 }, (_, n) => `p${n}`)).do({ type: 'thrones', count: 3 });
		const variants: VariantId[] = ['chess', 'shogi', 'xiangqi', 'janggi', 'atomic', 'antichess', 'chaturanga'];
		for (let n = 0; n < 250; n++) {
			const { night } = evening;
			const people = [...night.people.keys()];
			const bout = any(bouts(night));
			const roll = random();
			const throne = Math.floor(random() * 3);
			if (roll < 0.3 || (!bout && roll < 0.75)) evening.try({ type: 'call', throne, people: next(night, throne) });
			else if (roll < 0.45 && bout) evening.try({ type: 'pick', bout: bout.id, variant: any(variants) }, 'player');
			else if (roll < 0.6 && bout) evening.try({ type: 'side', bout: bout.id, side: any(['white', 'black'] as const) }, 'player');
			else if (roll < 0.75 && bout) evening.try({ type: 'result', bout: bout.id, winner: any([...bout.players, null]), variant: 'chess' }, any(['host', 'server'] as const));
			else if (roll < 0.8) evening.try({ type: 'out', person: any(people) }, any(['host', 'player'] as const));
			else if (roll < 0.86) evening.try({ type: 'back', person: any(people.filter((id) => night.people.get(id)!.out)) ?? '' }, 'player');
			else if (roll < 0.87) evening.try({ type: 'remove', person: any(people) });
			else if (roll < 0.88) evening.try({ type: 'join', person: `late ${n}`, name: `late ${n}`, secret: 's' }, 'player');
			else if (roll < 0.9) evening.try({ type: 'vacate', throne: 0, person: night.thrones[0].champion ?? '' });
			else if (roll < 0.91) evening.try({ type: 'title', variant: 'xiangqi', rounds: 3, people: people.filter((id) => !night.people.get(id)!.out && !night.people.get(id)!.removed) });
			else if (roll < 0.94 && night.title) evening.try(nextRound(night, random) ?? nextDecider(night, random) ?? { type: 'stop' });
			else if (roll < 0.97) {
				const choice = any(undos(evening.entries).filter(({ clear }) => clear));
				if (choice) evening.undo(choice.entry.id);
			} else evening.entries = redo(evening.entries) ?? evening.entries;
			checkNight(evening.night);
		}
		const { night } = evening;
		for (const { id, players } of bouts(night)) evening.try({ type: 'result', bout: id, winner: players[0], variant: 'chess' });
		if (evening.night.title) evening.do({ type: 'stop' });
		evening.do({ type: 'end' });
		checkNight(evening.night);
		expect(evening.night.played.length).toBeGreaterThan(8);
	});
});
