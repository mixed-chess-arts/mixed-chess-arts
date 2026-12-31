import type { EndReason, Side } from '#lib/rules/index.ts';

const western = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' };
const sideName: Record<Side, string> = { white: 'White', black: 'Black' };
const other: Record<Side, Side> = { white: 'black', black: 'white' };

/** Every word shown to a visitor. English only for now. */
export const en = {
	siteName: 'Mixed Chess Arts',

	variants: {
		chess: 'Western chess',
		antichess: 'Antichess',
		atomic: 'Atomic',
		chaturanga: 'Chaturanga'
	},

	/** Piece names by ffish's letters. ffish writes chaturanga's elephant as b and minister as q. */
	pieces: {
		chess: western,
		antichess: western,
		atomic: western,
		chaturanga: { p: 'soldier', n: 'horse', b: 'elephant', r: 'rook', q: 'minister', k: 'king' }
	} as Record<string, Record<string, string>>,

	board: {
		label: (variant: string) => `${variant} board`,
		square: (square: string, side: Side | null, piece: string, canMoveHere: boolean) =>
			`${square}, ${side ? `${side} ${piece}` : 'empty'}${canMoveHere ? ', can move here' : ''}`,
		promote: 'Choose a piece',
		cancel: 'Cancel'
	},

	play: {
		atomicIntro: 'Two players, one screen. Every capture explodes.',
		loading: 'Setting up the board.',
		failed: 'The board did not load. Check your connection and try again.',
		retry: 'Try again',
		undo: 'Undo',
		flip: 'Flip board',
		newGame: 'New game',
		confirmNewGame: 'Start a new game? This one will be lost.',
		toMove: (side: Side) => `${sideName[side]} to move.`,
		check: 'Check.',
		wins: (side: Side) => `${sideName[side]} wins.`,
		draw: 'Draw.'
	},

	/** Why an 8x8 game ended. `winner` is null for a draw, and `turn` is the side to move. */
	endReason: (reason: EndReason, winner: Side | null, turn: Side): string => {
		switch (reason) {
			case 'checkmate':
				return 'Checkmate.';
			case 'king-exploded':
				return `The ${winner ? other[winner] : turn} king exploded.`;
			case 'no-pieces':
				return `${sideName[winner ?? turn]} has no pieces left.`;
			case 'stalemate':
				return `${sideName[turn]} has no legal move.`;
			case 'insufficient-material':
				return 'Neither side has enough pieces left to win.';
			case 'move-limit':
				return 'Too many moves without a capture or a pawn move.';
			case 'repetition':
				return 'The same position came up three times.';
			case 'facing-kings':
				return 'The kings faced each other.';
			case 'both-passed':
				return 'Both sides passed.';
		}
	}
};
