import type { VariantId } from '#lib/rules/index.ts';

/** Every word of this feature. The other files here are the same in each language. See ../features.ts. */
const text = {
	title: 'Survival',
	description: 'Beat one computer opponent after another, and see how long you last.',

	/** Before a run. Numbers arrive already written the way the language does. */
	intro: 'You hold the throne. Computer challengers keep coming, each in a new variant and stronger than the last. Lose once and your run is over.',
	accept: 'Variants you will accept',
	atLeastTwo: 'Choose at least two.',
	mode: (count: number, written: string) => (count === 7 ? 'All seven variants' : `${written} variants`),
	time: 'Your time',
	timed: '5 minutes, plus 3 seconds a move',
	relaxed: 'Relaxed, with no clock',
	best: (score: string) => `Your best: ${score}`,
	noBest: 'No best yet',
	start: 'Start',
	today: 'Today’s run',
	todayNote: 'Today’s run: all seven variants. Same order for everyone today.',
	notSaved: 'This browser is not letting the site save. If you close the page, your run is lost.',

	/** Before each game. */
	round: (round: string) => `Round ${round}`,
	next: 'Next challenger',
	beaten: (score: number, written: string) => (score === 0 ? 'You have not beaten anyone yet.' : `You have beaten ${written}.`),
	side: 'Choose your side to start. White moves first.',
	stop: 'End the run',
	confirmStop: 'End this run here? You can’t carry on with it later.',

	/** The challengers, weakest first: one for each step in src/lib/survival/ladder.ts. */
	challengers: [
		'The Newcomer', 'The Guesser', 'The Dreamer', 'The Gambler', 'The Student', 'The Regular', 'The Trickster', 'The Hunter', 'The Veteran',
		'The Expert', 'The Master', 'The Champion', 'The Machine'
	],

	/** One line each, for someone who has read the rules once. */
	reminders: {
		chess: 'Attack the enemy king so that he can’t escape.',
		antichess: 'Lose all your pieces to win. If you can capture, you must.',
		atomic: 'Captures explode. Blow up the enemy king to win.',
		chaturanga: 'Trap the enemy king. Elephants jump two squares diagonally, and ministers step one.',
		xiangqi: 'Chinese chess. Trap the enemy king. Cannons jump over one piece to capture.',
		janggi: 'Korean chess. Trap the enemy king, or win on points. Cannons always jump, and you can pass.',
		shogi: 'Japanese chess. Trap the enemy king. Drop pieces you capture back on the board.'
	} satisfies Record<VariantId, string>,

	/** During a game. */
	halfMinute: '30 seconds left.',
	resign: 'Resign',
	confirmResign: 'Resign this game? That is a loss, so your run ends.',
	drawn: 'Draw. You keep the throne.',
	lost: 'You lose. Your run is over.',
	onward: 'Next challenger',
	seeResult: 'See how you did',

	/** After a run. `score` goes under one big number. */
	score: (score: number): string => (score === 1 ? 'challenger beaten' : 'challengers beaten'),
	newBest: 'That is a new best.',
	whoYouBeat: 'Who you beat',
	whoBeatYou: 'Who beat you',
	nobody: 'Nobody this time.',
	draws: (draws: string) => `Draws: ${draws}`,
	share: 'Share',
	copied: 'Copied.',
	notCopied: 'Your browser did not allow copying.',
	shareText: (score: string, mode: string, today: boolean) => `I lasted ${score} in ${today ? 'today’s MCA survival' : 'MCA survival'}. ${mode}.`,
	look: 'Look at the game that beat you',
	again: 'New run',

	elsewhere: 'Survival is open in another tab.',
	carryOn: 'Carry on here'
};

export type SurvivalText = typeof text;
export default text;
