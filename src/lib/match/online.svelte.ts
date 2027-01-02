import { call, keepSecret, Line } from '#lib/challenge/line.ts';
import { Seat } from '#lib/challenge/seat.svelte.ts';
import { keep, forget, recall } from '#lib/saving/index.ts';
import type { Rules } from '#lib/rules/index.ts';
import type { Text } from '#lib/text/en.ts';
import type { MatchAnswer, MatchAsk, MatchLook, MatchView } from './protocol.ts';
import type { Act, Ring } from './ring.ts';
import type { Format } from './settings.ts';

export const makeMatch = async (format: Format, name: string, secret: string): Promise<string> => (await call<{ id: string }>('/matches', { format, name, secret })).id;
export const lookAtMatch = (id: string): Promise<MatchLook> => call(`/matches/${id}`);
export const joinMatch = async (id: string, name: string, secret: string): Promise<boolean> => (await call<{ joined: boolean }>(`/matches/${id}/join`, { name, secret })).joined;

/** The secret that says which player you are. It opens every game of the match too. Your name is beside it, in case joining has to be tried again. */
const key = (id: string) => `match-${id}`;
export const keepMatch = (id: string, secret: string, name: string): boolean => keep(key(id), `${secret} ${name}`);
export function recallMatch(id: string): { secret: string; name: string } | null {
	const [secret, ...name] = recall(key(id))?.split(' ') ?? [];
	return secret ? { secret, name: name.join(' ') } : null;
}
export const forgetMatch = (id: string): boolean => forget(key(id));

/** A silent phone says nothing when it goes, so ask this often if they are still there. */
const asking = 60_000;

/** Your side of a match by link. The server decides everything. */
export class Online implements Ring {
	readonly #text: Text;
	readonly #rules: Rules;
	readonly #secret: string;
	readonly #line: Line<MatchAnswer, MatchAsk>;
	readonly #ticking: ReturnType<typeof setInterval>;
	readonly #asking: ReturnType<typeof setInterval>;
	/** The server's time minus this device's. */
	#ahead = 0;

	view: MatchView | undefined = $state.raw();
	sitting: Seat | undefined = $state.raw();
	game: string | undefined = $state();
	time = $state(Date.now());
	online = $state(true);
	/** The server closed the connection for good. */
	ended: 'gone' | 'elsewhere' | undefined = $state();

	constructor(text: Text, rules: Rules, id: string, secret: string) {
		this.#text = text;
		this.#rules = rules;
		this.#secret = secret;
		this.#line = new Line<MatchAnswer, MatchAsk>(id, secret, { answer: (answer) => this.#hear(answer), online: (online) => (this.online = online) }, 'matches');
		this.#ticking = setInterval(() => (this.time = Date.now() + this.#ahead), 500);
		this.#asking = setInterval(() => {
			const stage = this.view?.stage;
			if (document.visibilityState === 'visible' && stage && stage !== 'waiting' && stage !== 'over') this.#line.send({ type: 'there' });
		}, asking);
	}

	act(wish: Act): void {
		if (this.view) this.#line.send({ match: this.view.match, bout: this.view.bout, ...wish } as MatchAsk);
	}

	onward(): void {
		this.sitting?.dispose();
		this.sitting = undefined;
		this.game = undefined;
	}

	dispose(): void {
		this.#line.close();
		clearInterval(this.#ticking);
		clearInterval(this.#asking);
		this.onward();
	}

	#hear(answer: MatchAnswer): void {
		if (answer.type === 'bye') {
			this.ended = answer.why;
			this.dispose();
			return;
		}
		const { view } = answer;
		this.#ahead = view.now - Date.now();
		this.time = view.now;
		// A game that never finished has nothing to look at, and a new match has no old games.
		if (view.match !== this.view?.match || (view.ended && view.ended.how !== 'won')) this.onward();
		this.view = view;
		const game = view.stage === 'playing' ? view.rounds.at(-1)!.bouts.at(-1)!.game! : undefined;
		if (!game || game === this.game) return;
		this.onward();
		// So that the game is counted once on this device. See countOnce in challenge/line.ts.
		keepSecret(game, this.#secret);
		this.game = game;
		this.sitting = new Seat(this.#text, this.#rules, game, this.#secret);
	}
}
