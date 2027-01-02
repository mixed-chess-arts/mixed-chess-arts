/** Every word of this feature. The other files here are the same in each language. See ../features.ts. */
const text = {
	title: 'Your seven',
	description: 'A badge with seven sides, one for each variant. Finish a game to fill one in.',
	intro: 'Seven sides, seven variants. Finish a game of each to fill in the badge. Win or lose, it counts.',

	/** Numbers arrive already written the way the language does. */
	progress: (done: string) => `${done} of 7.`,
	next: (variant: string) => `Next: ${variant}.`,
	all: 'All seven. You are a mixed chess artist.',
	states: { solid: 'Finished here', outline: 'Played elsewhere', empty: 'Not tried yet' },
	sides: 'The seven sides',
	see: 'See your badge',

	/** After a game that filled in a new side. `done` is how many are filled in now, from 1 to 7. */
	filled: (variant: string) => `New side: ${variant}.`,
	cheer: (done: number): string => ['Your first side!', 'Double!', 'Triple!', 'Four of seven!', 'Five of seven!', 'Six of seven!', 'All seven!'][done - 1],

	share: 'Share a picture',
	saved: 'Picture saved.',
	notShared: 'That did not work. Please try again.',
	kept: 'Your badge is kept in this browser only. Clearing the browser’s data removes it.',
	clear: 'Clear my badge',
	confirmClear: 'Clear your badge? This can’t be undone.',
	cleared: 'Your badge is empty again.',

	passport: {
		title: 'Passport',
		description: 'Type a Lichess username and see how many of the seven variants that player has tried.',
		intro: 'Already play on Lichess? See how many of the seven you have tried.',
		name: 'Lichess username',
		look: 'Look',
		looking: 'Asking Lichess…',
		privacy: 'Your browser asks Lichess directly. We never see the name.',
		anyone: 'Anyone can type any name here, so this proves nothing. It is only for fun.',

		/** `list` is the parts below, joined the way the language does. `rest` is how many of the seven are not in it. */
		played: (list: string, rest: number) => `You’ve played ${list}, and none of the other ${['', 'one', 'two', 'three', 'four', 'five', 'six'][rest]}.`,
		/** `first` is true for the first part of the list. */
		part: (games: string, variant: string, count: number, first: boolean) => `${games}${first ? (count === 1 ? ' game' : ' games') : ''} of ${variant === 'Western chess' ? variant : variant.toLowerCase()}`,
		total: (tried: string) => `You’re ${tried} out of 7.`,
		/** Shown when games here add to the total. */
		withHere: 'That includes the variants you finished here.',
		only: 'Lichess has three of the seven: Western chess, antichess and atomic.',
		level: (variant: string, level: string) => `${variant}: level ${level} against our computer should suit you.`,

		badName: 'That is not a Lichess username. They have 2 to 30 letters, numbers, _ or -.',
		missing: 'Lichess has nobody with that name. Check the spelling.',
		closed: 'That Lichess account is closed.',
		none: 'No games of our variants on that account yet. All seven are waiting for you.',
		wait: 'Lichess asked us to slow down. You can try again in a minute.',
		failed: 'Could not reach Lichess. Check your connection and try again.',

		save: 'Save to my badge',
		savedToBadge: 'Saved. These sides are outlines now. Finish a game here to fill one in.',
		nothingKept: 'Nothing is kept unless you tap “Save to my badge”. That saves only which variants, not the name or the numbers.'
	}
};

export type SevenText = typeof text;
export default text;
