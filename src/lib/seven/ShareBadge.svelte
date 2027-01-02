<!-- A button that shares the badge as a picture. -->
<script lang="ts">
	import { siteUrl } from '#lib/site/links.ts';
	import { to, words } from '#lib/text/index.ts';
	import type { SevenText } from '#lib/text/seven/en.ts';
	import type { Badge } from './badge.ts';
	import { shareBadge } from './picture.ts';

	/** `title` is the big line in the picture. `path` is the page to send people to. */
	let { text, badge, title, path }: { text: SevenText; badge: Badge; title: string; path: string } = $props();

	let news = $state('');

	async function share() {
		news = '';
		try {
			if ((await shareBadge(badge, { title, states: text.states, site: words().siteName }, siteUrl + to(path))) === 'saved') news = text.saved;
		} catch (error) {
			console.error(error);
			news = text.notShared;
		}
	}
</script>

<button type="button" class="action" onclick={share}>{text.share}</button>
<span class="news" aria-live="polite">{news}</span>

<style>
	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	.news {
		align-self: center;
	}
</style>
