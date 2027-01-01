import { describe, expect, it } from 'vitest';
import { chooseLang } from './choose.ts';
import { published } from './languages.ts';

const choose = (wanted: string[], saved: string | null = null) => chooseLang(published, wanted, saved);

describe('choosing a language', () => {
	it.each([
		['ja', 'ja'], ['ja-JP', 'ja'], ['ko-KR', 'ko'], ['vi-VN', 'vi'], ['vi', 'vi'], ['en-IN', 'en'], ['en-NZ', 'en'],
		['zh', 'zh-hans'], ['zh-CN', 'zh-hans'], ['zh-SG', 'zh-hans'], ['zh-Hans-HK', 'zh-hans'],
		['zh-TW', 'zh-hant'], ['zh-HK', 'zh-hant'], ['zh-MO', 'zh-hant'], ['zh-Hant', 'zh-hant'], ['zh-Hant-TW', 'zh-hant'], ['ZH-tw', 'zh-hant']
	])('%s gets %s', (tag, lang) => expect(choose([tag])).toBe(lang));

	it('takes the first one we have, in the order the browser asks', () => {
		expect(choose(['fr-FR', 'ko', 'ja'])).toBe('ko');
		expect(choose(['en-NZ', 'ja'])).toBe('en');
		expect(choose(['ja', 'en-NZ'])).toBe('ja');
	});

	it('uses English for a language we do not have, or none at all', () => {
		expect(choose(['fr-FR', 'de'])).toBe('en');
		expect(choose([])).toBe('en');
	});

	it('puts a saved choice first, unless we no longer have it', () => {
		expect(choose(['ja'], 'en')).toBe('en');
		expect(choose(['en'], 'zh-hant')).toBe('zh-hant');
		expect(choose(['ja'], 'xx')).toBe('ja');
	});
});
