/**
 * One fight night as plain data, and everything that may happen in it. The server keeps it and decides
 * with it. Nothing here knows about Cloudflare or reads the time, so the tests are quick.
 *
 * A night is a list of what happened, oldest first, and `replay` works out how things stand from it. To undo
 * something, it is left out and the rest is replayed. So people who joined since then stay, and games on
 * other thrones go on.
 */
import type { EventGame } from '#lib/challenge/event.ts';
import type { Person } from '#lib/players/person.ts';
import { variantIds, type Side, type VariantId } from '#lib/rules/types.ts';
import { mostRounds, pairUp, settle, type Round } from './pairing.ts';

/** Minutes, then seconds added after each move. */
export const speeds = { '3+2': [3, 2], '5+3': [5, 3], '10+5': [10, 5] } as const;
export type Speed = keyof typeof speeds;
export const speedIds = Object.keys(speeds) as Speed[];

/** After this many defences the champion retires undefeated. */
export const mostDefences = 5;
export const mostThrones = 3;
/** With this many people, a second and a third throne keep the queue short. */
export const throneFrom = [0, 7, 11] as const;
export const mostPeople = 60;
/** Counting those who have left, so that nobody can fill the night by joining again and again. */
const mostJoins = 300;
export const fewestRounds = 3;
export const mostTitleRounds = 5;
/** The longest name of a night, or of a place. */
export const longestLine = 60;

export interface Details {
	name: string;
	/** When it begins, in milliseconds. */
	when: number;
	place: string;
	featured: VariantId | null;
	speed: Speed;
	/** Games are played on real boards, so the host enters every result. */
	real: boolean;
}

export type Action =
	// The host.
	| { type: 'details'; details: Details }
	| { type: 'thrones'; count: number }
	| { type: 'add'; person: string; name: string }
	| { type: 'rename'; person: string; name: string }
	/** Keeps a name off every screen but the host's, and out of the results. */
	| { type: 'hide'; person: string; on: boolean }
	| { type: 'remove'; person: string }
	/** The first person takes the throne if it is empty. The other, or the only one, is the challenger. */
	| { type: 'call'; throne: number; people: string[] }
	/** The champion leaves the throne. A challenger who is waiting takes it. */
	| { type: 'vacate'; throne: number; person: string }
	| { type: 'title'; variant: VariantId; rounds: number; people: string[] }
	| { type: 'pair'; pairs: [white: string, black: string][]; bye: string | null }
	/** The fast game that settles a title. */
	| { type: 'decider'; white: string; black: string }
	| { type: 'stop' }
	| { type: 'end' }
	// The host or the player.
	/** Sits out, and keeps their place. Someone who was called goes back to it. */
	| { type: 'out'; person: string }
	| { type: 'back'; person: string }
	| { type: 'pick'; bout: string; variant: VariantId }
	/** The side the champion plays. */
	| { type: 'side'; bout: string; side: Side }
	/** Shown as "Guest" in the saved results. */
	| { type: 'guest'; person: string; on: boolean }
	// The player or the server.
	| { type: 'join'; person: string; name: string; secret: string }
	| { type: 'started'; bout: string; game: string }
	/** `winner` is null for a draw. By hand, the variant may be said here if nobody had picked it. */
	| { type: 'result'; bout: string; winner: string | null; game?: string; variant?: VariantId };

export type By = 'host' | 'player' | 'server';

/** Something that happened. */
export interface Entry {
	/** Goes up by one each time, and is never used again. */
	readonly id: number;
	readonly at: number;
	readonly by: By;
	readonly action: Action;
	/** It was undone, and can still be put back. */
	readonly off?: true;
}

export type Refusal =
	/** Something changed in the meantime, or it is too early or too late. */
	| 'not-now'
	| 'name'
	| 'taken'
	| 'full'
	/** They are in the middle of a game. */
	| 'playing';

export interface Someone {
	readonly id: string;
	name: string;
	/** Scrambled. Null for someone the host added, who has no phone here and plays on a real board. */
	readonly secret: string | null;
	hidden: boolean;
	guest: boolean;
	out: boolean;
	removed: boolean;
	/** Lower is sooner. It stays the same while they sit out or play, and a finished game gives a new one. */
	ticket: number;
}

