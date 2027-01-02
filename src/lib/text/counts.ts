/** The words of the private counts page. In English only, because only Edward uses it. */
export const counts = {
	title: 'Counts',
	description: 'A private page for the people who run Mixed Chess Arts.',
	key: 'Key',
	show: 'Show the counts',
	loading: 'Loading…',
	wrong: 'That is not the key.',
	slow: 'Too many tries. Wait a minute.',
	failed: 'Could not reach the server.',
	reached: 'People who finished two variants',
	reachedNote: 'This is MCA working.',
	soFar: (recent: string, days: number) => `${recent} in the last ${days} days`,
	more: { 'reached:3': 'Finished three', 'reached:7': 'Finished all seven' },
	perDay: 'People who finished their second variant, by day',
	gamesPerDay: 'Games finished, by day',
	most: (number: string) => `Most in a day: ${number}`,
	variants: 'Games in each variant',
	columns: { variant: 'Variant', started: 'Started', finished: 'Finished', share: 'Finished of started', day: 'Day', games: 'Games finished', people: 'Reached two' },
	total: 'All seven',
	byDay: 'The same numbers as a table',
	note: 'Days begin at midnight UTC. A person is one browser, so someone with two devices counts twice, and clearing a browser starts again. People who ask not to be tracked are not counted. Anyone can send a fake count.'
};
