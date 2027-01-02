<!-- What a fight night is, and the nights there have been. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { NightText } from '#lib/text/night/en.ts';
	import { lang, number, to } from '#lib/text/index.ts';
	import { languages } from '#lib/text/languages.ts';
	import './night.css';
	import type { NightSummary } from './results.ts';
	import Rules from './Rules.svelte';
	import { pastNights } from './calls.ts';

	let { text }: { text: NightText } = $props();
	let nights: NightSummary[] | undefined = $state.raw();
	let failed = $state(false);

	const day = (when: number) => new Intl.DateTimeFormat(languages[lang()].tag, { dateStyle: 'long' }).format(when);
	const load = () => {
		failed = false;
		pastNights().then((found) => (nights = found), (error) => (console.error(error), (failed = true)));
	};
	onMount(load);
</script>

<div class="night">
	<h1>{text.title}</h1>
	<p>{text.intro}</p>
	<Rules {text} />
	<h2>{text.past.title}</h2>
	{#if nights?.length}
		<ul class="rows">
			{#each nights as { id, name, when, place, people, games } (id)}
				<li><a href={to(`/night/${id}`)} translate="no">{name}</a><span><span translate="no">{day(when)}</span>. {#if place}<span translate="no">{place}</span>. {/if}{text.past.line(number(people), number(games))}</span></li>
			{/each}
		</ul>
	{:else}
		<p role="status">{failed ? text.failed : nights ? text.past.none : text.past.loading}</p>
		{#if failed}<button type="button" class="action" onclick={load}>{text.retry}</button>{/if}
	{/if}
	<p class="host"><a href={to('/night/host')}>{text.hostLink}</a></p>
</div>

<style>
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 600;
	}

	.host {
		margin-top: 40px;
	}
</style>
