/** What the pages of a night and the server say to each other. Both use this file, so they can't disagree. */
import type { GameNow } from '#lib/challenge/event.ts';
import { cleanName } from '#lib/players/person.ts';
import type { Side, VariantId } from '#lib/rules/types.ts';
import { isGameId, isSecret } from '#lib/challenge/protocol.ts';
import {
	boutOf, isSpeed, isVariant, longestLine, mostTitleRounds, nextDecider, nextRound, next, queue, ready, standings, suggestThrones, undone, undos,
	type Action, type Bout, type Details, type Night, type Entry, type Refusal, type Someone, type Speed
} from './night.ts';
import type { NightResults } from './results.ts';

/** The socket's protocol name. Beside it goes the host's key or a player's secret. The big screen sends nothing. */
export const nightProtocol = 'mca-night';
export type Role = 'host' | 'play' | 'screen';
export const roles: readonly Role[] = ['host', 'play', 'screen'];
/** A champion who has been away for this long is a question for the host. */
export const awayAfter = 2 * 60_000;

/** What someone who opens the link may know before they join. */
export type NightLook =
	| { state: 'open'; name: string; when: number; place: string; featured: VariantId | null; people: number }
	| { state: 'ended'; results: NightResults }
	| { state: 'gone' };

/** What came of asking to join. `removed` means the host took them out. */
export type Joined = { joined: true } | { joined: false; refused: 'name' | 'taken' | 'full' | 'ended' | 'removed' };

/** `name` is null if the host hid it, and then the page says "Guest". */
export interface Named {
	id: string;
	name: string | null;
}

export interface BoutView {
	id: string;
	kind: Bout['kind'];
	players: [Named, Named];
	variant: VariantId | null;
	/** Who plays White. */
	white: string | null;
	/** The game on our server. Null on a real board, or while it is being made. */
	game: string | null;
	/** Played on a real board, so the host enters the result. */
	real: boolean;
}

export interface TitleView {
	variant: VariantId;
	round: number;
	rounds: number;
	bouts: BoutView[];
	/** Sits out this round. */
	bye: Named | null;
	table: (Named & { points: number })[];
	/** Every round is over, and these people are still level. */
	level: Named[] | null;
}

/** What everyone in the night may see. */
export interface NightView {
	details: Details;
	thrones: { champion: Named | null; defences: number; bout: BoutView | null }[];
	/** In the order they will be called. */
	queue: (Named & { out: boolean })[];
	best: (Named & { defences: number }) | null;
	title: TitleView | null;
	titles: { variant: VariantId; winner: Named }[];
	ended: boolean;
	/** The server's time, because the clock on this device may be wrong. */
	now: number;
}

export interface PlayerView extends NightView {
	you: {
		id: string;
		name: string;
		out: boolean;
		guest: boolean;
		/** 1 for the next to be called. Null if they are not waiting. */
		place: number | null;
		/** The throne they are on, counting from 0. */
		throne: number | null;
		bout: string | null;
	};
}

/** Something the host can undo, with the names as they are now. */
export interface Deed {
	id: number;
	clear: boolean;
	type: Action['type'];
	/** The people it was about. A result has the winner first. */
	names: string[];
	draw?: boolean;
	variant?: VariantId;
	throne?: number;
	on?: boolean;
}

export interface HostPerson {
	id: string;
	name: string;
	hidden: boolean;
	guest: boolean;
	out: boolean;
	/** False for someone the host added, who can't play on a phone. */
	phone: boolean;
	/** When their page was last connected. Null while it is, or if they have no phone. */
	away: number | null;
}

export interface HostView extends NightView {
	people: HostPerson[];
	deeds: Deed[];
	redo: Deed | null;
	/** How many thrones would keep the queue short. */
	suggested: number;
	/** Who would be called to each throne. Empty if it is not free. */
	next: string[][];
	/** How many people would be in a title that began now. */
	entrants: number;
	canPair: boolean;
	canDecide: boolean;
}

/** The moves of one game, for the big screen. */
export interface BoardView extends GameNow {
	now: number;
}

/** What a page asks for. The server decides who may: see `mayDo` in night.ts. */
export type Wish =
	| { type: 'there' }
	/** Calls whoever is next, so that two thrones can never call the same person. */
	| { type: 'next'; throne: number }
	| { type: 'begin-title'; variant: VariantId; rounds: number }
	| { type: 'begin-round' }
	| { type: 'begin-decider' }
	| { type: 'add-person'; name: string }
	| { type: 'undo'; id: number }
	| { type: 'redo' }
	| Extract<Action, { type: 'details' | 'thrones' | 'rename' | 'hide' | 'remove' | 'vacate' | 'stop' | 'end' | 'out' | 'back' | 'pick' | 'side' | 'guest' }>
	| { type: 'result'; bout: string; winner: string | null; variant?: VariantId };

