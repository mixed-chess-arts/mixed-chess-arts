import { describe, expect, it } from 'vitest';
import { loadFeature } from '#lib/text/features.ts';
import { published } from '#lib/text/languages.ts';
import { privacyPolicy } from './privacy.ts';

const english = await loadFeature('privacy', 'en');

describe.each(published)('the privacy policy in %s', (lang) => {
	it('says as much as the English one', async () => {
		const text = await loadFeature('privacy', lang);
		for (const on of [true, false]) {
			const shape = (each: typeof english) => privacyPolicy(each, 'en', on).sections.map(({ text, links }) => [text.length, links?.map(({ url }) => url)]);
			expect(shape(text)).toEqual(shape(english));
		}
	});

	it('names the button that saves the passport as the button does', async () => {
		const { passport } = await loadFeature('seven', lang);
		const saved = (await loadFeature('privacy', lang)).sections.passport.seven[1];
		// The made-up language puts brackets round each of them.
		expect(lang === 'en-xa' ? true : saved.includes(passport.save) && passport.nothingKept.includes(passport.save)).toBe(true);
	});
});

it('leaves out the badge, the passport and the counts while they are off', () => {
	const off = JSON.stringify(privacyPolicy(english, 'en', false));
	const on = JSON.stringify(privacyPolicy(english, 'en', true));
	for (const word of ['badge', 'passport', 'reached:2', 'lichess.org']) {
		expect(off).not.toContain(word);
		expect(on).toContain(word);
	}
});

it('writes the date as each language does', async () => {
	expect(privacyPolicy(english, 'en').updated).toMatch(/^Last updated: \d+ \w+ \d{4}$/);
	expect(privacyPolicy(await loadFeature('privacy', 'ja'), 'ja').updated).toMatch(/\d{4}年\d+月\d+日$/);
});
