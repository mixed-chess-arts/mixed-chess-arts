<script lang="ts">
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const text = $derived(data.words);
</script>

<!-- Not in the menu or the sitemap, and never in a search engine, because each game is between two people. -->
<Head title={text.title} description={text.description} image="home" hidden />

<main id="main" tabindex="-1">
	<h1>{text.title}</h1>
	<p>{text.notReady}</p>
</main>

<style>
	main {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 40px 16px 64px;
	}

	h1 {
		font-size: clamp(32px, 5vw, 68px);
		letter-spacing: -0.02em;
	}
</style>
