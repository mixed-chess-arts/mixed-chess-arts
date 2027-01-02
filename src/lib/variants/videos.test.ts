import { expect, it } from 'vitest';
import { variantIds } from '#lib/rules/types.ts';
import { loadText, published, type Lang } from '#lib/text/languages.ts';
import { videoFor, videos } from './videos.ts';

it('has a different video for each variant and language', () => {
	const ids = Object.values(videos).flatMap((each) => Object.values(each));
	expect(new Set(ids).size).toBe(variantIds.length * 4);
	for (const id of ids) expect(id).toMatch(/^[\w-]{11}$/);
});

/** What the title says when the video is in another language. */
const notes: Partial<Record<Lang, string>> = { 'zh-hant': '簡體中文', vi: 'tiếng Anh' };

it.each(published)('%s has a picture for each, and says if it is in another language', async (lang) => {
	const text = await loadText(lang);
	for (const variant of variantIds) {
		expect(videoFor(variant, lang).picture, variant).toContain('.webp');
		const title = text.rules[variant].video!;
		if (notes[lang]) expect(title).toContain(notes[lang]);
		else expect(title).not.toMatch(/[(（]/);
	}
});