export type NightAnswer<View = NightView | PlayerView | HostView> =
	| { type: 'view'; view: View; refused?: Refusal }
	/** Only to the big screen. */
	| { type: 'board'; board: BoardView }
	/** The last message. Don't connect again. */
	| { type: 'bye'; why: 'gone' | 'elsewhere' | 'removed' };

const named = (night: Night, id: string): Named => {
	const { name, hidden } = night.people.get(id)!;
	return { id, name: hidden ? null : name };
};

function boutView(night: Night, { id, kind, players: [a, b], variant, white, game }: Bout): BoutView {
	return { id, kind, players: [named(night, a), named(night, b)], variant, white, game, real: night.details.real || [a, b].some((id) => night.people.get(id)!.secret === null) };
}

export function viewOf(night: Night, now: number): NightView {
	const { details, thrones, best, title, titles, ended } = night;
	return {
		details,
		thrones: thrones.map(({ champion, defences, bout }) => ({ champion: champion === null ? null : named(night, champion), defences, bout: bout && boutView(night, bout) })),
		queue: queue(night).map(({ id, out }) => ({ ...named(night, id), out })),
		best: best && { ...named(night, best.person), defences: best.defences },
		title: title && {
			variant: title.variant,
			round: title.round,
			rounds: title.rounds,
			bouts: title.bouts.map((bout) => boutView(night, bout)),
			bye: title.bye === null ? null : named(night, title.bye),
			table: standings(title).map(({ person, points }) => ({ ...named(night, person), points })),
			level: title.level && title.level.map((id) => named(night, id))
		},
		titles: titles.map(({ variant, winner }) => ({ variant, winner: named(night, winner) })),
		ended,
		now
	};
}

export function playerView(night: Night, person: Someone, now: number): PlayerView {
	const waiting = queue(night).filter(({ out }) => !out);
	const throne = night.thrones.findIndex(({ champion, bout }) => champion === person.id || bout?.players.includes(person.id));
	const place = waiting.indexOf(person) + 1;
	return {
		...viewOf(night, now),
		you: { id: person.id, name: person.name, out: person.out, guest: person.guest, place: place || null, throne: throne < 0 ? null : throne, bout: boutOf(night, person.id)?.id ?? null }
	};
}

/** `awaySince` is when someone's page was last connected, or null while it is. */
export function hostView(night: Night, entries: readonly Entry[], awaySince: (person: string) => number | null, now: number): HostView {
	const back = undone(entries);
	return {
		...viewOf(night, now),
		people: [...night.people.values()].filter(({ removed }) => !removed).map(({ id, name, hidden, guest, out, secret }) => ({
			id, name, hidden, guest, out, phone: secret !== null, away: secret === null ? null : awaySince(id)
		})),
		deeds: undos(entries).map(({ entry, clear }) => ({ ...deedOf(night, entries, entry), clear })),
		redo: back ? { ...deedOf(night, entries, back), clear: true } : null,
		suggested: suggestThrones(night),
		next: night.thrones.map((_, throne) => next(night, throne)),
		entrants: ready(night).length,
		canPair: nextRound(night, () => 0) !== null,
		canDecide: nextDecider(night, () => 0) !== null
	};
}

/** Names for the host, so these are never hidden. */
function deedOf(night: Night, entries: readonly Entry[], { id, action }: Entry): Omit<Deed, 'clear'> {
	const name = (person: string) => night.people.get(person)?.name ?? nameFrom(entries, person);
	const deed = { id, type: action.type, names: [] as string[] };
	switch (action.type) {
		case 'call':
			return { ...deed, names: action.people.map(name), throne: action.throne };
		case 'vacate':
			return { ...deed, names: [name(action.person)], throne: action.throne };
		case 'pick':
			return { ...deed, variant: action.variant };
		case 'title':
			return { ...deed, variant: action.variant };
		case 'hide':
		case 'guest':
			return { ...deed, names: [name(action.person)], on: action.on };
		case 'result': {
			const played = night.played.find((each) => each.id === action.bout);
			if (!played) return deed;
			const [a, b] = played.players;
			return { ...deed, names: (action.winner === b ? [b, a] : [a, b]).map(name), draw: action.winner === null, variant: played.variant };
		}
		default:
			return 'person' in action ? { ...deed, names: [name(action.person)] } : deed;
	}
}

