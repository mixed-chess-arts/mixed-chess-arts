import { isOn, needs } from '#lib/site/switches.ts';
import { loadFeature } from '#lib/text/features.ts';
import type { Lang } from '#lib/text/languages.ts';

export const matchIsOn = isOn('match');

/** What every match page loads: its own words, those it shares with challenge games, and a line of rules for each variant. */
export async function loadWords(lang: Lang = 'en') {
	needs('match');
	const [words, shared, { reminders }] = await Promise.all([loadFeature('match', lang), loadFeature('challenge', lang), loadFeature('survival', lang)]);
	return { words, shared, reminders };
}
