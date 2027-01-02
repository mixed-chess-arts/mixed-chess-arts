<script lang="ts">
	import { onMount } from 'svelte';
	import Message from '#lib/challenge/Message.svelte';
	import Room from '#lib/match/Room.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
	const text = $derived(data.words);

	// Every match gets the same built page, so it can't know which match it is for until it runs.
	let running = $state(false);
	onMount(() => void (running = true));
</script>

<Head title={text.title} description={text.description} image="home" hidden />

<main id="main" tabindex="-1">
	{#if running}
		<!-- Another id is another match, so start afresh. -->
		{#key params.id}<Room id={params.id} {text} shared={data.shared} reminders={data.reminders} />{/key}
	{:else}
		<div><Message title={text.title} text={text.loading} /></div>
	{/if}
</main>

<style>
	div {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 32px 16px 64px;
	}
</style>
