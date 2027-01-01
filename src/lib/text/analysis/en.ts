import type { Side } from '#lib/rules/index.ts';

const sideName: Record<Side, string> = { white: 'White', black: 'Black' };

/** Every word of this feature. The other files here are the same in each language. See ../features.ts. */
const text = {
	title: 'Analysis board',
	description: 'Step through a game and see what else could have happened.',
	/** On other pages, after a game. */
	analyse: 'Look through this game',

	steps: { first: 'First position', back: 'Back', forward: 'Forward', last: 'Last position' },
	keys: 'The left and right arrow keys step through the game. Home and End go to either end.',
	moves: {
		title: 'Moves',
		none: 'No moves yet. Play one on the board.',
		/** Before the moves someone is trying, in the list. */
		other: 'Your line',
		back: 'Back to the game',
		turning: 'turning point'
	},
	/** How the game on show ended, when the last position does not show it. */
	ended: (how: string) => `How the game ended: ${how}`,
	leftOut: (count: number) =>
		count === 1 ? 'By our rules the game ends here, so 1 later move was left out.' : `By our rules the game ends here, so ${count} later moves were left out.`,

	engine: {
		title: 'Engine',
		intro: 'See who is better, and the best moves. It runs on your device.',
		on: 'Turn on the engine',
		off: 'Turn off the engine',
		loading: 'Getting the engine ready.',
		working: 'The engine is working.',
		/** `depth` is how many moves ahead it looked, counting both sides. */
		done: (depth: number) => `Done. It looked ${depth} moves ahead.`,
		failed: 'The engine stopped. Check your connection and try again.',
		retry: 'Try again',
		over: 'The game is over, so there is nothing to work out.',
		paused: 'Waiting while it looks for turning points.',
		/** `percent` is a number from 0 to 100, already written out. */
		chance: (percent: string) => `White’s chance of winning: ${percent}%`,
		even: 'About even.',
		slightly: (side: Side) => `${sideName[side]} is slightly better.`,
		clearly: (side: Side) => `${sideName[side]} is better.`,
		winning: (side: Side) => `${sideName[side]} is winning.`,
		forced: (side: Side, moves: string) => `${sideName[side]} wins in ${moves}.`,
		lines: 'Best lines',
		follow: 'Tap a line to play through it.'
	},

	turning: {
		title: 'Turning points',
		intro: 'Goes through the game once and marks the three moves that changed the most.',
		find: 'Find turning points',
		cancel: 'Cancel',
		progress: (done: string, all: string) => `Position ${done} of ${all}.`,
		none: 'No big changes in this game.',
		/** Both are numbers from 0 to 100, already written out. */
		change: (before: string, after: string) => `White’s chance went from ${before}% to ${after}%.`
	},

	share: {
		title: 'Share',
		link: 'Copy link',
		linkNote: 'The link holds the whole game. Nothing is saved on our side.',
		position: 'Copy position',
		copied: 'Copied.',
		failed: 'Your browser did not allow copying.'
	},

	video: {
		title: 'For videos',
		wide: 'Wide picture',
		tall: 'Tall picture',
		saved: 'Picture saved.',
		failed: 'The picture could not be made.',
		clean: 'Only the board',
		copy: 'Copy for a puzzle video',
		copyNote: 'Copies this position and the moves after it. Our video tools need those moves to be a forced win.'
	},

	clean: {
		label: 'Only the board',
		leave: 'Close'
	},

	open: {
		title: 'Open something else',
		variant: 'Start from an empty board',
		paste: 'Or paste a game, moves or a position',
		/** `variant` is its name. */
		pasteNote: (variant: string) => `A game copied from Lichess or PyChess says which variant it is. Anything else is read as ${variant}.`,
		button: 'Open',
		confirm: 'Open an empty board? The moves here will be lost.'
	},

	problem: {
		empty: 'There is nothing to open. Paste something first.',
		unreadable: 'This link or game is damaged, so it can’t be opened.',
		variant: (name: string) => `We don’t have this variant: ${name}.`,
		position: (variant: string) => `That is not a position we can read in ${variant}. Is it from another variant?`,
		move: (number: string, side: Side, move: string) => `Move ${number} for ${sideName[side]} went wrong: “${move}” is not possible there.`,
		playing: 'This game is still being played. You can look through it once it is over.',
		failed: 'The board did not load. Check your connection and try again.'
	}
};

export type AnalysisText = typeof text;
export default text;
