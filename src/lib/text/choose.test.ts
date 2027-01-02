import { describe, expect, it } from 'vitest';
import { chooseLang, pickedLang } from './choose.ts';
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

describe('noticing a language picked before the code had loaded', () => {
	const site = 'https://example.com';
	const picked = (from: string, to: string, wanted = ['ja'], saved: string | null = null) => pickedLang(from, new URL(site + to), wanted, saved);

	it('is the new language, after a link from another one', () => {
		expect(picked(`${site}/puzzle`, '/ko/puzzle')).toBe('ko');
		expect(picked(`${site}/ja`, '/')).toBe('en');
		expect(picked(`${site}/ko`, '/ja', ['ja'], 'ko')).toBe('ja');
	});

	it('is nothing when the language stays the same, or they came from elsewhere', () => {
		expect(picked(`${site}/ko`, '/ko/puzzle')).toBeNull();
		expect(picked('https://example.org/', '/ko')).toBeNull();
		expect(picked('', '/ko')).toBeNull();
	});

	it('is nothing when they would get that language anyway', () => {
		expect(picked(`${site}/`, '/ja')).toBeNull();
		expect(picked(`${site}/`, '/ko', ['ja'], 'ko')).toBeNull();
	});
});
