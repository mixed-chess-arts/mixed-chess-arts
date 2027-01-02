/** A practice match as text, so that closing the page changes nothing. */
import { pause, type Clock } from '#lib/games/clock.ts';
import type { Side } from '#lib/rules/types.ts';
import { stageOf, type Match } from './match.ts';

/** The game being played. Everything else about it is in the match. */
export interface Playing {
	/** Janggi only: the position after the setup. */
	start?: string;
	/** Janggi: you have not chosen your setup yet. */
	choosing: Side | null;
	moves: string[];
	clock: Clock;
}

export interface Practised {
	match: Match;
	/** Counted from 0, as in engine/levels.ts. */
	level: number;
	playing: Playing | null;
}

/** 1 was never on the live site. */
const version = 2;

/** The clock is stopped, because no time passes while the page is closed. */
export const writePractice = ({ match, level, playing }: Practised, now: number): string =>
	JSON.stringify({ version, match, level, playing: playing && { ...playing, clock: pause(playing.clock, now) } });

/** Null if there is none, or it makes no sense. */
export function readPractice(text: string | null): Practised | null {
	if (!text) return null;
	try {
		const { version: saved, match, level, playing } = JSON.parse(text);
		if (saved !== version || match.version !== 1 || !Number.isInteger(level)) return null;
		if ((stageOf(match) === 'playing') !== !!playing) return null;
		return { match, level, playing };
	} catch {
		return null;
	}
}
