/**
 * The privacy policy. The English one decides if a translation differs. Everything here must stay true of the
 * site, so change every language when it stores, loads or sends anything new, and `updated` in
 * site/privacy.ts. `seven` holds what is true only while the badge, passport and counts are switched on.
 */
const text = {
	dated: (date: string) => `Last updated: ${date}`,
	/** Shown in the other languages. */
	official: 'This is a translation. If it differs from the English version, the English version applies.',
	intro: (site: string) =>
		`This policy covers the Mixed Chess Arts website at ${site}, and the tools we use to upload our own videos to YouTube and TikTok. “We” means Mixed Chess Arts.`,
	sections: {
		short: {
			title: 'The short version',
			text: [
				'There are no accounts, no adverts and no tracking. We don’t ask for your name or email address, and we don’t sell or share information about you. Your games stay on your device, except games you play with a friend by link. Those go through our game server, which deletes them later.'
			],
			seven: ['We do count how many games are played, without knowing who plays them.']
		},
		device: {
			title: 'What is kept on your device',
			text: [
				'The site remembers up to three choices in your browser’s local storage: your language, how the pieces look, and the computer’s level in each variant. If you play Survival, it also keeps your best scores and your latest run, with the moves of the game you are playing or the one that ended it. None of this is ever sent to us. Clearing the site’s data in your browser removes it.',
				'If you play a friend by link, it also keeps a random key for each of those games. With it goes a note of which of those games have finished, which is not sent anywhere. The key proves which player you are, so it is sent to our game server when you open the game. It stays until you clear the site’s data, or open the game after it has been deleted.',
				'We don’t set cookies. The computer opponent runs inside your browser, so your moves against it are not sent anywhere.'
			],
			seven: [
				'When you finish a game, the site also remembers which variant it was, to fill in your badge. It keeps only the list of variants, and never sends that list anywhere. You can clear it on the badge page too. If you share a picture of your badge, your device makes it, and it goes only where you send it.'
			]
		},
		counts: {
			title: 'Anonymous counts',
			seven: [
				'We count how many games are started and finished in each variant, and how many people have finished two, three and all seven variants. It tells us whether people try something new.',
				'Each time, your browser sends our game server one short name, such as “finished:atomic” or “reached:2”. It sends no id, no username, no moves and no list of what you have played. The server adds one to that day’s total. It keeps only the totals, and has no date for deleting them.',
				'Like everything here, the message travels through Cloudflare, which handles your IP address to deliver it. To slow down fake counts, Cloudflare also counts these messages from each IP address for a minute. We don’t store IP addresses.',
				'If Do Not Track or Global Privacy Control is on in your browser, it sends no counts.'
			]
		},
		passport: {
			title: 'The Lichess passport',
			seven: [
				'If you type a Lichess username on the passport page, your browser asks Lichess for that player’s public game numbers and ratings. Lichess then receives the username, your IP address and your browser details, and its own privacy policy applies. Our server never sees the username or the answer.',
				'Nothing is kept unless you tap “Save to my badge”. Then your browser keeps only which variants were played elsewhere, not the username, the numbers or the ratings.'
			]
		},
		friend: {
			title: 'Games with a friend by link',
			text: [
				'Our game server receives the variant, the sides, the time you chose, every move and when the last one was made, how the game ended, and each player’s random key. It stores the key only in scrambled form. It never asks for a name, and there is no chat.',
				'It keeps a game for 14 days after the last thing that happened in it, or 7 days after it ends. Then it deletes all of it.',
				'Anyone with the link can see the variant, the time and the free side until two people are playing. After that, they see only that the game is full. Each player can see when the other is connected.',
				'The game server runs on Cloudflare. To stop one person from making too many games, Cloudflare counts new games from each IP address for a minute. We don’t store IP addresses.'
			]
		},
		hosting: {
			title: 'Hosting',
			text: [
				'Cloudflare delivers the site. Like any web host, it handles technical details of each visit, such as your IP address, your browser type and the page you asked for. It uses them to deliver the site and keep it secure. Your browser may also tell Cloudflare when a connection fails.'
			]
		},
		addresses: {
			title: 'Every address our pages can contact',
			text: ['Besides this site, our pages can contact only the addresses below. Your browser blocks any other, unless you follow a link.']
		},
		youtube: {
			title: 'YouTube videos on the rules pages',
			text: [
				'The rules pages show a picture of a video. The picture comes from our own site, so YouTube doesn’t know you are there. If you play the video, the page loads YouTube’s privacy-enhanced player. Google then receives your IP address and browser details, and may store information on your device and collect more. Google’s privacy policy covers that. If you press the picture before the page has finished loading, the video opens on YouTube’s own site instead.'
			]
		},
		youtubeTool: {
			title: 'Our YouTube upload tool',
			text: [
				'We have a small tool that uses YouTube API Services to upload our own puzzle videos to our own YouTube channel. Visitors can’t use it and are never asked to sign in with Google.',
				'It asks Google for one permission: to manage the YouTube account that signs in. YouTube has no smaller permission that lets a tool add videos to a playlist. It uses that only to upload our videos, with their titles, descriptions and publish times, and to find our puzzle playlist and add them to it. It does not read viewers’ information.',
				'It stores the sign-in key for our own channel as an encrypted secret on GitHub, and a public list of the videos it has uploaded. We don’t sell or share information from Google, or use it for adverts or to train AI models. Our use of it follows the Google API Services User Data Policy, including its Limited Use requirements.',
				'The channel’s owner can withdraw the permission at any time in their Google account. The key then stops working, and we delete it.'
			]
		},
		tiktokTool: {
			title: 'Our TikTok upload tool',
			text: [
				'We use a service called Buffer to post our own puzzle videos to our own TikTok account. Our tool sends Buffer each video, its text and its publish time. Visitors can’t use it, and it sends nothing about them.',
				'It stores the key for our own Buffer account as an encrypted secret on GitHub, and a public list of the videos it has sent.'
			]
		},
		links: {
			title: 'Links to other sites',
			text: ['We link to other sites, such as Discord, GitHub and Lichess. Once you open them, their own privacy policies apply. If you join our Discord, Discord handles your account and messages, and we can see what you post there.']
		},
		children: {
			title: 'Children',
			text: ['Anyone can play here without giving us personal information. Discord and YouTube have their own age limits.']
		},
		rights: {
			title: 'Your rights',
			text: [
				'Depending on where you live, you may have the right to see, correct or delete information about you. We hold none from your visits to this site. Games with a friend have no names in them, so we can’t tell which are yours unless you send us the link. You can still ask us.'
			]
		},
		changes: {
			title: 'Changes',
			text: ['If this policy changes, we will update this page and the date at the top. Earlier versions are in the site’s public source code.']
		},
		contact: {
			title: 'Contact',
			text: [
				'Email us at the address below. You can also ask in our Discord or open an issue on GitHub, but both are public, so please don’t post private details there.',
				'If you email us, we receive your address and what you write. We use them only to answer you, and delete them if you ask. Proton runs our mailbox.'
			]
		}
	},
	/** What each address is for. */
	addresses: {
		games: 'our game server',
		cloudflare: 'Cloudflare, when a connection fails',
		youtube: 'the video player, once you play a video. It then loads more from Google',
		lichess: 'Lichess, when you use the passport'
	},
	links: {
		english: 'Read the English version',
		cloudflare: 'Cloudflare’s privacy policy',
		google: 'Google Privacy Policy',
		googleData: 'Google API Services User Data Policy',
		googleAccess: 'Manage access in your Google account',
		buffer: 'Buffer’s privacy policy',
		proton: 'Proton’s privacy policy',
		lichess: 'Lichess’s privacy policy',
		discordPrivacy: 'Discord’s privacy policy',
		source: 'Source code',
		discord: 'Discord',
		issues: 'GitHub issues'
	}
};

export type PrivacyText = typeof text;
export default text;
