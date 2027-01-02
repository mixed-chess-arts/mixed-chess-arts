import { Line } from '#lib/challenge/line.ts';
import type { Refusal } from './night.ts';
import { nightProtocol, type BoardView, type NightAnswer, type NightView, type Role, type Wish } from './protocol.ts';
import { lookAtNight } from './calls.ts';

/** How often the host's page asks who is away. The server says nothing about it by itself. */
const askEvery = 30_000;

/** A night as one page sees it. The server decides everything, and this shows what it says. */
export class Live<View extends NightView> {
	readonly #line: Line<Wish, NightAnswer<View>>;
	readonly #asking: ReturnType<typeof setInterval> | undefined;
	#closed = false;

	/** The last thing the server said. Undefined until it has. */
	view: View | undefined = $state.raw();
	online = $state(true);
	/** The server closed the connection for good. */
	ended: 'gone' | 'elsewhere' | 'removed' | undefined = $state();
	/** Why the last thing asked for did not happen. */
	refused: Refusal | 'offline' | undefined = $state();
	/** Only for the big screen: each game by its id. */
	boards: Record<string, BoardView> = $state.raw({});
	/** The server's time minus this device's. */
	ahead = 0;

	constructor(id: string, role: Role, secret?: string) {
		this.#line = new Line(`/nights/${id}/${role}`, secret ? [nightProtocol, secret] : [nightProtocol], {
			answer: (answer) => this.#hear(answer),
			online: (online) => (this.online = online),
			failed: () => void this.#checkGone(id)
		});
		if (role === 'host') this.#asking = setInterval(() => document.visibilityState === 'visible' && this.#line.send({ type: 'there' }), askEvery);
	}

	ask = (wish: Wish): void => {
		this.refused = this.#line.send(wish) ? undefined : 'offline';
	};

	dispose(): void {
		this.#closed = true;
		clearInterval(this.#asking);
		this.#line.close();
	}

	#hear(answer: NightAnswer<View>): void {
		if (answer.type === 'bye') {
			this.ended = answer.why;
			this.dispose();
		} else if (answer.type === 'board') {
			const { board } = answer;
			// Two moves may arrive in the wrong order.
			if ((this.boards[board.game]?.moves.length ?? 0) <= board.moves.length) this.boards = { ...this.boards, [board.game]: board };
		} else {
			this.ahead = answer.view.now - Date.now();
			this.view = answer.view;
			if (answer.refused) this.refused = answer.refused;
		}
	}

	async #checkGone(id: string): Promise<void> {
		const look = await lookAtNight(id).catch(() => null); // no connection at all
		if (look?.state === 'gone' && !this.#closed) this.#hear({ type: 'bye', why: 'gone' });
	}
}
