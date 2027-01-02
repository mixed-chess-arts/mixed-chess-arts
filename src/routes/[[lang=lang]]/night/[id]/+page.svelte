<script lang="ts">
	import { onMount } from 'svelte';
	import Room from '#lib/night/Room.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();

	// Every night gets the same built page, so it can't know which one it is for until it runs.
	let running = $state(false);
	onMount(() => void (running = true));
</script>

<!-- Names are on this page, so it is never in a search engine. -->
<Head title={data.words.title} description={data.words.description} image="home" hidden />
<main id="main" tabindex="-1">
	{#if running}
		{#key params.id}<Room id={params.id} text={data.words} challenge={data.challenge} />{/key}
	{:else}
		<div class="night"><h1>{data.words.title}</h1><p role="status">{data.words.loading}</p></div>
	{/if}
</main>
