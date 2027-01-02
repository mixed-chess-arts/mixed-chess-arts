<!-- Before a run: which variants, and how much time. -->
<script lang="ts">
	import Choices from '#lib/site/Choices.svelte';
	import { number, words } from '#lib/text/index.ts';
	import type { SurvivalText } from '#lib/text/survival/en.ts';
	import { playable, type PlayableVariant } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { bestOf, type Bests, type Choice } from './run.ts';

	interface Props {
		text: SurvivalText;
		bests: Bests;
		/** What they chose last time. */
		before?: Choice;
		/** False until the page is running. */
		ready: boolean;
		onstart: (choice: Choice) => void;
		ontoday: (timed: boolean) => void;
	}

	let { text, bests, before, ready, onstart, ontoday }: Props = $props();

	const t = $derived(words());
	// Only the first value matters: after that, the boxes are the visitor's.
	// svelte-ignore state_referenced_locally
	let accepted: PlayableVariant[] = $state(before ? [...before.accepted] : [...playable]);
	// svelte-ignore state_referenced_locally
	let time: 'timed' | 'relaxed' = $state(before?.timed === false ? 'relaxed' : 'timed');
	const timed = $derived(time === 'timed');
	const enough = $derived(accepted.length >= 2);
	const best = $derived(bestOf(bests, { accepted, timed }));
</script>

<h1 tabindex="-1">{text.title}</h1>
<p class="intro">{text.intro}</p>

<div class="choices">
	<Choices
		title={text.accept}
		name="variants"
		columns={2}
		multiple
		options={playable.map((value) => ({ value, label: t.variants[value], picture: symbols[value] }))}
		bind:value={accepted}
	/>
	<Choices
		title={text.time}
		name="time"
		columns={2}
		options={[{ value: 'timed', label: text.timed }, { value: 'relaxed', label: text.relaxed }]}
		bind:value={time}
	/>
</div>

<p class="mode" aria-live="polite">
	{#if enough}
		<strong>{text.mode(accepted.length, number(accepted.length))}</strong>
		{best ? text.best(number(best)) : text.noBest}
	{:else}
		<strong>{text.atLeastTwo}</strong>
	{/if}
</p>

<div class="actions">
	<button type="button" class="action main" aria-disabled={!ready || !enough} onclick={() => ready && enough && onstart({ accepted, timed })}>{text.start}</button>
	<button type="button" class="action" aria-disabled={!ready} onclick={() => ready && ontoday(timed)}>{text.today}</button>
</div>
<p class="note">{text.todayNote}</p>

<style>
	.intro {
		max-width: 34em;
		margin: 16px 0 0;
	}

	.choices {
		max-width: 720px;
	}

	.mode {
		margin: 28px 0 12px;
	}

	.mode strong {
		display: block;
		font-size: 22px;
		line-height: 1.3;
	}

	.note {
		margin: 12px 0 0;
	}
</style>
