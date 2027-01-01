<script lang="ts">
	import { onMount, tick } from 'svelte';
	import Head from '#lib/site/Head.svelte';
	import Bout from '#lib/survival/Bout.svelte';
	import Ending from '#lib/survival/Ending.svelte';
	import Lobby from '#lib/survival/Lobby.svelte';
	import Next from '#lib/survival/Next.svelte';
	import type { Choice } from '#lib/survival/run.ts';
	import { Survival } from '#lib/survival/survival.svelte.ts';
	import { words } from '#lib/text/index.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const text = $derived(data.words);

	// The page is built ahead of time, but a run can only be read in the browser. onMount is browser-only.
	let survival: Survival | undefined = $state.raw();
	/** What they chose for the last run, to offer again. */
	let before: Choice | undefined = $state.raw();
	let main: HTMLElement;

	onMount(() => {
		const started = new Survival(words());
		survival = started;
		return () => started.dispose();
	});

	const view = $derived.by(() => {
		if (!survival) return 'lobby';
		if (survival.elsewhere) return 'elsewhere';
		if (survival.table) return 'game';
		if (!survival.run) return 'lobby';
		return survival.run.ended ? 'ending' : 'next';
	});

	/** The button that was pressed goes away with its screen, so send the keyboard to the new heading. */
	let last: string | undefined;
	$effect(() => {
		if (!survival) return;
		// Whatever the page opens on is not a change.
		if (last && last !== view) tick().then(() => main.querySelector('h1')?.focus());
		last = view;
	});

	function again() {
		before = survival?.run ?? undefined;
		survival?.clear();
	}

	const seen = () => survival?.seen(document.visibilityState === 'visible');
</script>

<svelte:document onvisibilitychange={seen} />
<svelte:window onpagehide={() => survival?.seen(false)} onpageshow={seen} />

<!-- Not in the menu or the sitemap until it is ready. Then take out `hidden` too. -->
<Head title={text.title} description={text.description} image="home" hidden />

<main id="main" tabindex="-1" class={{ game: view === 'game' }} bind:this={main}>
	{#if survival && !survival.saved}<p class="warning">{text.notSaved}</p>{/if}
	{#if view === 'game' && survival}
		<Bout {text} {survival} />
	{:else if view === 'next' && survival?.run}
		<Next {text} run={survival.run} onplay={(side, start) => survival?.play(side, start)} onstop={() => survival?.stop()} />
	{:else if view === 'ending' && survival?.run}
		<Ending {text} run={survival.run} onagain={again} />
	{:else if view === 'elsewhere'}
		<h1 tabindex="-1">{text.title}</h1>
		<p>{text.elsewhere}</p>
		<button type="button" class="action main" onclick={() => survival?.open()}>{text.carryOn}</button>
	{:else}
		<Lobby
			{text}
			{before}
			bests={survival?.bests ?? {}}
			ready={!!survival}
			onstart={(choice) => survival?.start(choice)}
			ontoday={(timed) => survival?.startToday(timed)}
		/>
	{/if}
</main>

<style>
	main:not(.game) {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 24px 16px 48px;
	}

	.warning {
		margin: 0 0 16px;
		padding: 12px 16px;
		border: 3px solid #000;
	}

	.game .warning {
		margin: 16px;
	}

	/* :global reaches into the screens above, which share these. */
	main :global(h1:focus) {
		outline: none;
	}

	main:not(.game) :global(h1) {
		letter-spacing: -0.02em;
	}

	main:not(.game, :has(:global(.number))) :global(h1) {
		font-size: clamp(36px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1;
	}

	main :global(button) {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	main :global(button[aria-disabled='true']) {
		border-color: #999;
		background: #fff;
		color: #767676;
		cursor: default;
	}

	main :global(button:focus-visible) {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (min-width: 860px) {
		main:not(.game) {
			padding: 56px 40px 88px;
		}
	}
</style>
