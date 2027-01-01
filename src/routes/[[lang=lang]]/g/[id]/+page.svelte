<!-- /g/new makes a game, and /g/ with an id is one game. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Message from '#lib/challenge/Message.svelte';
	import NewGame from '#lib/challenge/NewGame.svelte';
	import Room from '#lib/challenge/Room.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
	const text = $derived(data.words);

	// Every address gets the same built page, so it can't know which game it is for until it runs.
	let running = $state(false);
	onMount(() => void (running = true));
</script>

<!--
	Not in the menu or the sitemap, and never in a search engine, because each game is between two people.
	The share card is the same for every game, so a preview in a chat never shows a position.
-->
<Head title={text.title} description={text.description} image="home" hidden />

<main id="main" tabindex="-1">
	{#if !running}
		<div class="page"><Message title={text.title} text={text.loading} /></div>
	{:else if params.id === 'new' || params.id === 'game'}
		<div class="page"><NewGame {text} /></div>
	{:else}
		<!-- Another id is another game, so start afresh. -->
		{#key params.id}<Room id={params.id} {text} />{/key}
	{/if}
</main>

<style>
	.page {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 32px 16px 64px;
	}

	@media (min-width: 860px) {
		.page {
			padding: 64px 40px 88px;
		}
	}
</style>
