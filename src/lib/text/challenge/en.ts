/** Every word of this feature. The other files here are the same in each language. See ../features.ts. */
import type { Side } from '#lib/rules/types.ts';

const sideName: Record<Side, string> = { white: 'White', black: 'Black' };

const text = {
	title: 'Challenge a friend',
	description: 'Send a link and play someone on their own device.',
	loading: 'Looking for the game.',

	/** Making a game. */
	make: {
		intro: 'Pick a variant and send your friend a link. Neither of you needs an account.',
		variant: 'Variant',
		side: 'You play',
		random: 'Random',
		time: 'Time each',
		timeNote: 'The seconds are added after every move. The clocks start once you have both moved.',
		getLink: 'Get link',
		making: 'Making your link.'
	},
	sides: sideName,
	time: (minutes: string, seconds: string) => `${minutes}\u00a0min + ${seconds}\u00a0sec`,
	noClock: 'No clock',
	failed: 'The game server did not answer. Check your connection and try again.',
	tooMany: 'You have made a lot of games. Wait a minute and try again.',
	retry: 'Try again',

	/** The link is ready, and the friend has not come yet. */
	link: {
		title: 'Send this link to your friend',
		label: 'Link to your game',
		copy: 'Copy link',
		copied: 'Link copied.',
		notCopied: 'Your browser did not allow copying.',
		share: 'Share',
		message: (variant: string) => `Play ${variant} with me.`,
		waiting: 'Your game starts when your friend taps Play. You can close this page and open the link again on this device.'
	},

	/** What the friend sees. */
	invite: {
		title: (variant: string) => `Your friend wants to play ${variant}`,
		youPlay: (side: Side) => `You play ${sideName[side]}.`,
		rules: 'Read the two-minute rules',
		play: 'Play'
	},
	full: { title: 'This game is full', text: 'Two people are already playing it. You can start a game of your own.' },
	gone: { title: 'This game is gone', text: 'Games are deleted 14 days after the last move, or 7 days after they end. The link may also be incomplete.' },
	elsewhere: { title: 'This game is open in too many places', text: 'Close it in your other tabs, then load this page again.' },
	startOwn: 'Start a new game',

	/** During the game. */
	you: 'You',
	opponent: 'Opponent',
	theirMove: 'Your opponent’s move.',
	offline: 'You lost connection. Trying again.',
	lost: 'Your opponent lost connection.',
	lostClock: 'The clock keeps running.',
	lostNoClock: 'They can come back at any time.',
	setup: {
		yours: 'Choose your setup.',
		theirs: 'Your opponent is choosing their setup.',
		swap: 'Swap a horse and elephant',
		left: 'Left',
		right: 'Right',
		ready: 'Ready'
	},
	resign: 'Resign',
	confirmResign: 'Resign this game?',

	/** After the game. */
	again: {
		rematch: 'Rematch',
		different: 'Try a different variant',
		offered: (variant: string, side: Side) => `Your opponent wants to play ${variant}. You would play ${sideName[side]}.`,
		accept: 'Play',
		asked: (variant: string) => `You asked to play ${variant}. Waiting for your opponent.`
	}
};

export type ChallengeText = typeof text;
export default text;
