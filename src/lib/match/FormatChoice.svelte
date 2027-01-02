<!-- A normal match or a championship, with one line saying what the chosen one is. -->
<script lang="ts">
	import Choices from '#lib/site/Choices.svelte';
	import type { MatchText } from '#lib/text/match/en.ts';
	import { formatIds, type Format } from './settings.ts';

	// $bindable lets the parent write `bind:value`, so a choice here changes its variable.
	let { text, value = $bindable() }: { text: MatchText; value: Format } = $props();
</script>

<Choices title={text.formats.title} name="format" columns={2} options={formatIds.map((id) => ({ value: id, label: text.formats[id].name }))} bind:value />
<p>{text.formats[value].note}</p>

<style>
	p {
		margin: 12px 0 0;
	}
</style>
