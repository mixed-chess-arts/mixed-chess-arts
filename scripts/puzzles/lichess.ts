/**
 * Finds atomic or antichess puzzles in real games. Download a month from https://database.lichess.org
 * (CC0), then:
 *   zstd -dc month.pgn.zst | node scripts/puzzles/lichess.ts atomic <part> <parts> <seconds> > found.jsonl
 * Each process takes its own share of the games, so several can run at once.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createInterface } from 'node:readline';
import Module, { type Board } from 'ffish-es6';
import { solve } from '../../src/lib/rules/prove.ts';

const [variant, part, parts, seconds] = [process.argv[2], ...process.argv.slice(3).map(Number)] as [string, number, number, number];
const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();

const strongEnough = 1700;
const stop = Date.now() + seconds * 1000;
let tags: Record<string, string> = {};
let game = -1;
const seen = { games: 0, strange: 0, tried: 0, found: 0 };

/** ffish and Lichess add + and # differently, so compare without them. */
const bare = (san: string) => san.replace(/[+#]+$/, '');
function fromSan(board: Board, san: string): string | undefined {
	const at = board.legalMovesSan().split(' ').findIndex((each) => bare(each) === bare(san));
	return at < 0 ? undefined : board.legalMoves().split(' ')[at];
}

function look(text: string): void {
	const { Result, Termination, WhiteElo, BlackElo, Site } = tags;
	if (Termination !== 'Normal' || Math.min(+WhiteElo, +BlackElo) < strongEnough || !/#\s/.test(text)) return;
	const sans = text.replace(/\{[^}]*\}/g, '').split(/\s+/).filter((word) => word && !/^\d+\.|^(1-0|0-1|1\/2-1\/2|\*)$/.test(word)).map((word) => word.replace(/[?!]+$/, ''));
	if (sans.length < 16) return;
	seen.games++;
	const board: Board = new ffish.Board(variant);
	try {
		const fens = [board.fen()];
		const moves: string[] = [];
		for (const san of sans) {
			const uci = fromSan(board, san);
			if (!uci) {
				seen.strange++;
				console.error(`ffish has no ${san} in ${board.fen()}`);
				return;
			}
			board.push(uci);
			moves.push(uci);
			fens.push(board.fen());
		}
		if (board.result(true) !== Result || Result === '1/2-1/2') return;
		// In antichess the loser often moves last, by taking the winner's last piece.
		const wonByLastMove = (moves.length % 2 === 1) === (Result === '1-0');
		// The winner to move, two or three of their own moves before the end.
		for (const own of [3, 2]) {
			const at = moves.length - 2 * own + (wonByLastMove ? 1 : 0);
			if (at < 10 || Number(fens[at].split(' ')[4]) > 60) continue;
			seen.tried++;
			const before: Board = new ffish.Board(variant, fens[at]);
			const solution = solve(before, own, moves.slice(at));
			before.delete();
			if (!solution) continue;
			seen.found++;
			const elo = Math.round((+WhiteElo + +BlackElo) / 2);
			console.log(JSON.stringify({ variant, position: fens[at], solution, source: `${Site}#${at}`, setup: { position: fens[at - 1], move: moves[at - 1] }, elo }));
			return;
		}
	} finally {
		board.delete();
	}
}

for await (const line of createInterface({ input: process.stdin })) {
	if (Date.now() > stop) break;
	const tag = /^\[(\w+) "(.*)"\]$/.exec(line);
	if (tag) {
		if (tag[1] === 'Event') [tags, game] = [{}, game + 1];
		tags[tag[1]] = tag[2];
	} else if (line && game % parts === part) look(line + ' ');
}
console.error(JSON.stringify(seen));
process.exit(0);
