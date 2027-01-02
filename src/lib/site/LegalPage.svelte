<!-- The privacy policy or the terms. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Head from './Head.svelte';
	import { lang, words } from '#lib/text/index.ts';
	import type { Legal } from '#lib/text/legal.ts';

	interface Props {
		title: string;
		description: string;
		legal: Legal;
		/** The text is in English whatever the page's language, as the terms are. */
		englishOnly?: boolean;
		/** Shown above the text, such as where to find the English version. */
		note?: Snippet;
	}

	let { title, description, legal, englishOnly = false, note }: Props = $props();
	const t = $derived(words());
</script>

<Head {title} {description} image="home" />

<main id="main" tabindex="-1">
	<h1>{title}</h1>
	{#if englishOnly && lang() !== 'en'}<p>{t.legal.englishOnly}</p>{/if}
	{@render note?.()}
	<div lang={englishOnly ? 'en' : undefined}>
		<p>{legal.updated}</p>
		<p>{legal.intro}</p>
		{#each legal.sections as section (section.title)}
			<h2>{section.title}</h2>
			{#each section.text as paragraph (paragraph)}<p>{paragraph}</p>{/each}
			{#if section.addresses}
				<ul class="addresses">
					{#each section.addresses as { address, what } (address)}<li><strong translate="no">{address}</strong>: {what}</li>{/each}
				</ul>
			{/if}
			{#if section.links?.length}
				<ul>
					{#each section.links as { name, url } (url)}<li><a href={url} translate={url.startsWith('mailto:') ? 'no' : undefined}>{name}</a></li>{/each}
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

	.addresses li {
		margin-top: 8px;
		overflow-wrap: anywhere;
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