export interface Bout {
	readonly id: string;
	readonly kind: 'throne' | 'title' | 'decider';
	readonly throne: number | null;
	/** On a throne, the champion and then the challenger. */
	readonly players: readonly [string, string];
	variant: VariantId | null;
	/** Who plays White. Null until the champion has chosen. */
	white: string | null;
	/** The game on our server, if there is one. */
	game: string | null;
	readonly since: number;
}

export interface Throne {
	champion: string | null;
	defences: number;
	bout: Bout | null;
}

export interface Played extends Bout {
	readonly variant: VariantId;
	readonly winner: string | null;
	readonly byHand: boolean;
	readonly at: number;
}

export interface Title {
	readonly variant: VariantId;
	readonly rounds: number;
	readonly people: string[];
	/** Rounds begun. */
	round: number;
	/** Still being played. */
	bouts: Bout[];
	games: Played[];
	byes: string[];
	/** Sits out the round being played. */
	bye: string | null;
	/** Once every round is over: whoever is still level at the top. */
	level: string[] | null;
}

export interface Night {
	details: Details;
	people: Map<string, Someone>;
	thrones: Throne[];
	title: Title | null;
	played: Played[];
	/** How many defences each game on a throne brought its champion to. Not for a game the champion lost. */
	reigns: Map<string, number>;
	/** The longest reign. Of two equal ones, the first. */
	best: { person: string; defences: number } | null;
	titles: { variant: VariantId; winner: string }[];
	ended: boolean;
}

const newThrone = (): Throne => ({ champion: null, defences: 0, bout: null });

/** How things stand after everything that happened. An entry that no longer makes sense changes nothing. */
export function replay(entries: readonly Entry[]): Night {
	return run(entries).night;
}

/** `idle` has every entry that changed nothing. */
function run(entries: readonly Entry[]): { night: Night; idle: Set<number> } {
	const [first, ...rest] = entries;
	if (first?.action.type !== 'details') throw new Error('A night begins with its details');
	const night: Night = { details: first.action.details, people: new Map(), thrones: [newThrone()], title: null, played: [], reigns: new Map(), best: null, titles: [], ended: false };
	const idle = new Set<number>();
	for (const entry of rest) if (!entry.off && apply(night, entry)) idle.add(entry.id);
	return { night, idle };
}

/** Adds something to the night, or says why not. */
export function act(entries: readonly Entry[], action: Action, by: By, at: number): { entries: readonly Entry[]; refused?: Refusal } {
	const entry: Entry = { id: entries.at(-1)!.id + 1, at, by, action };
	const refused = apply(replay(entries), entry);
	if (refused) return { entries, refused };
	// Once the host does something new, what they undid before can't be put back.
	const kept = canUndo(entry) ? entries.filter(({ off }) => !off) : entries;
	return { entries: [...kept, entry] };
}

/** Everything the host did, and every result. Not what players did for themselves. */
const canUndo = ({ id, by, action }: Entry): boolean => id > 1 && (by === 'host' || action.type === 'result');

export const begin = (details: Details, at: number): readonly Entry[] => [{ id: 1, at, by: 'host', action: { type: 'details', details } }];

/** How many of the latest actions the host may choose from. */
const undoable = 8;

/**
 * What the host can undo, newest first. Something that later things rest on has to wait until those are
 * undone: `clear` is false for it.
 */
export function undos(entries: readonly Entry[]): { entry: Entry; clear: boolean }[] {
	const { idle } = run(entries);
	return entries
		.filter((entry) => canUndo(entry) && !entry.off && !idle.has(entry.id))
		.slice(-undoable)
		.reverse()
		.map((entry) => {
			const after = run(entries.filter((each) => each !== entry)).idle;
			return { entry, clear: entries.every((each) => !canUndo(each) || each === entry || each.off || idle.has(each.id) || !after.has(each.id)) };
		});
}

export function undo(entries: readonly Entry[], id: number): readonly Entry[] | null {
	if (!undos(entries).some(({ entry, clear }) => clear && entry.id === id)) return null;
	return entries.map((entry) => (entry.id === id ? { ...entry, off: true as const } : entry));
}

