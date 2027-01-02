<script lang="ts">
	import NewMatch from '#lib/match/NewMatch.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Head title={data.words.title} description={data.words.description} image="home" hidden />

<main id="main" tabindex="-1"><NewMatch text={data.words} shared={data.shared} /></main>

<style>
	main {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 32px 16px 64px;
	}

	@media (min-width: 860px) {
		main {
			padding: 64px 40px 88px;
		}
	}
</style>
