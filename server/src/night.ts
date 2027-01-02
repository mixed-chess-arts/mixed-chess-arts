import { EventKeeper } from './event.ts';

/** One fight night. Session 20 in docs/SESSIONS-4.md fills it in. Nothing makes one yet. */
export class NightRoom extends EventKeeper {
	protected override ended(): void {
		throw new Error('There are no nights yet');
	}
}