/** What `redo` would put back. */
export const undone = (entries: readonly Entry[]): Entry | undefined => entries.find(({ off }) => off);

/** Puts back what was undone. The oldest goes first, because the others may rest on it. */
export function redo(entries: readonly Entry[]): readonly Entry[] | null {
	const last = undone(entries);
	return last ? entries.map((entry) => (entry === last ? without(entry) : entry)) : null;
}

function without({ off: _, ...entry }: Entry): Entry {
	return entry;
}

/** Everyone still here, in the order they will be called. Those sitting out are among them, in their place. */
export function queue(night: Night): Someone[] {
	const seated = new Set(night.thrones.flatMap(({ champion, bout }) => [champion, ...(bout?.players ?? [])]));
	return present(night).filter(({ id }) => !seated.has(id)).sort((a, b) => a.ticket - b.ticket);
}

const present = (night: Night): Someone[] => [...night.people.values()].filter(({ removed }) => !removed);

/** Who the host would call to this throne: two people if it is empty. Nobody if it is not free, or nobody is ready. */
export function next(night: Night, throne: number): string[] {
	const { champion, bout } = night.thrones[throne] ?? {};
	if (champion === undefined || bout || night.title || night.ended) return [];
	return queue(night).filter(({ out }) => !out).slice(0, champion === null ? 2 : 1).map(({ id }) => id);
}

/** How many thrones would keep the queue short. */
export function suggestThrones(night: Night): number {
	const here = present(night).filter(({ out }) => !out).length;
	return throneFrom.filter((from) => here >= from).length;
}

/** Everyone who would be in a title that began now. */
export const ready = (night: Night): string[] => present(night).filter(({ out }) => !out).map(({ id }) => id);

/** Every game being played or about to be. */
export const bouts = (night: Night): Bout[] => [...night.thrones.flatMap(({ bout }) => bout ?? []), ...(night.title?.bouts ?? [])];

export const boutOf = (night: Night, person: string): Bout | undefined => bouts(night).find(({ players }) => players.includes(person));

/** Half points in the title, and everyone they met. */
export function standings({ people, games, byes }: Title): { person: string; points: number; met: string[]; byes: number; whites: number }[] {
	const rows = people.map((person) => {
		const mine = games.filter(({ kind, players }) => kind === 'title' && players.includes(person));
		const sat = byes.filter((id) => id === person).length;
		const points = mine.reduce((sum, { winner }) => sum + (winner === person ? 2 : winner === null ? 1 : 0), 2 * sat);
		const met = mine.map(({ players: [a, b] }) => (a === person ? b : a));
		return { person, points, met, byes: sat, whites: mine.filter(({ white }) => white === person).length };
	});
	return rows.sort((a, b) => b.points - a.points);
}

/** The next round of the title, for the host to begin. Null if it is not time for one. */
export function nextRound(night: Night, random: () => number): Extract<Action, { type: 'pair' }> | null {
	const { title } = night;
	if (!title || title.bouts.length || title.level || title.round >= title.rounds) return null;
	const rows = standings(title).filter(({ person }) => canPlay(night, person));
	if (rows.length < 2) return null;
	const shuffled = rows.map((row) => ({ row, at: random() })).sort((a, b) => a.at - b.at).map(({ row }) => row);
	const { pairs, bye }: Round = pairUp(shuffled.map(({ person, points, met, byes }) => ({ id: person, score: points, met, byes })));
	const whites = (id: string) => rows.find(({ person }) => person === id)!.whites;
	return { type: 'pair', bye, pairs: pairs.map(([a, b]) => whiteFirst(a, b, whites(a) - whites(b), random)) };
}

/** The game that settles the title: the first two who are still level. The winner meets the next, if there is one. */
export function nextDecider(night: Night, random: () => number): Extract<Action, { type: 'decider' }> | null {
	const { title } = night;
	if (!title?.level || title.bouts.length) return null;
	const [a, b] = title.level.filter((person) => canPlay(night, person));
	if (b === undefined) return null;
	const [white, black] = whiteFirst(a, b, 0, random);
	return { type: 'decider', white, black };
}

