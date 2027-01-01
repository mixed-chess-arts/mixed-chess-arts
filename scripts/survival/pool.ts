/** Many copies of games.ts at once. */
import { fork, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import type { Job, Score } from './games.ts';

export interface Pool {
	/** Plays this many games, and adds them up for the upper step. An even number, as openings are played twice. */
	play(job: Job, games: number): Promise<Score>;
	close(): void;
}

export async function startPool(size: number): Promise<Pool> {
	const workers = Array.from({ length: size }, () => fork(fileURLToPath(new URL('games.ts', import.meta.url))));
	const answer = (worker: ChildProcess) =>
		new Promise<unknown>((resolve, reject) => {
			const stopped = () => reject(new Error('A player stopped'));
			worker.once('exit', stopped);
			worker.once('message', (message) => {
				worker.off('exit', stopped);
				resolve(message);
			});
		});
	await Promise.all(workers.map(answer));
	const free = [...workers];
	const waiting: ((worker: ChildProcess) => void)[] = [];

	async function pair(job: Job): Promise<Score> {
		const worker = free.pop() ?? (await new Promise<ChildProcess>((resolve) => waiting.push(resolve)));
		worker.send(job);
		const score = (await answer(worker)) as Score;
		const next = waiting.shift();
		if (next) next(worker);
		else free.push(worker);
		return score;
	}

	return {
		async play(job, games) {
			const scores = await Promise.all(Array.from({ length: games / 2 }, () => pair(job)));
			return scores.reduce((a, b) => ({ won: a.won + b.won, drawn: a.drawn + b.drawn, lost: a.lost + b.lost }));
		},
		close: () => workers.forEach((worker) => worker.kill())
	};
}
