import type { VariantId } from '#lib/rules/index.ts';
import type { Engine, Strength } from './engine.ts';

export interface Level extends Strength {
	/** How often it plays any legal move at all. Even the engine's lowest skill is too strong. */
	randomness: number;
}

/**
 * Level 1 is first. Tuned by playing 60 games of atomic for each pair. Skill 0 is far stronger
 * than -5, so level 3 gets there gently by mixing in random moves. In Western chess and
 * chaturanga too, each level clearly beats the one below.
 */
const usual: Level[] = [
	{ randomness: 0.8, skill: -20, depth: 1 },
	{ randomness: 0.45, skill: -20, depth: 1 },
	{ randomness: 0.5, skill: 0, depth: 2 },
	{ randomness: 0, skill: 0, depth: 2 },
	{ randomness: 0, skill: 20, milliseconds: 1000 }
];

/** In antichess skill -20 is hardly better than random, so levels 2 and 3 use skill 0 throughout. */
const antichess: Level[] = [
	usual[0],
	{ randomness: 0.5, skill: 0, depth: 2 },
	{ randomness: 0.3, skill: 0, depth: 2 },
	usual[3],
	usual[4]
];

export const levelsFor = (variant: VariantId): Level[] => (variant === 'antichess' ? antichess : usual);

export interface Position {
	variant: VariantId;
	/** Moves played so far. */
	history: string[];
	/** Every legal move, from our rules module. */
	legal: string[];
}

/** Chooses a move at a level. It is always one of `position.legal`, whatever the engine says. */
export async function pickMove(
	engine: Pick<Engine, 'bestMove'>,
	position: Position,
	level: Level,
	random: () => number = Math.random
): Promise<string> {
	const { variant, history, legal } = position;
	if (legal.length === 0) throw new Error('There is no move to choose');
	const anyMove = () => legal[Math.floor(random() * legal.length)];
	if (random() < level.randomness) return anyMove();
	const best = await engine.bestMove(variant, history, level);
	return legal.includes(best) ? best : anyMove();
}
