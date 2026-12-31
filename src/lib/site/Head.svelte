<!-- A page's title and description, and the card that apps show when someone shares its link. -->
<script lang="ts">
	import { page } from '$app/state';
	import { en } from '#lib/text/en.ts';
	import { siteUrl } from './links.ts';

	interface Props {
		/** Leave out on the home page, which has only the site's name. */
		title?: string;
		description: string;
		/** A picture in static/share, made by scripts/share-images.mjs. */
		image: string;
	}

	let { title, description, image }: Props = $props();

	const full = $derived(title ? `${title} | ${en.siteName}` : en.siteName);
	const address = $derived(siteUrl + page.url.pathname);
</script>

<svelte:head>
	<title>{full}</title>
	<meta name="description" content={description} />
	<link rel="canonical" href={address} />
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content={en.siteName} />
	<meta property="og:title" content={title ?? en.siteName} />
	<meta property="og:description" content={description} />
	<meta property="og:url" content={address} />
	<meta property="og:image" content="{siteUrl}/share/{image}.png" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta property="og:image:alt" content={title ?? en.siteName} />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>
