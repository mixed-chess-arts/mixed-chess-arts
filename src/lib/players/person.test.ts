import { expect, it } from 'vitest';
import { cleanName, newPerson } from './person.ts';

it.each(['Tom', '王明', '田中さくら', '김민준', 'Nguyễn Thị Ánh', 'Владимир', 'สมชาย', 'अर्जुन', 'محمد', 'O’Neil-Smith 2', '𠮷野家'])('keeps %s as it is', (name) => {
	expect(cleanName(name.normalize('NFD'))).toBe(name.normalize('NFC'));
});

it.each([
	['  Tom \n  Lee ', 'Tom Lee'],
	['To\u200Bm\u200D', 'Tom'],
	['\u202Egnoh\u202C', 'gnoh'],
	['\u2066Tom\u2069', 'Tom'],
	['To\u0000m\u0007', 'Tom'],
	['Tom\u{E0041}\u{E0042}', 'Tom'],
	['\u3164Tom\u115F', 'Tom'],
	['\u0301Tom', 'Tom'],
	[`To${'\u0323'.repeat(50)}m`, `To${'\u0323'.repeat(4)}m`.normalize('NFC')]
])('cleans %j', (text, name) => expect(cleanName(text)).toBe(name));

it.each(['', 'T', '   ', '\u3164\u3164\u3164', '\u2800\u2800\u2800', '\u200B\u200B\u200BT', 'x'.repeat(21), '王'.repeat(21)])('refuses %j', (text) => expect(cleanName(text)).toBeNull());

it('counts letters, not how a computer stores them', () => {
	expect(cleanName('𠮷'.repeat(20))).toBe('𠮷'.repeat(20));
	expect(cleanName('𠮷')).toBeNull();
});

it('leaves marks that mean something in HTML for the page to show as text', () => expect(cleanName('<b>Tom</b>')).toBe('<b>Tom</b>'));

it('makes a person with no account', () => {
	const [one, two] = [newPerson(' Tom '), newPerson('Tom')];
	expect(one).toMatchObject({ name: 'Tom', account: null });
	expect(one!.id).not.toBe(two!.id);
	expect(newPerson('T')).toBeNull();
});