const whiteFirst = (a: string, b: string, more: number, random: () => number): [string, string] => (more < 0 || (more === 0 && random() < 0.5) ? [a, b] : [b, a]);

const canPlay = (night: Night, id: string): boolean => {
	const person = night.people.get(id);
	return !!person && !person.removed && !person.out;
};

/** Games that should be on our server and are not yet. `id` is the night's. */
export function wanted(night: Night, id: string): { bout: string; details: EventGame }[] {
	if (night.details.real || night.ended) return [];
	return bouts(night).flatMap(({ id: bout, kind, players, variant, white, game }) => {
		if (game || !variant || !white) return [];
		const seat = (person: string) => {
			const { name, secret, hidden } = night.people.get(person)!;
			// Without a name, the page says "Opponent".
			return secret === null ? null : { person: { id: person, name: hidden ? '' : name, account: null } satisfies Person, secret };
		};
		const [first, second] = [seat(white), seat(otherOf(players, white))];
		if (!first || !second) return [];
		// The fast game has to settle it, so a draw is enough for Black.
		const fast = kind === 'decider';
		const [minutes, bonusSeconds] = speeds[fast ? '3+2' : night.details.speed];
		const details: EventGame = { event: { kind: 'night', id }, variant, clock: { minutes, bonusSeconds }, ...(fast && { drawWins: 'black' as const }), seats: { white: first, black: second } };
		return [{ bout, details }];
	});
}

/** The winner of a game on our server, as the night counts it. */
export function winnerOf({ players, white }: Bout, side: Side | null): string | null {
	if (side === null || white === null) return null;
	return side === 'white' ? white : otherOf(players, white);
}

export const otherOf = ([a, b]: readonly [string, string], one: string): string => (one === a ? b : a);

/** What a person may do for themselves. The host may do all of it for them. */
export function mayDo(night: Night, person: string, action: Action): boolean {
	const bout = boutOf(night, person);
	switch (action.type) {
		case 'out':
		case 'back':
		case 'guest':
			return action.person === person;
		case 'pick':
			return bout?.id === action.bout && bout.players[1] === person && bout.variant === null;
		case 'side':
			return bout?.id === action.bout && bout.players[0] === person && bout.white === null;
		default:
			return false;
	}
}

/** What may still change once the night has ended. */
const afterwards: readonly Action['type'][] = ['guest', 'hide', 'rename'];

