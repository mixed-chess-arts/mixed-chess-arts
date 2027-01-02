import { DurableObject } from 'cloudflare:workers';
import type { EventGame, EventOf, GameNow, GameReport } from '../../src/lib/challenge/event.ts';
import { randomText } from '../../src/lib/challenge/protocol.ts';

/** What a night and a match have in common: they make games, and hear once how each one ended. */
export abstract class EventKeeper extends DurableObject<Env> {
	/** Makes a game and returns its id. Fails if the starting position is not valid. */
	protected async startGame(details: EventGame): Promise<string> {
		const id = randomText(16);
		await this.env.GAMES.get(this.env.GAMES.idFromName(id)).createForEvent(details, id);
		return id;
	}

	/**
	 * A game calls this when it ends, and again if it got no answer. Only the first one counts. If `ended`
	 * fails, nothing it stored is kept, and the game tries again later.
	 */
	async gameEnded(report: GameReport): Promise<void> {
		const { storage } = this.ctx;
		const key = `ended:${report.game}`;
		storage.transactionSync(() => {
			if (storage.kv.get(key)) return;
			this.ended(report);
			storage.kv.put(key, true);
		});
	}

	/** A game in a night calls this after each move. One may get lost, because the next makes up for it. */
	gameMoved(_now: GameNow): void {}

	/**
	 * Runs once for each game. It can't wait for anything, because that is what makes it safe: only change
	 * `this.ctx.storage` here. To write to the database or tell people, do it after, such as from an alarm.
	 */
	protected abstract ended(report: GameReport): void;
}

/** The night or match a game belongs to. */
export function keeperOf(env: Env, { kind, id }: EventOf): DurableObjectStub<EventKeeper> {
	const all = kind === 'night' ? env.NIGHTS : env.MATCHES;
	return all.get(all.idFromName(id));
}
