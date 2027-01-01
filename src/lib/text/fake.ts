import { en, type Text } from './en.ts';

// A made-up language for the browser tests. Every string gets accents and brackets and grows by
// about 40%, so words that were never moved into the text files stand out, and so does a tight layout.

const accents: Record<string, string> = {
	a: 'á', c: 'ç', e: 'é', i: 'î', n: 'ñ', o: 'ö', u: 'û', y: 'ý',
	A: 'Å', C: 'Ç', E: 'É', I: 'Î', N: 'Ñ', O: 'Ö', U: 'Û', Y: 'Ý'
};

/** Squares such as e4 stay as they are, and so does anything already in brackets. */
export function fakeWords(text: string): string {
	if (!text) return '';
	let depth = 0;
	let changed = 0;
	const out = text.replace(/\b[a-i]\d+\b|./gs, (part) => {
		if (part === '[') depth++;
		const inside = depth > 0;
		if (part === ']') depth--;
		if (inside || part.length > 1) return part;
		changed++;
		return accents[part] ?? part;
	});
	const extra = 'ö'.repeat(Math.max(2, Math.ceil(changed * 0.4))).replace(/.{5}(?=.)/g, '$& ');
	return `[${out} ${extra}]`;
}

/** Makes any group of words fake, including the functions in it. */
export function fake(value: unknown, key = ''): unknown {
	if (key === 'siteName') return value;
	if (typeof value === 'string') return fakeWords(value);
	if (typeof value === 'function') return (...given: unknown[]) => fakeWords(value(...given));
	if (Array.isArray(value)) return value.map((each) => fake(each));
	return Object.fromEntries(Object.entries(value as object).map(([name, each]) => [name, fake(each, name)]));
}

export default fake(en) as Text;
