/**
 * Plays two steps of the ladder against each other, for tune.ts. It runs as a separate process, so
 * that many can play at once. Each message in is a `Job`, and each message out is a `Score`.
 */
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import Module from 'ffish-es6';
import { Engine, type Stockfish } from '../../src/lib/engine/engine.ts';
import { pickMove } from '../../src/lib/engine/levels.ts';
import { Game } from '../../src/lib/rules/game.ts';
import type { VariantId } from '../../src/lib/rules/types.ts';
import type { Step } from '../../src/lib/survival/ladder.ts';

export interface Job {
	variant: VariantId;
	lower: Step;
	upper: Step;
}

/** How the upper step did in two games from the same opening, one on each side. */
export interface Score {
	won: number;
	drawn: number;
	lost: number;
}

/** Both sides start with this many random moves, or two steps with no random moves would play one game for ever. */
const openingMoves = 4;
/** Two weak players can shuffle for hundreds of moves. Then it is a draw. */
const longest = 400;

const ffish = await Module({ wasmBinary: readFileSync(createRequire(import.meta.url).resolve('ffish-es6/ffish.wasm')) } as object);
new ffish.Board().delete();

/** The engine, without being told again what it knows. Setting the same variant again takes four times as long as a short search. */
async function startPlayer(): Promise<{ engine: Engine; forget: () => void }> {
	const require = createRequire(import.meta.url);
	const script = require.resolve('fairy-stockfish-nnue.wasm/stockfish.js');
	const stockfish: Stockfish = await require(script)({ wasmBinary: readFileSync(script.replace(/\.js$/, '.wasm')) });
	const known = new Map<string, string>();
	const engine = await Engine.start({
		addMessageListener: (listener) => stockfish.addMessageListener(listener),
		postMessage(command) {
			const [, option, value] = /^setoption name (.+) value (.+)$/.exec(command) ?? [];
			if (option && known.get(option) === value) return;
			if (option) known.set(option, value);
			stockfish.postMessage(command);
		}
	});
	return { engine, forget: () => stockfish.postMessage('ucinewgame') };
}

// One each, as on the site. With one between them, the weaker could use what the stronger had worked out.
const players = { upper: await startPlayer(), lower: await startPlayer() };

const legal = (game: Game) => game.legalMoves().map((move) => move.uci);

/** A few random moves that do not end the game. */
function opening(variant: VariantId): string[] {
	for (;;) {
		const game = new Game(ffish, variant);
		for (let n = 0; n < openingMoves && !game.status().over; n++) {
			const moves = legal(game);
			game.play(moves[Math.floor(Math.random() * moves.length)]);
		}
		const moves = game.history();
		const over = game.status().over;
		game.dispose();
		if (!over) return moves;
	}
}

async function play({ variant, lower, upper }: Job): Promise<Score> {
	const score: Score = { won: 0, drawn: 0, lost: 0 };
	const first = opening(variant);
	for (const side of ['white', 'black'] as const) {
		const game = new Game(ffish, variant);
		for (const move of first) game.play(move);
		players.upper.forget();
		players.lower.forget();
		while (!game.status().over && game.history().length < longest) {
			const [step, player] = game.turn() === side ? [upper, players.upper] : [lower, players.lower];
			game.play(await pickMove(player.engine, { variant, history: game.history(), legal: legal(game) }, step));
		}
		const status = game.status();
		game.dispose();
		if (!status.over || !status.winner) score.drawn++;
		else if (status.winner === side) score.won++;
		else score.lost++;
	}
	return score;
}

process.on('message', async (job: Job) => process.send!(await play(job)));
process.send!('ready');
