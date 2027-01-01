<!-- Symbols or traditional pieces, for the boards that have both. It shows nothing for the others. -->
<script lang="ts">
	import { words } from '#lib/text/index.ts';
	import { hasStyles, pickStyle, pieceStyle } from './style.svelte.ts';
	import type { BoardVariant } from './shapes.ts';

	let { variant }: { variant: BoardVariant } = $props();

	const t = $derived(words());
	const now = $derived(pieceStyle(variant));
</script>

{#if hasStyles(variant)}
	<fieldset>
		<legend>{t.board.style.title}</legend>
		<div>
			{#each ['symbols', 'traditional'] as const as style (style)}
				<label>
					<input type="radio" name="pieces" value={style} checked={now === style} onchange={() => pickStyle(variant, style)} />
					<span>{t.board.style[style]}</span>
				</label>
			{/each}
		</div>
	</fieldset>
{/if}

<style>
	fieldset {
		max-width: 480px;
		margin: 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-weight: 600;
	}

	div {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}

	label {
		position: relative;
		cursor: pointer;
	}

	/* The real radio button covers the box unseen, so taps, keys and screen readers all work. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	span {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		min-height: 48px;
		padding: 4px 8px;
		border: 1px solid #000;
		font-weight: 600;
		text-align: center;
	}

	input:checked + span {
		background: #000;
		color: #fff;
	}

	input:focus-visible + span {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	/* High contrast mode drops backgrounds, which would hide what is chosen. */
	@media (forced-colors: active) {
		input:checked + span {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
