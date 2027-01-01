/**
 * Picks chess puzzles from the Lichess puzzle database (CC0). Needs no judging, because thousands have played
 * them, but ffish still has to prove that only one first move wins.
 *   curl -s https://database.lichess.org/lichess_db_puzzle.csv.zst | zstd -dc |
 *     node scripts/puzzles/chess.ts <how many> [puzzles.json ...] > ready.json
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import Module from 'ffish-es6';
import { solve } from '../../src/lib/rules/prove.ts';

const [wanted, ...files] = process.argv.slice(2);
const taken = new Set(files.flatMap((file) => JSON.parse(readFileSync(file, 'utf8')).map(({ id }: { id: string }) => id)));
const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();

interface Row {
	id: string;
	fen: string;
	moves: string[];
	own: number;
	url: string;
}
/** A fair sample of the well-liked ones for each number of moves, without keeping millions in memory. */
const sample: Record<number, { seen: number; rows: Row[] }> = { 1: { seen: 0, rows: [] }, 2: { seen: 0, rows: [] }, 3: { seen: 0, rows: [] } };
for await (const line of createInterface({ input: process.stdin })) {
	const own = Number(/\bmateIn([123])\b/.exec(line)?.[1]);
	if (!own) continue;
	const [id, fen, moves, rating, , popularity, plays, , url] = line.split(',');
	if (+popularity < 92 || +plays < 2000 || +rating > 1900 || taken.has(`lichess-${id}`)) continue;
	const { rows, seen } = sample[own];
	sample[own].seen++;
	const at = rows.length < 200 ? rows.length : Math.floor(Math.random() * (seen + 1));
	if (at < 200) rows[at] = { id, fen, moves: moves.split(' '), own, url };
}

const ready: object[] = [];
for (let n = 0; ready.length < Number(wanted) && n < 600; n++) {
	const row = sample[(n % 3) + 1].rows.pop();
	if (!row) continue;
	const board = new ffish.Board('chess', row.fen);
	const before = board.fen();
	board.push(row.moves[0]);
	const position = board.fen();
	const solution = solve(board, row.own, row.moves.slice(1));
	board.delete();
	if (!solution) continue;
	const [, game, side, ply] = /lichess\.org\/(\w+)(\/black)?#(\d+)/.exec(row.url) ?? [];
	if (!game) continue;
	ready.push({ id: `lichess-${row.id}`, variant: 'chess', position, solution, difficulty: row.own, source: `https://lichess.org/game/${game}${side ?? ''}#${ply}`, setup: { position: before, move: row.moves[0] } });
}
console.error({ found: ready.length, looked: Object.values(sample).map(({ seen }) => seen) });
console.log(JSON.stringify(ready, null, '\t'));
process.exit(0);
