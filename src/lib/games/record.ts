/**
 * One game as plain data, for saving, sending and opening again. It has nothing to do with pages, so
 * the game server can use it too.
 *
 *     const text = writeRecord(recordOf(game, { from: 'computer', players }));
 *     const game = openRecord(rules, readRecord(text));
 */
import type { Game } from '#lib/rules/game.ts';
import type { Rules } from '#lib/rules/index.ts';
import { variantIds, type Ending, type Result, type Side, type VariantId } from '#lib/rules/types.ts';

/** Goes up when the shape of the text changes. `readRecord` must still read every older one. */
const version = 1;

const sources = ['computer', 'friend', 'challenge', 'night', 'match', 'survival', 'analysis'] as const;
/** Which part of the site it was played in. Analysis refuses a game against someone else that has no result yet. */
export type Source = (typeof sources)[number];
/** Played through our game server, so looking at one in analysis before it ends would be cheating. */
export const isOnline = (from: Source): boolean => from === 'challenge' || from === 'night' || from === 'match';

/** The level is whatever number the part of the site it came from uses. */
export type Player = { kind: 'person' } | { kind: 'computer'; level: number };

export interface GameRecord {
	variant: VariantId;
	/** The position it began from. Left out for the usual one. */
	start?: string;
	/** As ffish writes them, oldest first. */
	moves: string[];
	/** Null while it is still being played. */
	result: Result | null;
	players: Record<Side, Player>;
	from: Source;
}

/** The text is not a game we can open. `move` counts from 1, if one move is to blame. */
export class RecordError extends Error {
	override name = 'RecordError';
	constructor(
		message: string,
		readonly move?: number
	) {
		super(message);
	}
}

/** Give `result` when the game ended in a way ffish can't know about: out of time, or resigned. */
export function recordOf(game: Game, details: Pick<GameRecord, 'players' | 'from'> & { result?: Result | null }): GameRecord {
	const status = game.status();
	const result = status.over ? { winner: status.winner, reason: status.reason } : (details.result ?? null);
	return {
		variant: game.variant,
		...(game.start === undefined ? {} : { start: game.start }),
		moves: game.history(),
		result,
		players: details.players,
		from: details.from
	};
}

export function writeRecord({ variant, start, moves, result, players, from }: GameRecord): string {
	return JSON.stringify({ version, variant, start, moves: moves.join(' '), result, players, from });
}

/** Reads the text and checks its shape. `openRecord` checks the moves. Throws a `RecordError`. */
export function readRecord(text: string): GameRecord {
	let data: unknown;
	try {
		data = JSON.parse(text);
	} catch {
		throw new RecordError('This is not a saved game');
	}
	const saved = object(data, 'game');
	// When there is a version 2, turn version 1 into it here.
	if (saved.version !== version) throw new RecordError(`Cannot read version ${String(saved.version)} of a saved game`);
	const { start, moves } = saved;
	if (start !== undefined && typeof start !== 'string') throw new RecordError('The starting position is not text');
	if (typeof moves !== 'string') throw new RecordError('The moves are not text');
	const players = object(saved.players, 'players');
	return {
		variant: oneOf(variantIds, saved.variant, 'variant'),
		...(start === undefined ? {} : { start }),
		moves: moves.split(' ').filter(Boolean),
		result: saved.result === null ? null : readResult(object(saved.result, 'result')),
		players: { white: readPlayer(players.white), black: readPlayer(players.black) },
		from: oneOf(sources, saved.from, 'source')
	};
}

/**
 * Plays the whole game again, so every move and the result are checked by ffish. Call `dispose()` on
 * the game when finished. Throws a `RecordError` that says which move went wrong.
 */
export function openRecord(rules: Rules, record: GameRecord): Game {
	let game: Game;
	try {
		game = rules.newGame(record.variant, record.start);
	} catch {
		throw new RecordError('The starting position is not valid');
	}
	try {
		record.moves.forEach((move, index) => {
			if (!game.play(move)) throw new RecordError(`Move ${index + 1}, ${move}, is not legal`, index + 1);
		});
		checkResult(game, record.result);
		return game;
	} catch (error) {
		game.dispose();
		throw error;
	}
}

function checkResult(game: Game, result: Result | null): void {
	const status = game.status();
	const right = status.over
		? result?.winner === status.winner && result.reason === status.reason
		: !result || result.reason === 'time' || result.reason === 'resigned' || (result.reason === 'too-long' && result.winner === null);
	if (!right) throw new RecordError('The result does not match the moves');
}

// A Record, so the type check fails if an ending is missing here.
const endings = Object.keys({
	checkmate: 0, stalemate: 0, 'king-exploded': 0, 'no-pieces': 0, 'facing-kings': 0, 'both-passed': 0,
	'insufficient-material': 0, 'move-limit': 0, repetition: 0, time: 0, resigned: 0, 'too-long': 0
} satisfies Record<Ending, 0>) as Ending[];

const readResult = ({ winner, reason }: Record<string, unknown>): Result => ({
	winner: winner === null ? null : oneOf(['white', 'black'] as const, winner, 'winner'),
	reason: oneOf(endings, reason, 'reason')
});

function readPlayer(value: unknown): Player {
	const { kind, level } = object(value, 'player');
	if (kind === 'person') return { kind };
	if (kind === 'computer' && typeof level === 'number') return { kind, level };
	throw new RecordError('Cannot read a player');
}

function object(value: unknown, name: string): Record<string, unknown> {
	if (typeof value !== 'object' || value === null) throw new RecordError(`The ${name} is missing`);
	return value as Record<string, unknown>;
}

function oneOf<T extends string>(allowed: readonly T[], value: unknown, name: string): T {
	if (!allowed.includes(value as T)) throw new RecordError(`Unknown ${name}: ${String(value)}`);
	return value as T;
}
