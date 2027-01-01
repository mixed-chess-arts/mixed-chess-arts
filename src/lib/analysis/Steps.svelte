<!-- First, back, forward and last. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { AnalysisText } from '#lib/text/analysis/en.ts';

	interface Props {
		text: AnalysisText;
		at: number;
		last: number;
		ongo: (at: number) => void;
		/** More buttons in the same row. */
		children?: Snippet;
	}

	let { text, at, last, ongo, children }: Props = $props();

	const steps = $derived([
		{ label: text.steps.first, to: 0, picture: 'M7 5v14M18 5 9 12l9 7Z' },
		{ label: text.steps.back, to: at - 1, picture: 'M16 5 7 12l9 7Z' },
		{ label: text.steps.forward, to: at + 1, picture: 'M8 5l9 7-9 7Z' },
		{ label: text.steps.last, to: last, picture: 'M17 5v14M6 5l9 7-9 7Z' }
	]);
	const useful = (to: number) => to >= 0 && to <= last && to !== at;
</script>

<div class="steps">
	{#each steps as { label, to, picture } (label)}
		<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
		<button type="button" aria-label={label} title={label} aria-disabled={!useful(to)} onclick={() => useful(to) && ongo(to)}>
			<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d={picture} /></svg>
		</button>
	{/each}
	{@render children?.()}
</div>

<style>
	.steps {
		display: flex;
		flex: 1;
		gap: 8px;
	}

	button {
		flex: 1;
		display: grid;
		place-items: center;
		min-width: 44px;
		min-height: 52px;
		padding: 0;
		border: 1px solid #000;
		background: #fff;
		color: #000;
		cursor: pointer;
	}

	button[aria-disabled='true'] {
		border-color: #999;
		color: #767676;
		cursor: default;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	path {
		fill: currentColor;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linejoin: round;
	}
</style>
