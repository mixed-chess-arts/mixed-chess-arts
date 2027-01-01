<!-- Before a run: which variants, and how much time. -->
<script lang="ts">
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
	let timed = $state(before?.timed ?? true);
	const enough = $derived(accepted.length >= 2);
	const best = $derived(bestOf(bests, { accepted, timed }));
</script>

<h1 tabindex="-1">{text.title}</h1>
<p class="intro">{text.intro}</p>

<fieldset>
	<legend>{text.accept}</legend>
	<div class="variants">
		{#each playable as variant (variant)}
			<!-- bind:group keeps the list of ticked boxes in `accepted`. -->
			<label><input type="checkbox" value={variant} bind:group={accepted} /><span><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</span></label>
		{/each}
	</div>
</fieldset>

<fieldset>
	<legend>{text.time}</legend>
	<div class="times">
		<label><input type="radio" name="time" value={true} bind:group={timed} /><span>{text.timed}</span></label>
		<label><input type="radio" name="time" value={false} bind:group={timed} /><span>{text.relaxed}</span></label>
	</div>
</fieldset>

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

	fieldset {
		max-width: 720px;
		margin: 28px 0 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-weight: 600;
	}

	.variants {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
		gap: 8px;
	}

	.times {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	.times label {
		flex: 1 1 240px;
	}

	label {
		position: relative;
		cursor: pointer;
	}

	/* The real box covers the label unseen, so taps, keys and screen readers all work. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	label span {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 8px;
		height: 100%;
		min-height: 52px;
		padding: 6px 12px;
		border: 1px solid #999;
		color: #595959;
		font-weight: 600;
		line-height: 1.25;
		overflow-wrap: anywhere;
	}

	label img {
		flex: none;
		width: 28px;
		height: 28px;
		opacity: 0.45;
	}

	/* A thick frame as well as darker words, so it does not depend on colour. */
	input:checked + span {
		padding: 4px 10px;
		border: 3px solid #000;
		color: #000;
	}

	input:checked + span img {
		opacity: 1;
	}

	input:focus-visible + span {
		outline: 3px solid #000;
		outline-offset: 2px;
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

	@media (forced-colors: active) {
		img {
			forced-color-adjust: none;
			background: #fff;
		}
	}
</style>
