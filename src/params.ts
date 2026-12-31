import { defineParams } from '@sveltejs/kit/params';
import { published, type Lang } from '#lib/text/languages.ts';
import { isPlayable } from '#lib/variants/playable.ts';

/**
 * `[variant=variant]` in a folder name matches only these. Any other address is a 404.
 * `[[lang=lang]]` has two brackets because it can be left out, which means English.
 */
export const params = defineParams({
	lang: (name) => (name !== 'en' && published.includes(name as Lang) ? (name as Lang) : undefined),
	variant: (name) => (isPlayable(name) ? name : undefined)
});