/** Changes the night, or says why not and leaves it as it was. */
function apply(night: Night, { id, at, by, action }: Entry): Refusal | undefined {
	if (night.ended && !afterwards.includes(action.type)) return 'not-now';
	const { people, thrones, title } = night;
	const here = (person: string) => {
		const found = people.get(person);
		return found && !found.removed ? found : undefined;
	};
	const nameTaken = (name: string, but?: string) => present(night).some((each) => each.id !== but && sameName(each.name, name));

	switch (action.type) {
		case 'details':
			night.details = action.details;
			return;

		case 'join':
		case 'add': {
			const { person, name } = action;
			if (people.has(person)) return 'not-now';
			if (nameTaken(name)) return 'taken';
			if (present(night).length >= mostPeople || people.size >= mostJoins) return 'full';
			people.set(person, { id: person, name, secret: action.type === 'join' ? action.secret : null, hidden: false, guest: false, out: false, removed: false, ticket: id });
			return;
		}

		case 'rename': {
			const person = here(action.person);
			if (!person) return 'not-now';
			if (nameTaken(action.name, person.id)) return 'taken';
			person.name = action.name;
			return;
		}

		case 'hide':
		case 'guest': {
			const person = people.get(action.person);
			if (!person) return 'not-now';
			person[action.type === 'hide' ? 'hidden' : 'guest'] = action.on;
			return;
		}

		case 'thrones': {
			const { count } = action;
			if (!Number.isInteger(count) || count < 1 || count > mostThrones || count === thrones.length) return 'not-now';
			if (thrones.slice(count).some(({ bout }) => bout)) return 'playing';
			while (thrones.length < count) thrones.push(newThrone());
			// A champion whose throne closes goes to the back of the queue, like one who retires.
			for (const { champion } of thrones.splice(count)) if (champion) people.get(champion)!.ticket = id;
			return;
		}

		case 'call': {
			const throne = thrones[action.throne];
			if (!throne || throne.bout || title) return 'not-now';
			const waiting = new Set(queue(night).filter(({ out }) => !out).map((each) => each.id));
			const called = [...new Set(action.people)];
			if (!called.length || called.length !== action.people.length || !called.every((each) => waiting.has(each))) return 'not-now';
			if (called.length > (throne.champion === null ? 2 : 1)) return 'not-now';
			if (throne.champion === null) {
				throne.champion = called.shift()!;
				throne.defences = 0;
			}
			const [challenger] = called;
			if (challenger) throne.bout = { id: String(id), kind: 'throne', throne: action.throne, players: [throne.champion, challenger], variant: null, white: null, game: null, since: at };
			return;
		}

		case 'pick':
		case 'side': {
			const bout = thrones.find((throne) => throne.bout?.id === action.bout)?.bout;
			// The host may change a pick until the game has begun.
			if (!bout || bout.game) return 'not-now';
			if (action.type === 'pick') {
				if (by !== 'host' && bout.variant) return 'not-now';
				bout.variant = action.variant;
				return;
			}
			if (!bout.variant || (by !== 'host' && bout.white)) return 'not-now';
			bout.white = bout.players[action.side === 'white' ? 0 : 1];
			return;
		}

		case 'started': {
			const bout = bouts(night).find((each) => each.id === action.bout);
			if (!bout?.variant || !bout.white || bout.game) return 'not-now';
			bout.game = action.game;
			return;
		}

		case 'out': {
			const person = here(action.person);
			if (!person || person.out) return 'not-now';
			const throne = thrones.find(({ champion, bout }) => champion === person.id || bout?.players[1] === person.id);
			if (title?.bouts.some(({ players }) => players.includes(person.id))) return 'playing';
			if (throne?.bout) {
				// The challenger goes back to their place. Once a game has begun, only the host may do that.
				if (throne.champion === person.id || (throne.bout.white && by !== 'host')) return 'playing';
				throne.bout = null;
			} else if (throne) {
				leaveThrone(night, throne, id);
			}
			person.out = true;
			return;
		}

		case 'back': {
			const person = here(action.person);
			if (!person?.out) return 'not-now';
			person.out = false;
			return;
		}

		case 'remove': {
			const person = here(action.person);
			if (!person) return 'not-now';
			if (title?.bouts.some(({ players }) => players.includes(person.id))) return 'playing';
			const throne = thrones.find(({ champion, bout }) => champion === person.id || bout?.players[1] === person.id);
			if (throne?.champion === person.id) leaveThrone(night, throne, id);
			else if (throne) throne.bout = null;
			person.removed = true;
			if (title) {
				// Someone who was level for the title and leaves is no longer in it.
				if (title.level) title.level = title.level.filter((each) => each !== person.id);
				settleTitle(night);
			}
			return;
		}

		case 'vacate': {
			const throne = thrones[action.throne];
			if (!throne || throne.champion !== action.person) return 'not-now';
			people.get(action.person)!.out = true;
			leaveThrone(night, throne, id);
			return;
		}

		case 'result':
			return finish(night, action, id, at);

		case 'title': {
			const { variant, rounds } = action;
			if (title || thrones.some(({ bout }) => bout)) return 'playing';
			const entrants = [...new Set(action.people)];
			if (!entrants.every((each) => canPlay(night, each))) return 'not-now';
			if (rounds < fewestRounds || rounds > mostTitleRounds || rounds > mostRounds(entrants.length)) return 'not-now';
			night.title = { variant, rounds, people: entrants, round: 0, bouts: [], games: [], byes: [], bye: null, level: null };
			return;
		}

		case 'pair': {
			if (!title || title.bouts.length || title.level || title.round >= title.rounds) return 'not-now';
			const all = [...action.pairs.flat(), ...(action.bye === null ? [] : [action.bye])];
			if (!action.pairs.length || new Set(all).size !== all.length) return 'not-now';
			if (!all.every((each) => title.people.includes(each) && canPlay(night, each))) return 'not-now';
			title.round++;
			title.bye = action.bye;
			if (action.bye !== null) title.byes.push(action.bye);
			title.bouts = action.pairs.map(([white, black], n) => ({
				id: `${id}.${n}`, kind: 'title', throne: null, players: [white, black], variant: title.variant, white, game: null, since: at
			}));
			return;
		}

		case 'decider': {
			const { white, black } = action;
			if (!title?.level || title.bouts.length || white === black) return 'not-now';
			if (![white, black].every((each) => title.level!.includes(each) && canPlay(night, each))) return 'not-now';
			title.bouts = [{ id: String(id), kind: 'decider', throne: null, players: [white, black], variant: title.variant, white, game: null, since: at }];
			return;
		}

		case 'stop':
			if (!title) return 'not-now';
			night.title = null;
			return;

		case 'end':
			// A game in progress has to be finished or called off first, or its result would be lost.
			// The server ends a night that was forgotten, and calls off whatever was left.
			if (bouts(night).length && by === 'host') return 'playing';
			for (const throne of thrones) throne.bout = null;
			night.title = null;
			night.ended = true;
			return;
	}
}

