<!-- Picks a variant, with its one-line rule and its video beside it. -->
<script lang="ts">
	import Choices from '#lib/site/Choices.svelte';
	import Video from '#lib/site/Video.svelte';
	import type { NightText } from '#lib/text/night/en.ts';
	import { lang, to, words } from '#lib/text/index.ts';
	import { playable, type PlayableVariant } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { videoFor } from '#lib/variants/videos.ts';
	import type { VariantId } from '#lib/rules/types.ts';

	interface Props {
		text: NightText;
		/** Chosen to begin with. */
		first: VariantId;
		onpick: (variant: VariantId) => void;
	}
	let { text, first, onpick }: Props = $props();
	const t = $derived(words());

	// Only how it begins. After that it is theirs to change.
	// svelte-ignore state_referenced_locally
	let variant: PlayableVariant = $state(first);
	const rules = $derived(t.rules[variant]);
</script>

<div class="pick">
	<div>
		<Choices title={text.you.pick} name="variant" columns={2} options={playable.map((value) => ({ value, label: t.variants[value], picture: symbols[value] }))} bind:value={variant} />
		<p>{rules.intro}</p>
		<button type="button" class="action main" onclick={() => onpick(variant)}>{text.you.play(t.variants[variant])}</button>
	</div>
	<div>
		<!-- A new player for each variant, so the old video stops. -->
		{#key variant}<Video {...videoFor(variant, lang())} title={rules.video ?? rules.how} />{/key}
		<p><a href={to(`/${variant}`)} target="_blank">{rules.how}</a></p>
	</div>
</div>

<style>
	.pick {
		display: grid;
		gap: 24px;
	}

	button {
		width: 100%;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	@media (min-width: 860px) {
		.pick {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 48px;
		}
	}
</style>
