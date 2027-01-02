/** Every word of this feature. The other files here are the same in each language. See ../features.ts. */
import type { Side } from '#lib/rules/types.ts';

const sideName: Record<Side, string> = { white: 'White', black: 'Black' };

const text = {
	title: 'Fight night',
	description: 'One evening of The Throne in seven variants. Scan the code, type your name and play.',
	intro: 'One evening, one throne, seven variants. Come and play in the room or online. You need no account.',
	loading: 'Looking for the night.',
	failed: 'The game server did not answer. Check your connection and try again.',
	tooMany: 'Too many people tried at once. Wait a minute and try again.',
	retry: 'Try again',
	offline: 'You lost connection. Trying again.',
	guest: 'Guest',
	sides: sideName,
	time: (minutes: string, seconds: string) => `${minutes}\u00a0min + ${seconds}\u00a0sec`,

	rules: {
		title: 'The Throne',
		list: [
			'The winner stays on.',
			'The challenger picks the variant.',
			'The champion picks the side.',
			'A draw keeps the champion on the throne.',
			'After five defences the champion retires undefeated and joins the back of the queue.'
		]
	},

	past: {
		title: 'Past nights',
		loading: 'Looking for past nights.',
		none: 'No nights yet.',
		line: (people: string, games: string) => `Players: ${people}. Games: ${games}.`
	},
	hostLink: 'Host a night',

	/** Before someone has joined. */
	join: {
		name: 'Your name',
		help: '2 to 20 characters. Everyone in the night can see it.',
		go: 'Join the queue',
		here: (people: string) => `People here: ${people}`,
		featured: (variant: string) => `Tonight’s variant: ${variant}`,
		badName: 'Type a name of 2 to 20 characters.',
		taken: 'Someone here already has that name. Add a letter or your family name.',
		full: 'This night is full.',
		ended: 'This night is over.',
		removed: 'The host took you out of this night. Talk to them if that was a mistake.'
	},
	gone: { title: 'This night is gone', text: 'The link may be incomplete. Ask the host for it again.' },
	elsewhere: { title: 'This night is open in too many places', text: 'Close it in your other tabs, then load this page again.' },
	removed: { title: 'You are no longer in this night', text: 'The host took you out. Talk to them if that was a mistake.' },
	allNights: 'All nights',

	/** For a player. */
	you: {
		next: 'You are next. Stay close.',
		place: (place: string) => `Your place in the queue: ${place}`,
		out: 'You are sitting out. You keep your place.',
		sitOut: 'Sit out',
		back: 'I’m back',
		champion: 'You are on the throne.',
		up: (name: string) => `You’re up, against ${name}.`,
		pick: 'Pick a variant',
		play: (variant: string) => `Play ${variant}`,
		theyPick: (name: string) => `${name} is picking a variant.`,
		picked: (name: string, variant: string) => `${name} picked ${variant}.`,
		side: 'Pick your side',
		theySide: (name: string) => `${name} is picking a side.`,
		soon: 'Your board is on its way.',
		real: 'Play on the real board. The host enters the result.',
		yourSide: (side: Side) => `You play ${sideName[side]}.`,
		return: 'Back to the night',
		asGuest: 'Show me as “Guest” in the saved results',
		tab: 'You’re up!',
		bye: 'You sit out this round, and get the point for it.',
		titleWait: 'The next round begins soon.'
	},

	/** For everyone. */
	throne: (number: string) => `Throne ${number}`,
	/** Above who is playing, so it isn't the same heading as the rules. */
	onNow: 'On now',
	empty: 'The throne is empty.',
	defences: (count: string) => `Defences: ${count}`,
	waiting: 'Waiting for a challenger',
	versus: (champion: string, challenger: string) => `${champion} against ${challenger}`,
	picking: 'Picking a variant',
	queue: 'Queue',
	nobody: 'Nobody is waiting.',
	out: 'Sitting out',
	longest: 'Longest reign tonight',
	reign: (name: string, count: string) => `${name}, ${count}`,
	won: (name: string) => `${name} won`,
	draw: 'Draw',

	titles: {
		name: (variant: string) => `${variant} night champion`,
		round: (round: string, rounds: string) => `Round ${round} of ${rounds}`,
		table: 'Points',
		bye: (name: string) => `${name} sits out this round.`,
		level: (names: string) => `Level at the top: ${names}. A fast game decides.`,
		decider: 'Deciding game. A draw is enough for Black.'
	},

	results: {
		players: 'Players',
		player: 'Player',
		games: 'Games',
		wins: 'Wins',
		variants: 'Variants',
		reign: 'Longest reign',
		beat: (winner: string, loser: string) => `${winner} beat ${loser}`,
		drew: (a: string, b: string) => `${a} and ${b} drew`,
		open: 'Look through it',
		real: 'Entered by the host',
		none: 'Nobody played a game.',
		makeGuest: (name: string) => `Show ${name} as “Guest”`
	},

	/** For the host. */
	host: {
		title: 'Host a night',
		key: 'Host key',
		keyHelp: 'Only the host has it. This device remembers it.',
		signIn: 'Continue',
		wrongKey: 'That key is not right.',
		forgetKey: 'Forget the key on this device',
		open: 'Nights that are not over',
		create: 'New night',
		name: 'Name',
		when: 'Begins',
		place: 'Place, or “Online”',
		featured: 'Featured variant',
		none: 'None',
		speed: 'Time each',
		where: 'Games are played on',
		phones: 'Phones',
		real: 'Real boards',
		make: 'Create the night',
		incomplete: 'Fill in a name of 2 to 60 characters, and when it begins.',
		save: 'Save',

		link: 'Link for players',
		qr: 'QR code that opens this night',
		copy: 'Copy link',
		copied: 'Link copied.',
		notCopied: 'Your browser did not allow copying.',
		screen: 'Open the big screen',

		undo: 'Undo',
		redo: 'Put it back',
		last: 'Last thing you did',
		earlier: 'Before that',
		undone: 'You undid this',
		notYet: 'Undo what came after it first.',
		nothing: 'Nothing to undo yet.',
		deed: {
			details: 'Changed the settings',
			thrones: 'Changed the number of thrones',
			add: (name: string) => `Added ${name}`,
			rename: (name: string) => `Gave ${name} that name`,
			hide: (name: string) => `Hid the name ${name}`,
			show: (name: string) => `Showed the name ${name}`,
			guest: (name: string) => `Made ${name} a guest in the results`,
			notGuest: (name: string) => `Put ${name} in the results by name`,
			remove: (name: string) => `Removed ${name}`,
			call: (names: string, throne: string) => `Called ${names} to throne ${throne}`,
			vacate: (name: string) => `Took ${name} off the throne`,
			out: (name: string) => `Skipped ${name}`,
			back: (name: string) => `Brought ${name} back`,
			pick: (variant: string) => `Picked ${variant}`,
			side: 'Picked a side',
			title: (variant: string) => `Began a title in ${variant}`,
			pair: 'Began a round',
			decider: 'Began the deciding game',
			stop: 'Stopped the title',
			end: 'Ended the night'
		},

		refused: {
			'not-now': 'That changed a moment ago. Look again, then try once more.',
			name: 'A name needs 2 to 20 characters.',
			taken: 'Someone here already has that name.',
			full: 'The night is full.',
			playing: 'Finish that game first, or enter its result.',
			offline: 'That was not sent, because you have no connection.'
		},

		thrones: 'Thrones',
		suggest: (people: string, thrones: string) => `People ready: ${people}. Thrones that keep the queue short: ${thrones}.`,
		call: (names: string) => `Call ${names}`,
		and: (a: string, b: string) => `${a} and ${b}`,
		skip: (name: string) => `Skip ${name}`,
		leave: (name: string) => `${name} leaves the throne`,
		pickFor: (name: string) => `Pick for ${name}`,
		sideFor: (name: string) => `${name} plays`,
		making: 'Their boards are on their way.',
		playing: 'They are playing on their phones.',
		onBoard: 'They are playing on a real board. Who won?',
		byHand: 'Enter the result by hand',

		away: (name: string, minutes: string) => `${name} has been away for ${minutes} min. What should happen?`,
		wait: 'Keep waiting',
		give: (name: string) => `Give the throne to ${name}`,

		people: 'People',
		add: 'Add someone without a phone',
		addGo: 'Add',
		noPhone: 'No phone',
		isAway: 'Away',
		hidden: 'Name hidden',
		isGuest: 'Guest in results',
		change: (name: string) => `Change ${name}`,
		rename: 'Rename',
		newName: (name: string) => `New name for ${name}`,
		hide: 'Hide name',
		show: 'Show name',
		makeGuest: 'Guest in results',
		makeNamed: 'Name in results',
		remove: 'Remove',

		titleHead: 'One-variant title',
		titleHelp: 'Everyone plays three to five rounds of one variant, against people with the same score. The thrones wait.',
		variant: 'Variant',
		rounds: 'Rounds',
		begin: 'Begin the title',
		tooFew: 'A title needs at least three people who are ready.',
		busy: 'Finish the games on the thrones first.',
		beginRound: (round: string) => `Begin round ${round}`,
		beginDecider: 'Begin the deciding game',
		missing: 'Someone who should play is sitting out. Bring them back, remove them, or stop the title.',
		stop: 'Stop the title',

		settings: 'Settings',
		end: 'End the night',
		endHelp: 'The results are saved for good. You can undo this.',
		over: 'The night is over.',
		seeResults: 'See the results'
	},

	/** For the big screen. */
	screen: {
		title: 'Big screen',
		join: 'Scan to play',
		more: (count: string) => `and ${count} more`
	}
};

export type NightText = typeof text;
export default text;
