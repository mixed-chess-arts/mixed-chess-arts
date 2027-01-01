<!-- A page's title and description, and the card that apps show when someone shares its link. -->
<script lang="ts">
	import { page } from '$app/state';
	import { inLang, languages, published, withoutLang } from '#lib/text/languages.ts';
	import { to, words } from '#lib/text/index.ts';
	import { siteUrl } from './links.ts';

	const t = $derived(words());
	interface Props {
		/** Leave out on the home page, which has only the site's name. */
		title?: string;
		description: string;
		/** A picture in static/share, made by scripts/share-images.mjs. */
		image: string;
		/** Keeps the page out of search engines. */
		hidden?: boolean;
	}

	let { title, description, image, hidden = false }: Props = $props();

	const full = $derived(title ? `${title} | ${t.siteName}` : t.siteName);
	const address = $derived(siteUrl + page.url.pathname);
	const path = $derived(withoutLang(page.url.pathname));
</script>

<svelte:head>
	<title>{full}</title>
	<meta name="description" content={description} />
	{#if hidden}
		<meta name="robots" content="noindex" />
	{:else}
		<link rel="canonical" href={address} />
		{#each published as each (each)}
			<link rel="alternate" hreflang={languages[each].tag} href={siteUrl + inLang(each, path)} />
		{/each}
		<link rel="alternate" hreflang="x-default" href={siteUrl + path} />
	{/if}
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={t.siteName} />
	<meta property="og:title" content={title ?? t.siteName} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={address} />
	<meta property="og:image" content={`${siteUrl}/share${to(`/${image}`)}.png`} />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={title ?? t.siteName} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
