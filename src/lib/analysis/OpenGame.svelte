<!-- Ways to open something else: an empty board in any variant, or something pasted. -->
<script lang="ts">
	import type { VariantId } from '#lib/rules/index.ts';
	import type { AnalysisText } from '#lib/text/analysis/en.ts';
	import { words } from '#lib/text/index.ts';
	import { playable } from '#lib/variants/playable.ts';

	const t = $derived(words());
	interface Props {
		text: AnalysisText;
		variant: VariantId;
		/** Why the last thing pasted could not be opened. */
		problem: string;
		onempty: (variant: VariantId) => void;
		/** Returns false if it could not be opened. */
		onpaste: (pasted: string) => boolean;
	}

	let { text, variant, problem, onempty, onpaste }: Props = $props();
	let pasted = $state('');
	const id = $props.id();

	function open() {
		if (onpaste(pasted)) pasted = '';
	}
</script>

<section>
	<h2>{text.open.title}</h2>
	<div role="group" aria-labelledby="{id}-variants">
		<p class="label" id="{id}-variants">{text.open.variant}</p>
		<div class="variants">
			{#each playable as each (each)}
				<button type="button" aria-pressed={each === variant} onclick={() => onempty(each)}>{t.variants[each]}</button>
			{/each}
		</div>
	</div>
	<label class="label" for="{id}-paste">{text.open.paste}</label>
	<textarea id="{id}-paste" rows="5" bind:value={pasted} aria-describedby="{id}-note" spellcheck="false" autocapitalize="off"></textarea>
	<p class="note" id="{id}-note">{text.open.pasteNote(t.variants[variant])}</p>
	<!-- Always here, so a screen reader notices when words arrive. -->
	<p class={{ problem }} role="alert">{problem}</p>
	<button type="button" class="main" onclick={open}>{text.open.button}</button>
</section>

<style>
	section {
		margin-top: 28px;
	}

	h2 {
		font-size: 20px;
	}

	.label {
		display: block;
		margin: 12px 0 8px;
		font-weight: 600;
	}

	.variants {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
		gap: 8px;
	}

	button {
		min-height: 52px;
		padding: 4px 14px;
		border: 1px solid #000;
		background: #fff;
		color: #000;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button[aria-pressed='true'],
	.main {
		background: #000;
		color: #fff;
	}

	.main {
		width: 100%;
	}

	textarea {
		box-sizing: border-box;
		width: 100%;
		padding: 12px;
		border: 1px solid #000;
		border-radius: 0;
		background: #fff;
		color: #000;
		font: inherit;
		resize: vertical;
	}

	.note {
		margin: 4px 0 8px;
		font-size: 15px;
	}

	.problem {
		margin: 8px 0;
		padding: 10px 14px;
		border: 3px solid #000;
		overflow-wrap: anywhere;
	}

	:is(button, textarea):focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (forced-colors: active) {
		button[aria-pressed='true'] {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