function finish(night: Night, { bout: wantedBout, winner, game, variant: said }: Extract<Action, { type: 'result' }>, id: number, at: number): Refusal | undefined {
	const { people, thrones, title } = night;
	const bout = bouts(night).find((each) => each.id === wantedBout);
	if (!bout || (winner !== null && !bout.players.includes(winner))) return 'not-now';
	if (game !== undefined && bout.game !== game) return 'not-now';
	const variant = bout.variant ?? said;
	if (!variant) return 'not-now';
	// The fast game has to have a winner. On our server, draw odds see to that.
	if (bout.kind === 'decider' && winner === null) return 'not-now';
	const played: Played = { ...bout, variant, winner, byHand: game === undefined, at };
	night.played.push(played);

	if (title) {
		title.bouts = title.bouts.filter((each) => each !== bout);
		title.games.push(played);
		if (!title.bouts.length) title.bye = null;
		if (bout.kind === 'decider') title.level = title.level!.filter((each) => each === winner || !bout.players.includes(each));
		settleTitle(night);
		return;
	}

	const throne = thrones[bout.throne!];
	const [champion, challenger] = bout.players;
	throne.bout = null;
	if (winner === challenger) {
		people.get(champion)!.ticket = id;
		throne.champion = challenger;
		throne.defences = 0;
		return;
	}
	people.get(challenger)!.ticket = id;
	throne.defences++;
	night.reigns.set(bout.id, throne.defences);
	if (throne.defences > (night.best?.defences ?? 0)) night.best = { person: champion, defences: throne.defences };
	if (throne.defences < mostDefences) return;
	// Behind the challenger they just beat.
	people.get(champion)!.ticket = id + 0.5;
	Object.assign(throne, newThrone());
}

/** The champion goes to the back of the queue. A challenger who was waiting for a game takes the throne. */
function leaveThrone(night: Night, throne: Throne, id: number): void {
	night.people.get(throne.champion!)!.ticket = id;
	throne.champion = throne.bout?.players[1] ?? null;
	throne.defences = 0;
	throne.bout = null;
}

/** Once the last round is over, finds out who is level at the top, and ends the title if that is one person. */
function settleTitle(night: Night): void {
	const { title } = night;
	if (!title || title.bouts.length) return;
	if (!title.level) {
		if (title.round < title.rounds) return;
		const rows = standings(title).filter(({ person }) => !night.people.get(person)!.removed);
		title.level = settle(rows.filter(({ points }) => points === rows[0]?.points).map(({ person }) => person), title.games);
	}
	if (title.level.length > 1) return;
	const [winner] = title.level;
	if (winner !== undefined) night.titles.push({ variant: title.variant, winner });
	night.title = null;
}

/** Two people with what looks like the same name would confuse the host. */
const sameName = (a: string, b: string): boolean => plain(a) === plain(b);
const plain = (name: string): string => name.normalize('NFKC').toLowerCase().replace(/\s/g, '');

export const isSpeed = (value: unknown): value is Speed => speedIds.includes(value as Speed);
export const isVariant = (value: unknown): value is VariantId => variantIds.includes(value as VariantId);
