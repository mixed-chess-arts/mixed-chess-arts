import { error } from '@sveltejs/kit';

/**
 * Turns each new feature on or off on the live site. Previews, the dev server and the browser tests have
 * them all on. While one is off, hide every link to it with `isOn`, and give its pages this `+page.ts`:
 *
 *     export const prerender = isOn('night');
 *     export const load: PageLoad = () => needs('night');
 *
 * Both lines are needed. The first leaves the page out of the build, and the second stops 404.html, which
 * can open any address, from showing it anyway. vite.config.ts reads this list too, for the content policy.
 */
export const live = {
	night: false,
	match: false,
	/** The badge, the passport and the anonymous counts. */
	seven: false,
	accounts: false,
	story: false,
	week: false,
	ratings: false,
	achievements: false
};

export type Feature = keyof typeof live;

export const isOn = (feature: Feature): boolean => __ALL_ON__ || live[feature];

/** Gives a 404 if the feature is off. */
export function needs(feature: Feature, on = isOn(feature)): void {
	if (!on) error(404);
}
