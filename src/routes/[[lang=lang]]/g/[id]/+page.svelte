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

	const making = $derived(params.id === 'new');

	// Every game gets the same built page, so it can't know which game it is for until it runs.
	let running = $state(false);
	onMount(() => void (running = true));
</script>

<!--
	A game is never in a search engine, because it is between two people. The page that makes one can be.
	The share card is the same for every game, so a preview in a chat never shows a position.
-->
<Head title={text.title} description={text.description} image="home" hidden={!making} />

<main id="main" tabindex="-1">
	{#if making}
		<div class="page"><NewGame {text} /></div>
	{:else if !running}
		<div class="page"><Message title={text.title} text={text.loading} /></div>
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