/** The name of someone whose arrival was undone. */
function nameFrom(entries: readonly Entry[], person: string): string {
	for (const { action } of entries) if ((action.type === 'add' || action.type === 'join') && action.person === person) return action.name;
	return '';
}

/** A night, as the host describes it. Null if anything is wrong with it. */
export function readDetails(value: unknown): Details | null {
	const { name, when, place, featured, speed, real } = object(value);
	if (typeof name !== 'string' || typeof place !== 'string' || typeof when !== 'number' || !Number.isSafeInteger(when) || when < 0) return null;
	const title = cleanName(name, longestLine);
	const where = place.trim() ? cleanName(place, longestLine) : '';
	if (title === null || where === null || !isSpeed(speed) || typeof real !== 'boolean' || (featured !== null && !isVariant(featured))) return null;
	return { name: title, when, place: where, featured, speed, real };
}

/** Reads a message from a page. Anyone can send anything, so nothing in it is trusted. */
export function readWish(text: string): Wish | null {
	const { type, ...rest } = parseText(text);
	const { throne, variant, rounds, name, id, person, count, on, bout, side, winner } = rest;
	switch (type) {
		case 'there':
		case 'begin-round':
		case 'begin-decider':
		case 'redo':
		case 'stop':
		case 'end':
			return { type };
		case 'next':
			return isCount(throne) ? { type, throne } : null;
		case 'begin-title':
			return isVariant(variant) && isCount(rounds) && rounds <= mostTitleRounds ? { type, variant, rounds } : null;
		case 'add-person': {
			const clean = typeof name === 'string' ? cleanName(name) : null;
			return clean === null ? null : { type, name: clean };
		}
		case 'undo':
			return isCount(id) ? { type, id } : null;
		case 'details': {
			const details = readDetails(rest.details);
			return details && { type, details };
		}
		case 'thrones':
			return isCount(count) ? { type, count } : null;
		case 'rename': {
			const clean = typeof name === 'string' ? cleanName(name) : null;
			return isId(person) && clean !== null ? { type, person, name: clean } : null;
		}
		case 'hide':
		case 'guest':
			return isId(person) && typeof on === 'boolean' ? { type, person, on } : null;
		case 'remove':
		case 'out':
		case 'back':
			return isId(person) ? { type, person } : null;
		case 'vacate':
			return isId(person) && isCount(throne) ? { type, person, throne } : null;
		case 'pick':
			return isBout(bout) && isVariant(variant) ? { type, bout, variant } : null;
		case 'side':
			return isBout(bout) && isSide(side) ? { type, bout, side } : null;
		case 'result':
			if (!isBout(bout) || (winner !== null && !isId(winner)) || (variant !== undefined && !isVariant(variant))) return null;
			return { type, bout, winner, ...(variant !== undefined && { variant }) };
		default:
			return null;
	}
}

/** Reads what someone sent to join. `name` is null if it won't do. */
export function readJoin(text: string): { name: string | null; secret: string } | null {
	const { name, secret } = parseText(text);
	return typeof name === 'string' && isSecret(secret) ? { name: cleanName(name), secret } : null;
}

/** Reads a request from the host. Whoever calls this still has to check the key. */
export function readHost(text: string): { key: string; details: Details | null; person: string | null } | null {
	const { key, details, person } = parseText(text);
	return isSecret(key) ? { key, details: readDetails(details), person: isId(person) ? person : null } : null;
}

/** Longer messages are never read. */
export const longestNightMessage = 1024;

function parseText(text: string): Record<string, unknown> {
	if (text.length > longestNightMessage) return {};
	try {
		return object(JSON.parse(text));
	} catch {
		return {};
	}
}

const object = (value: unknown): Record<string, unknown> => (typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {});
const isCount = (value: unknown): value is number => Number.isSafeInteger(value) && (value as number) >= 0;
const isSide = (value: unknown): value is Side => value === 'white' || value === 'black';
/** People and nights have ids like games do. */
const isId = (value: unknown): value is string => typeof value === 'string' && isGameId(value);
const isBout = (value: unknown): value is string => typeof value === 'string' && /^\d{1,6}(\.\d{1,2})?$/.test(value);
export type { Speed };
