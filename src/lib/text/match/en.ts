/** Every word of this feature. The other files here are the same in each language. See ../features.ts. */
import type { Side } from '#lib/rules/types.ts';

const sideName: Record<Side, string> = { white: 'White', black: 'Black' };

// `who` is a player's name, or null for the person reading.
type Who = string | null;

const text = {
	title: 'MCA match',
	description: 'Two players, up to three rounds, each in a different variant.',
	intro: 'Two players, up to three rounds, each in a different variant. First to win two.',
	loading: 'Looking for the match.',
	failed: 'The game server did not answer. Check your connection and try again.',
	round: (round: string) => `Round ${round}`,

	how: {
		title: 'How a match goes',
		steps: [
			{ title: 'Ban', text: 'A coin toss decides who goes first. Each player removes one variant.' },
			{ title: 'Pick in secret', text: 'You each choose a variant, and one in reserve. Both are shown together.' },
			{ title: 'Fight', text: 'One round on each pick. Whoever did not pick the variant chooses the side.' },
			{ title: 'Decide', text: 'At one round each, a game of chaturanga settles it. If chaturanga was banned, it is another variant, picked at random.' }
		],
		time: 'You each have 10 minutes, plus 5 seconds a move. A drawn game is replayed faster, so every round has a winner.'
	},

	/** Against the computer. */
	practice: {
		title: 'Practise a match',
		text: 'Play a full match against the computer. It bans and picks at random.',
		go: 'Play the computer',
		level: 'Computer level',
		levelNote: '1 is the easiest. It stays the same for the whole match.',
		start: 'Start the match',
		you: 'You',
		computer: 'Computer',
		leave: 'End this match',
		confirmLeave: 'End this match? You can’t carry on with it later.',
		notSaved: 'This browser is not letting the site save. If you close the page, your match is lost.'
	},

	/** Making a link. */
	friend: {
		title: 'Play someone you know',
		text: 'Send them a link. Neither of you needs an account.',
		name: 'Your name',
		nameNote: '2 to 20 letters. The other player sees it.',
		badName: 'Please use a name of 2 to 20 letters.',
		make: 'Get link',
		making: 'Making your link.'
	},
	link: {
		title: 'Send this link to your opponent',
		label: 'Link to your match',
		message: 'Play an MCA match with me.',
		waiting: 'The match starts when they tap Play. You can close this page and open the link again on this device.'
	},
	invite: { title: (name: string) => `${name} wants to play an MCA match with you`, play: 'Play' },
	full: { title: 'This match is full', text: 'Two people are already playing it. You can start a match of your own.' },
	gone: { title: 'This match is gone', text: 'Matches are deleted 7 days after they end, or after 14 days if nobody joins. The link may also be incomplete.' },
	elsewhere: { title: 'This match is open in too many places', text: 'Close it in your other tabs, then load this page again.' },
	startOwn: 'Start a new match',

	ban: {
		toss: (who: Who) => (who === null ? 'You won the coin toss, so you ban first.' : `${who} won the coin toss and bans first.`),
		title: 'Ban one variant',
		note: 'Nobody will play it in this match.',
		button: (variant: string) => `Ban ${variant}`,
		choose: 'Choose a variant',
		waiting: (name: string) => `${name} is choosing what to ban`
	},

	pick: {
		title: 'Pick in secret',
		note: (name: string) => `${name} sees nothing until you have both picked.`,
		pick: 'Your pick',
		reserve: 'Your reserve',
		reserveNote: 'You play it only if you both pick the same variant and you lose that round.',
		lock: 'Lock in',
		locked: 'Your picks are locked in',
		has: (name: string) => `${name} has picked.`,
		hasNot: (name: string) => `${name} is still picking.`
	},

	/** The break before each game. */
	corner: {
		side: 'Choose your side',
		sideNote: 'White moves first. If you don’t choose in time, a coin toss decides.',
		theyChoose: (name: string) => `${name} is choosing the side.`,
		youPlay: (side: Side) => `You play ${sideName[side]}.`,
		random: (decider: string) => `${decider} was banned, so this variant was picked at random.`,
		tossed: (side: Side) => `The coin toss gave you ${sideName[side]}.`,
		replay: 'That was a draw. Play it again, faster, with sides swapped.',
		last: 'Another draw, so one last game settles the round. White must win. A draw counts as a win for Black.',
		lastTime: (white: string, black: string, seconds: string) => `White has ${white}\u00a0min, Black has ${black}\u00a0min, plus ${seconds}\u00a0sec a move.`,
		startsIn: (time: string) => `Starts in ${time}, or when you are both ready.`,
		ready: 'Ready',
		waiting: (name: string) => `You are ready. Waiting for ${name}.`,
		isReady: (name: string) => `${name} is ready.`
	},

	/** During a game. */
	game: {
		replay: 'Replay',
		last: 'Last game. White must win. A draw counts as a win for Black.',
		confirmResign: 'Resign this game? You lose the round.',
		theirMove: (name: string) => `${name}’s move.`,
		drawCounts: (side: Side) => `Draw, so ${sideName[side]} wins the round.`,
		onward: 'Continue'
	},

	/** The fight card. */
	card: {
		against: (one: string, two: string) => `${one} against ${two}`,
		score: (one: string, a: string, two: string, b: string) => `${one} ${a}, ${two} ${b}`,
		firstTo: (wins: string) => `First to ${wins}`,
		picks: (pick: string, reserve: string) => `${pick}, with ${reserve} in reserve`,
		pick: (who: Who) => (who === null ? 'Your pick' : `${who}’s pick`),
		reserve: (who: Who) => (who === null ? 'Your reserve' : `${who}’s reserve`),
		both: 'You both picked it',
		decider: 'Decides the match',
		banned: (who: Who) => (who === null ? 'Banned by you' : `Banned by ${who}`),
		open: 'Open',
		next: 'Up next',
		playing: 'Playing now',
		won: (who: Who) => (who === null ? 'You won' : `${who} won`),
		byReplay: 'Won by replay',
		byLast: 'Won by last game',
		seven: 'The seven',
		look: 'Look through the game',
		lookAt: (game: string) => `Look through game ${game}`
	},

	over: {
		won: (who: Who) => (who === null ? 'You win the match' : `${who} wins the match`),
		claimed: (who: Who) => (who === null ? 'Your opponent left, so the match is yours.' : `You were away too long, so ${who} claimed the match.`),
		abandoned: 'No result',
		abandonedNote: 'Nobody came back for a day, so the match ended.',
		rematch: 'Rematch',
		offered: (name: string) => `${name} wants a rematch. It starts again from the bans.`,
		asked: (name: string) => `You asked for a rematch. Waiting for ${name}.`,
		picture: 'Save picture',
		noPicture: 'Your browser could not make the picture.'
	},

	away: {
		lost: (name: string) => `${name} lost connection.`,
		clock: 'The clock keeps running.',
		claimIn: (time: string) => `If they are not back in ${time}, you can claim the match.`,
		claim: 'Claim the match',
		confirmClaim: 'Claim the match? It ends now, and you win.'
	}
};

export type MatchText = typeof text;
export default text;
