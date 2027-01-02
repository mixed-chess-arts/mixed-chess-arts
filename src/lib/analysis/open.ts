/** Opening a game to look through: from a link, or from something pasted. */
import { isOnline, openRecord, readRecord, RecordError, writeRecord, type GameRecord } from '#lib/games/record.ts';
import type { Game, Result, Rules, Side, VariantId } from '#lib/rules/index.ts';
import { matchMove } from './names.ts';

/** Why something could not be opened. The page turns it into words. */
export type Problem =
	| { kind: 'empty' }
	/** A link or saved game that is damaged, or from something else. */
	| { kind: 'unreadable' }
	| { kind: 'variant'; name: string }
	| { kind: 'position'; variant: VariantId }
	/** `number` is as people count: White's first move and Black's reply are both 1. */
	| { kind: 'move'; number: number; side: Side; text: string }
	/** Still being played against a person, so looking at it here would be cheating. */
	| { kind: 'playing' };

export class OpenError extends Error {
	override name = 'OpenError';
	constructor(readonly problem: Problem) {
		super(`Could not open the game: ${JSON.stringify(problem)}`);
	}
}

const person = { kind: 'person' } as const;
export const people: GameRecord['players'] = { white: person, black: person };

/** A variant's first position, with nothing played. */
export const emptyGame = (variant: VariantId): GameRecord => ({ variant, moves: [], result: null, players: people, from: 'analysis' });

/**
 * The part of an address that holds a whole game. Browsers never send what comes after `#`, so only
 * people with the link can see it. It wraps the saved game's own text, so old links open as long as
 * old saved games do.
 */
export function writeLink(record: GameRecord): string {
	const bytes = new TextEncoder().encode(writeRecord(record));
	const text = btoa(String.fromCharCode(...bytes));
	return `#${text.replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '')}`;
}

