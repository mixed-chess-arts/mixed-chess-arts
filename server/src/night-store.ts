/** Nights in the database, where they stay for good. The tables are in ../migrations/0101_nights.sql. */
import { readRecord, writeRecord } from '../../src/lib/games/record.ts';
import type { GameResult, NightResults, NightSummary, PersonResult } from '../../src/lib/night/results.ts';
import type { VariantId } from '../../src/lib/rules/types.ts';

/** Writes the whole night again, all or nothing, so it can be done as often as needed. */
export async function storeNight(db: D1Database, { id, name, when, place, people, games, best, players, list, titles }: NightResults, ended: boolean): Promise<void> {
	const tables = ['night_people', 'night_games', 'night_titles'];
	await db.batch([
		db.prepare('INSERT OR REPLACE INTO nights (id, name, starts, place, ended, people, games, best_person, best_defences) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
			.bind(id, name, when, place, Number(ended), people, games, best?.person ?? null, best?.defences ?? null),
		...tables.map((table) => db.prepare(`DELETE FROM ${table} WHERE night = ?`).bind(id)),
		...players.map((row) =>
			db.prepare('INSERT INTO night_people (night, person, name, games, wins, draws, variants, defences) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
				.bind(id, row.id, row.name, row.games, row.wins, row.draws, row.variants, row.defences)
		),
		...list.map((game, n) =>
			db.prepare('INSERT INTO night_games (night, n, kind, throne, variant, first, second, white, winner, by_hand, at, record) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
				.bind(id, n, game.kind, game.throne, game.variant, ...game.players, game.white, game.winner, Number(game.byHand), game.at, game.record && writeRecord(game.record))
		),
		...titles.map(({ variant, winner }, n) => db.prepare('INSERT INTO night_titles (night, n, variant, winner) VALUES (?, ?, ?, ?)').bind(id, n, variant, winner))
	]);
}

interface NightRow {
	id: string;
	name: string;
	starts: number;
	place: string;
	people: number;
	games: number;
	best_person: string | null;
	best_defences: number | null;
}

interface GameRow {
	kind: GameResult['kind'];
	throne: number | null;
	variant: VariantId;
	first: string;
	second: string;
	white: string | null;
	winner: string | null;
	by_hand: number;
	at: number;
	record: string | null;
}

const summary = ({ id, name, starts, place, people, games }: NightRow): NightSummary => ({ id, name, when: starts, place, people, games });

/** The newest first. A night where nobody played is not worth listing. */
export async function pastNights(db: D1Database): Promise<NightSummary[]> {
	const { results } = await db.prepare('SELECT * FROM nights WHERE ended = 1 AND games > 0 ORDER BY starts DESC LIMIT 200').all<NightRow>();
	return results.map(summary);
}

/** For the host, such as on another phone. */
export async function openNights(db: D1Database): Promise<NightSummary[]> {
	const { results } = await db.prepare('SELECT * FROM nights WHERE ended = 0 ORDER BY starts DESC LIMIT 20').all<NightRow>();
	return results.map(summary);
}

export async function findNight(db: D1Database, id: string): Promise<NightResults | null> {
	const ask = (query: string) => db.prepare(query).bind(id);
	// `rowid` is the order they were written in, which is the order of the table.
	const [nights, players, games, titles] = await db.batch([
		ask('SELECT * FROM nights WHERE id = ? AND ended = 1'),
		ask('SELECT person AS id, name, games, wins, draws, variants, defences FROM night_people WHERE night = ? ORDER BY rowid'),
		ask('SELECT * FROM night_games WHERE night = ? ORDER BY n'),
		ask('SELECT variant, winner FROM night_titles WHERE night = ? ORDER BY n')
	]);
	const [night] = nights.results as NightRow[];
	if (!night) return null;
	return {
		...summary(night),
		best: night.best_person === null ? null : { person: night.best_person, defences: night.best_defences! },
		titles: titles.results as NightResults['titles'],
		players: players.results as PersonResult[],
		list: (games.results as GameRow[]).map(({ kind, throne, variant, first, second, white, winner, by_hand, at, record }) => ({
			kind, throne, variant, players: [first, second], white, winner, byHand: by_hand === 1, at, record: record === null ? null : readRecord(record)
		}))
	};
}

/** Takes someone's name out of a night that is over. False if they were not in it. */
export async function forgetName(db: D1Database, night: string, person: string): Promise<boolean> {
	const { meta } = await db.prepare('UPDATE night_people SET name = NULL WHERE night = ? AND person = ?').bind(night, person).run();
	return meta.changes > 0;
}
