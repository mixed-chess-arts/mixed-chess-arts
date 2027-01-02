import { onFinished, onStarted } from '#lib/games/finished.ts';
import type { VariantId } from '#lib/rules/types.ts';
import { forget, keep, recall } from '#lib/saving/index.ts';
import { emptyBadge, readBadge, withElsewhere, withFinished, writeBadge, type Badge } from './badge.ts';
import { countsFor } from './counts.ts';
import { sendCount } from './send.ts';

const key = 'seven';

/** The badge in this browser, for any component. Empty until the page is running. */
class Seven {
	badge: Badge = $state.raw(emptyBadge);
	/** The side that the game just finished filled in, if it was a new one. */
	fresh: VariantId | null = $state(null);

	/** Reads it again, because another tab may have changed it. */
	open(): void {
		this.badge = readBadge(recall(key));
	}

	finish(variant: VariantId): void {
		this.open();
		const before = this.badge;
		this.#change(withFinished(before, variant));
		this.fresh = this.badge === before ? null : variant;
	}

	addElsewhere(variants: readonly VariantId[]): void {
		this.open();
		this.#change(withElsewhere(this.badge, variants));
	}

	clear(): void {
		forget(key);
		this.fresh = null;
		this.badge = emptyBadge;
	}

	#change(badge: Badge): void {
		if (badge === this.badge) return;
		this.badge = badge;
		keep(key, writeBadge(badge));
	}
}

export const seven = new Seven();

/** Fills in the badge and sends the anonymous counts, for as long as the page is open. Returns what stops it. */
export function watchGames(): () => void {
	seven.open();
	const stops = [
		onStarted(({ variant }) => {
			seven.fresh = null;
			sendCount(`started:${variant}`);
		}),
		onFinished((game) => {
			seven.open();
			const before = seven.badge.here.length;
			seven.finish(game.variant);
			for (const name of countsFor(game, before, seven.badge.here.length)) sendCount(name);
		})
	];
	const changed = (event: StorageEvent) => (event.key === key || event.key === null) && seven.open();
	window.addEventListener('storage', changed);
	return () => {
		for (const stop of stops) stop();
		window.removeEventListener('storage', changed);
	};
}
