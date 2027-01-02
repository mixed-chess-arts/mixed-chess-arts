import { discordUrl, siteUrl, sourceUrl } from '#lib/site/links.ts';
import { isOn } from '#lib/site/switches.ts';

/**
 * The privacy policy and the terms of use. They are in English in every language, because a small mistake
 * in a translation could change what they promise. Only their titles are in the language files.
 * Everything here must stay true of the site. Change `updated` whenever the meaning changes.
 * What is said about fight nights appears once they are switched on.
 */
export interface Legal {
	updated: string;
	intro: string;
	sections: { title: string; text: string[]; links?: { name: string; url: string }[] }[];
}

const contact = {
	title: 'Contact',
	text: ['Ask in our Discord, or open an issue on GitHub. Both are public, so please don’t post private details there. Ask for a private message instead.'],
	links: [
		{ name: 'Discord', url: discordUrl },
		{ name: 'GitHub issues', url: `${sourceUrl}/issues` }
	]
};

const nights = isOn('night');

export const privacy: Legal = {
	updated: '2 January 2027',
	intro: `This policy covers the Mixed Chess Arts website at ${siteUrl.replace('https://', '')}, and the tools we use to upload our own videos to YouTube and TikTok. “We” means Mixed Chess Arts.`,
	sections: [
		{
			title: 'The short version',
			text: [
				nights
					? 'There are no accounts, no adverts and no tracking. We don’t ask for your email address, and we don’t sell information about you. Your games stay on your device, with two exceptions. Games with a friend by link go through our game server, which deletes them later. If you join a fight night, you type a name, and the results stay on this site for anyone to see. You can ask to be “Guest” in them.'
					: 'There are no accounts, no adverts and no tracking. We don’t ask for your name or email address, and we don’t sell or share information about you. Your games stay on your device, except games you play with a friend by link. Those go through our game server, which deletes them later.'
			]
		},
		{
			title: 'What is kept on your device',
			text: [
				'The site remembers up to three choices in your browser’s local storage: your language, how the pieces look, and the computer’s level in each variant. If you play Survival, it also keeps your best scores and your latest run, with the moves of the game you are playing or the one that ended it. None of this is ever sent to us. Clearing the site’s data in your browser removes it.',
				'If you play a friend by link, it also keeps a random key for each of those games. With it goes a note of which of those games have finished, which is not sent anywhere. The key proves which player you are, so it is sent to our game server when you open the game. It stays until you clear the site’s data, or open the game after it has been deleted.',
				...(nights ? ['If you join a fight night, it keeps a random key for that night, which works in the same way, and one for each game you play there. If you host nights, it keeps your host key until you press “Forget the key on this device”.'] : []),
				'We don’t set cookies. The computer opponent runs inside your browser, so your moves against it are not sent anywhere.'
			]
		},
		{
			title: 'Games with a friend by link',
			text: [
				'Our game server receives the variant, the sides, the time you chose, every move and when the last one was made, how the game ended, and each player’s random key. It stores the key only in scrambled form. It never asks for a name, and there is no chat.',
				'It keeps a game for 14 days after the last thing that happened in it, or 7 days after it ends. Then it deletes all of it.',
				'Anyone with the link can see the variant, the time and the free side until two people are playing. After that, they see only that the game is full. Each player can see when the other is connected.',
				'The game server runs on Cloudflare. To stop one person from making too many games, Cloudflare counts new games from each IP address for a minute. We don’t store IP addresses.'
			]
		},
		...(nights
			? [
					{
						title: 'Fight nights',
						text: [
							'To join a fight night you type a name. It can be any name, so it need not be your real one. Our game server receives it with your random key, which it stores only in scrambled form, what you pick, and every move of your games. The host can also add people by name.',
							'During the night, anyone with its link can see the names, the queue and the games, and they may be on a big screen in the room or in a stream. The host can see whether your page is open.',
							'The results are saved as the night goes on, and stay on this site for good: its name, time and place, who played, every result, and the moves of games played on phones. Anyone can see them once the night is over. Tick “Show me as Guest in the saved results” during the night to leave your name out. Afterwards, ask the host or us, and we will change it to “Guest”.',
							'The server also keeps a working copy of the night, with the names, so that the host can undo a mistake. It deletes that 30 days after the last change to a night that is over.',
							'To stop misuse, Cloudflare counts how often each IP address joins a night or uses a host key, for a minute. We don’t store IP addresses.'
						]
					}
				]
			: []),
		{
			title: 'Hosting',
			text: [
				'Cloudflare delivers the site. Like any web host, it handles technical details of each visit, such as your IP address, your browser type and the page you asked for. It uses them to deliver the site and keep it secure. Your browser may also tell Cloudflare when a connection fails.'
			],
			links: [{ name: 'Cloudflare’s privacy policy', url: 'https://www.cloudflare.com/privacypolicy/' }]
		},
		{
			title: 'YouTube videos on the rules pages',
			text: [
				'The rules pages show a picture of a video. The picture comes from our own site, so YouTube doesn’t know you are there. If you play the video, the page loads YouTube’s privacy-enhanced player. Google then receives your IP address and browser details, and may store information on your device and collect more. Google’s privacy policy covers that. If you press the picture before the page has finished loading, the video opens on YouTube’s own site instead.'
			],
			links: [{ name: 'Google Privacy Policy', url: 'https://policies.google.com/privacy' }]
		},
		{
			title: 'Our YouTube upload tool',
			text: [
				'We have a small tool that uses YouTube API Services to upload our own puzzle videos to our own YouTube channel. Visitors can’t use it and are never asked to sign in with Google.',
				'It asks Google for one permission: to manage the YouTube account that signs in. YouTube has no smaller permission that lets a tool add videos to a playlist. It uses that only to upload our videos, with their titles, descriptions and publish times, and to find our puzzle playlist and add them to it. It does not read viewers’ information.',
				'It stores the sign-in key for our own channel as an encrypted secret on GitHub, and a public list of the videos it has uploaded. We don’t sell or share information from Google, or use it for adverts or to train AI models. Our use of it follows the Google API Services User Data Policy, including its Limited Use requirements.',
				'The channel’s owner can withdraw the permission at any time in their Google account. The key then stops working, and we delete it.'
			],
			links: [
				{ name: 'Google Privacy Policy', url: 'https://policies.google.com/privacy' },
				{ name: 'Google API Services User Data Policy', url: 'https://developers.google.com/terms/api-services-user-data-policy' },
				{ name: 'Manage access in your Google account', url: 'https://myaccount.google.com/connections' }
			]
		},
		{
			title: 'Our TikTok upload tool',
			text: [
				'We use a service called Buffer to post our own puzzle videos to our own TikTok account. Our tool sends Buffer each video, its text and its publish time. Visitors can’t use it, and it sends nothing about them.',
				'It stores the key for our own Buffer account as an encrypted secret on GitHub, and a public list of the videos it has sent.'
			],
			links: [{ name: 'Buffer’s privacy policy', url: 'https://buffer.com/privacy' }]
		},
		{
			title: 'Links to other sites',
			text: ['We link to other sites, such as Discord, GitHub and Lichess. Once you open them, their own privacy policies apply. If you join our Discord, Discord handles your account and messages, and we can see what you post there.'],
			links: [{ name: 'Discord’s privacy policy', url: 'https://discord.com/privacy' }]
		},
		{
			title: 'Children',
			text: ['Anyone can play here without giving us personal information. ' + (nights ? 'In a fight night, children should use a made-up name. ' : '') + 'Discord and YouTube have their own age limits.']
		},
		{
			title: 'Your rights',
			text: ['Depending on where you live, you may have the right to see, correct or delete information about you. We hold none from your visits to this site. Games with a friend have no names in them, so we can’t tell which are yours unless you send us the link. You can still ask us.', ...(nights ? ['If you played in a fight night, we hold the name you typed and your games there. Tell us which night and which name, and we will take the name out.'] : [])]
		},
		{
			title: 'Changes',
			text: ['If this policy changes, we will update this page and the date at the top. Earlier versions are in the site’s public source code.'],
			links: [{ name: 'Source code', url: sourceUrl }]
		},
		contact
	]
};

export const terms: Legal = {
	updated: '2 January 2027',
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
		...(nights
			? [
					{
						title: 'Fight nights',
						text: [
							'The host runs the night. They call the players, can enter or undo a result, and can hide a name or remove someone.',
							'Please pick a name that is fine on a screen in a room full of people, and don’t use someone else’s. The results stay on the site, and our privacy policy says how to be “Guest” in them.'
						]
					}
				]
			: []),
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
