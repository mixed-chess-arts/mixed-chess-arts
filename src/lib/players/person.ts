/** Someone playing in a night or a match. No account is needed, only a name for the evening. */
import { randomText } from '#lib/challenge/protocol.ts';

export interface Person {
	id: string;
	/** Already cleaned by `cleanName`. Show it as plain text, and never with {@html}. */
	name: string;
	/** Whose account it is. Always null until there are accounts. */
	account: string | null;
}

export const shortestName = 2;
export const longestName = 20;

/**
 * A name as we keep it, or null if it is too short or too long. Any language is fine. It takes out what
 * can't be seen or changes the direction of the text around it, because both can be used to pretend to be
 * someone else, and piles of accents, which spill over the lines above and below.
 */
export function cleanName(text: string, longest = longestName): string | null {
	const name = text
		.replace(/[\s\u2800]+/gu, ' ') // U+2800 is a Braille letter with no dots
		.replace(/[\p{C}\p{Default_Ignorable_Code_Point}]/gu, '')
		.normalize('NFC')
		.replace(/(\p{M}{3})\p{M}+/gu, '$1')
		.replace(/^[\s\p{M}]+|\s+$/gu, '')
		.replace(/ +/g, ' ');
	const { length } = [...name]; // counts a letter outside the usual 65,536 as one
	return length >= shortestName && length <= longest ? name : null;
}

/** Null if the name won't do. */
export function newPerson(text: string): Person | null {
	const name = cleanName(text);
	return name === null ? null : { id: randomText(16), name, account: null };
}
