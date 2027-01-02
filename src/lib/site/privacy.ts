import type { PrivacyText } from '#lib/text/privacy/en.ts';
import type { Legal } from '#lib/text/legal.ts';
import { contactEmail, discordUrl, siteUrl, sourceUrl } from './links.ts';
import { isOn } from './switches.ts';

/** When the meaning last changed. Change it too on the day the `seven` switch goes on. */
const updated = '2027-01-03';

type Section = keyof PrivacyText['sections'];
type LinkName = Exclude<keyof PrivacyText['links'], 'english'>;

const urls: Record<LinkName, string> = {
	cloudflare: 'https://www.cloudflare.com/privacypolicy/',
	google: 'https://policies.google.com/privacy',
	googleData: 'https://developers.google.com/terms/api-services-user-data-policy',
	googleAccess: 'https://myaccount.google.com/connections',
	buffer: 'https://buffer.com/privacy',
	proton: 'https://proton.me/legal/privacy',
	lichess: 'https://lichess.org/privacy',
	discordPrivacy: 'https://discord.com/privacy',
	source: sourceUrl,
	discord: discordUrl,
	issues: `${sourceUrl}/issues`
};

const links: Partial<Record<Section, LinkName[]>> = {
	passport: ['lichess'],
	hosting: ['cloudflare'],
	youtube: ['google'],
	youtubeTool: ['google', 'googleData', 'googleAccess'],
	tiktokTool: ['buffer'],
	links: ['discordPrivacy'],
	changes: ['source'],
	contact: ['discord', 'issues', 'proton']
};

/** The policy as the page shows it. `tag` is the language, for the date. Without `seven`, it leaves out what the switch turns off. */
export function privacyPolicy(text: PrivacyText, tag: string, seven = isOn('seven')): Legal {
	const date = new Intl.DateTimeFormat(tag === 'en' ? 'en-GB' : tag, { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(updated));
	const addresses = [
		{ address: new URL(__GAME_SERVER__).host, what: text.addresses.games },
		{ address: 'a.nel.cloudflare.com', what: text.addresses.cloudflare },
		{ address: 'www.youtube-nocookie.com', what: text.addresses.youtube },
		...(seven ? [{ address: 'lichess.org', what: text.addresses.lichess }] : [])
	];
	const sections = Object.entries(text.sections).map(([name, section]: [string, { title: string; text?: string[]; seven?: string[] }]) => ({
		title: section.title,
		text: [...(section.text ?? []), ...(seven ? (section.seven ?? []) : [])],
		links: [...(name === 'contact' ? [{ name: contactEmail, url: `mailto:${contactEmail}` }] : []), ...(links[name as Section] ?? []).map((link) => ({ name: text.links[link], url: urls[link] }))],
		...(name === 'addresses' && { addresses })
	}));
	return { updated: text.dated(date), intro: text.intro(siteUrl.replace('https://', '')), sections: sections.filter((section) => section.text.length) };
}
