<script lang="ts">
	import { onMount } from 'svelte';
	import Screen from '#lib/night/Screen.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();

	// Every night gets the same built page, so it can't know which one it is for until it runs.
	let running = $state(false);
	onMount(() => void (running = true));
</script>

<Head title={data.words.screen.title} description={data.words.description} image="home" hidden />
<main id="main" tabindex="-1">{#if running}{#key params.id}<Screen id={params.id} text={data.words} />{/key}{/if}</main>
