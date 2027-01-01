<!-- The privacy policy or the terms. The title is translated, and the rest is English. See text/legal.ts. -->
<script lang="ts">
	import Head from './Head.svelte';
	import { lang, words } from '#lib/text/index.ts';
	import type { Legal } from '#lib/text/legal.ts';

	interface Props {
		title: string;
		description: string;
		legal: Legal;
	}

	let { title, description, legal }: Props = $props();
	const t = $derived(words());
</script>

<Head {title} {description} image="home" />

<main id="main" tabindex="-1">
	<h1>{title}</h1>
	{#if lang() !== 'en'}<p>{t.legal.englishOnly}</p>{/if}
	<div lang="en">
		<p>Last updated: {legal.updated}</p>
		<p>{legal.intro}</p>
		{#each legal.sections as section (section.title)}
			<h2>{section.title}</h2>
			{#each section.text as paragraph (paragraph)}<p>{paragraph}</p>{/each}
			{#if section.links}
				<ul>
					{#each section.links as { name, url } (url)}<li><a href={url}>{name}</a></li>{/each}
				</ul>
			{/if}
		{/each}
	</div>
</main>

<style>
	main {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 24px 16px 48px;
	}

	h1 {
		font-size: clamp(36px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	h2 {
		margin-top: 40px;
		font-size: clamp(24px, 2.4vw, 32px);
	}

	p {
		max-width: 38em;
		margin: 16px 0 0;
		overflow-wrap: break-word;
	}

	ul {
		margin: 8px 0 0;
		padding: 0;
		list-style: none;
	}

	li a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	@media (min-width: 860px) {
		main {
			padding: 64px 40px 88px;
		}
	}
</style>