export function readLink(hash: string): GameRecord {
	try {
		const text = atob(hash.replace(/^#/, '').replaceAll('-', '+').replaceAll('_', '/'));
		return readRecord(new TextDecoder().decode(Uint8Array.from(text, (each) => each.charCodeAt(0))));
	} catch {
		throw new OpenError({ kind: 'unreadable' });
	}
}

/** Plays a saved game through. Refuses one that is still going on between two people in different places. */
export function openGame(rules: Rules, record: GameRecord): Game {
	if (isOnline(record.from) && !record.result) throw new OpenError({ kind: 'playing' });
	try {
		return openRecord(rules, record);
	} catch (error) {
		if (!(error instanceof RecordError)) throw error;
		if (error.move === undefined) throw new OpenError({ kind: 'unreadable' });
		throw new OpenError({ kind: 'move', ...place(rules, record, error.move - 1), text: record.moves[error.move - 1] });
	}
}

/** Whose move it is after `played` moves, and its number. */
function place(rules: Rules, { variant, start }: GameRecord, played: number): { number: number; side: Side } {
	const game = rules.newGame(variant, start);
	const first = game.turn();
	game.dispose();
	return count(first, played);
}

/** The number and side of the move after `played` moves, in a game where `first` began. */
export function count(first: Side, played: number): { number: number; side: Side } {
	const ply = played + (first === 'white' ? 0 : 1);
	return { number: Math.floor(ply / 2) + 1, side: ply % 2 === 0 ? 'white' : 'black' };
}

export interface Pasted {
	record: GameRecord;
	/**
	 * Moves left out, because by our rules the game was already over. Lichess lets people play on after
	 * the same position comes up three times, for example.
	 */
	left: number;
}

/**
 * Reads whatever someone pasted: a link to this page, a position, a list of moves, or a game copied from
 * Lichess or PyChess (PGN). `variant` is used unless the text names its own.
 */
export function readPasted(rules: Rules, pasted: string, variant: VariantId): Pasted {
	const text = pasted.trim();
	if (!text) throw new OpenError({ kind: 'empty' });
	const link = /\/analysis\/?(#\S+)$/.exec(text);
	if (link) return { record: readLink(link[1]), left: 0 };

	const tags = new Map([...text.matchAll(/^\s*\[(\w+)\s+"((?:[^"\\]|\\.)*)"\]/gm)].map(([, name, value]) => [name, value]));
	const named = tags.get('Variant');
	if (named) variant = variantCalled(named);
	let rest = text.replace(/^\s*\[\w+\s+"(?:[^"\\]|\\.)*"\]/gm, '').trim();
	let start = tags.get('FEN');
	// A position on its own line, or followed by moves. Only a position has this many slashes.
	const position = /^(?:\S+\/){7,}\S+(?: +[wb](?=\s|$)(?: +(?:-|[KQkq]+)(?=\s|$))?(?: +(?:-|[a-i]\d+)(?=\s|$))?(?: +\d+(?=\s|$)){0,2})?/.exec(rest);
	if (position) {
		start = position[0];
		rest = rest.slice(start.length);
	}

	let game: Game;
	try {
		game = rules.newGame(variant, start);
	} catch {
		throw new OpenError({ kind: 'position', variant });
	}
	try {
		const first = game.turn();
		const moves = movesIn(rest);
		let left = 0;
		for (const [index, move] of moves.entries()) {
			if (game.status().over) {
				left = moves.length - index;
				break;
			}
			const uci = matchMove(game, move);
			if (!uci) throw new OpenError({ kind: 'move', ...count(first, index), text: move.slice(0, 20) });
			game.play(uci);
		}
		const status = game.status();
		const result = status.over ? { winner: status.winner, reason: status.reason } : resultIn(tags);
		// The same start as usual is left out, so the page shows it like any other game.
		const usual = start !== undefined && isUsual(rules, variant, start);
		return { record: { variant, ...(start && !usual ? { start } : {}), moves: game.history(), result, players: people, from: 'analysis' }, left };
	} finally {
		game.dispose();
	}
}

function isUsual(rules: Rules, variant: VariantId, start: string): boolean {
	const [usual, given] = [rules.newGame(variant), rules.newGame(variant, start)];
	try {
		return usual.fen() === given.fen();
	} finally {
		usual.dispose();
		given.dispose();
	}
}

/** What Lichess and PyChess call each variant, in small letters. */
const names: Record<string, VariantId> = {
	standard: 'chess', chess: 'chess', 'from position': 'chess', antichess: 'antichess', atomic: 'atomic', chaturanga: 'chaturanga',
	xiangqi: 'xiangqi', janggi: 'janggi', shogi: 'shogi'
};

function variantCalled(name: string): VariantId {
	const found = names[name.trim().toLowerCase()];
	if (!found) throw new OpenError({ kind: 'variant', name: name.slice(0, 40) });
	return found;
}

/** Just the moves: no comments, other lines, move numbers, marks or result. */
function movesIn(text: string): string[] {
	let plain = text.replace(/\{[^}]*\}/g, ' ').replace(/;.*$/gm, ' ');
	// Other lines are in brackets, and can hold more of them.
	for (let before = ''; before !== plain; ) [before, plain] = [plain, plain.replace(/\([^()]*\)/g, ' ')];
	return plain
		.replace(/\$\d+/g, ' ')
		.replace(/(^|\s)(?:1-0|0-1|1\/2-1\/2|½-½|\*)(?=\s|$)/g, ' ')
		.replace(/(^|[\s,])\d+\s*(?:\.+|…)/g, '$1')
		.split(/[\s,]+/)
		.filter((word) => word && !/^(?:e\.?p\.?|[!?]+|[+=-]+\/?[+=-]*)$/.test(word) || word === '--');
}

/** How the game ended, if it says so and ffish could not know. */
function resultIn(tags: Map<string, string>): Result | null {
	const winner = ({ '1-0': 'white', '0-1': 'black' } as const)[tags.get('Result') ?? ''];
	if (!winner) return null;
	// Lichess writes "Normal" when nobody ran out of time. With moves still to play, someone resigned.
	const reason = ({ 'Time forfeit': 'time', Normal: 'resigned' } as const)[tags.get('Termination') ?? ''];
	return reason ? { winner, reason } : null;
}
