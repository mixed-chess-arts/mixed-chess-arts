import { defineParams } from '@sveltejs/kit/params';
import { isPlayable } from '#lib/variants/playable.ts';

/** `[variant=variant]` in a folder name matches only these. Any other address is a 404. */
export const params = defineParams({
	variant: (name) => (isPlayable(name) ? name : undefined)
});
