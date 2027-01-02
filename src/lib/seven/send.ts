import type { CountName } from './counts.ts';

/** Do Not Track, or Global Privacy Control. Either one means we count nothing. */
export function asksForPrivacy(browser: object = navigator): boolean {
	const { doNotTrack, globalPrivacyControl } = browser as { doNotTrack?: string | null; globalPrivacyControl?: boolean };
	return doNotTrack === '1' || doNotTrack === 'yes' || globalPrivacyControl === true;
}

/** Sends one name, and nothing else. If it gets lost, nobody minds. */
export function sendCount(name: CountName): void {
	if (asksForPrivacy()) return;
	// `keepalive` lets it finish even if the page is closing.
	fetch(`${__GAME_SERVER__}/counts`, { method: 'POST', body: name, keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer' }).catch(() => {});
}
