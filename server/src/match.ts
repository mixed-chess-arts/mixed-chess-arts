import { EventKeeper } from './event.ts';

/** One match of up to three rounds. Session 21 in docs/SESSIONS-4.md fills it in. Nothing makes one yet. */
export class MatchRoom extends EventKeeper {
	protected override ended(): void {
		throw new Error('There are no matches yet');
	}
}
