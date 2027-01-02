import { contactEmail, discordUrl, sourceUrl } from '#lib/site/links.ts';

/**
 * The terms of use. They are in English in every language, because a small mistake in a translation could
 * change what they promise. Only their title is in the language files. They must stay true of the site.
 * Change `updated` whenever the meaning changes. The privacy policy is in text/privacy/ and site/privacy.ts.
 */
export interface Legal {
	/** With its words: "Last updated: 2 January 2027". */
	updated: string;
	intro: string;
	sections: { title: string; text: string[]; links?: { name: string; url: string }[]; addresses?: { address: string; what: string }[] }[];
}

const contact = {
	title: 'Contact',
	text: ['Email us at the address below. You can also ask in our Discord or open an issue on GitHub, but both are public, so please don’t post private details there.'],
	links: [
		{ name: contactEmail, url: `mailto:${contactEmail}` },
		{ name: 'Discord', url: discordUrl },
		{ name: 'GitHub issues', url: `${sourceUrl}/issues` }
	]
};

export const terms: Legal = {
	updated: 'Last updated: 3 January 2027',
	intro: 'These terms cover the Mixed Chess Arts website and our YouTube upload tool. By using them, you agree to these terms. If you don’t agree, please don’t use them. “We” means Mixed Chess Arts.',
	sections: [
		{
			title: 'Using the site',
			text: [
				'The site is free, and you don’t need an account. You may play, learn and share links to it.',
				'Please don’t try to break it, overload it, get around its security or use it to break the law.'
			]
		},
		{
			title: 'Games with a friend by link',
			text: [
				'Our game server checks each move, keeps the clocks and decides the result. Anyone you send the link to can take the other side, so send it only to the person you want to play.',
				'The server keeps a game for 14 days after the last thing that happened in it, or 7 days after it ends, and then deletes it. It can be busy or stop, and a game may be lost. Our privacy policy says what it receives.',
				'Please don’t make games automatically, or try to play for someone else.'
			]
		},
		{
			title: 'Code, name and logo',
			text: [
				'The site’s code is free software under the GNU Affero General Public License, version 3. That licence decides what you may do with the code, and nothing in these terms limits it.',
				'The Mixed Chess Arts name and logo are not covered by that licence. Other people’s work on the site has its own licences, listed on our licences page.'
			],
			links: [{ name: 'Read the licence', url: `${sourceUrl}/blob/main/LICENSE` }]
		},
		{
			title: 'YouTube',
			text: [
				'Some pages show YouTube videos, and our upload tool uses YouTube API Services. By using either of them, you also agree to be bound by the YouTube Terms of Service.',
				'The upload tool is only for our own channel.'
			],
			links: [
				{ name: 'YouTube Terms of Service', url: 'https://www.youtube.com/t/terms' },
				{ name: 'Google Privacy Policy', url: 'https://policies.google.com/privacy' }
			]
		},
		{
			title: 'Other sites',
			text: ['We link to sites we don’t run, such as Discord, GitHub and Lichess. Their own terms apply there, and we are not responsible for them.']
		},
		{
			title: 'No guarantees',
			text: [
				'We try to get the rules, puzzles and translations right, but there may be mistakes. The site is provided as it is, without any guarantee, and it may change or stop at any time.',
				'As far as the law allows, we are not liable for any loss that comes from using the site. Nothing here takes away rights that the law says you always have.'
			]
		},
		{
			title: 'Changes',
			text: ['If these terms change, we will update this page and the date at the top. If you keep using the site after that, the new terms apply.']
		},
		contact
	]
};
