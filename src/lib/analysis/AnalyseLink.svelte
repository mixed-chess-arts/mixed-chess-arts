<!--
	Opens a finished game on the analysis board. Any page can use it with a game record. It brings its
	own words, so they load only once there is a game to look through.
-->
<script lang="ts">
	import type { GameRecord } from '#lib/games/record.ts';
	import { loadFeature } from '#lib/text/features.ts';
	import { lang, to } from '#lib/text/index.ts';
	import { writeLink } from './open.ts';

	/** Leave `label` out for "Look through this game". */
	let { record, label }: { record: GameRecord; label?: string } = $props();
</script>

{#snippet link(words: string)}
	<!-- A full load, because that page is sent with its own headers. See usesEngine in links.ts. -->
	<a class="action" href={to('/analysis') + writeLink(record)} data-sveltekit-reload>{words}</a>
{/snippet}

{#if label}
	{@render link(label)}
{:else}
	{#await loadFeature('analysis', lang()) then text}{@render link(text.analyse)}{/await}
{/if}
