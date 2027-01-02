<!-- Who won, entered by the host. -->
<script lang="ts">
	import type { NightText } from '#lib/text/night/en.ts';
	import type { Live } from './live.svelte.ts';
	import type { BoutView, HostView } from './protocol.ts';

	interface Props {
		text: NightText;
		live: Live<HostView>;
		bout: BoutView;
		name: (id: string) => string;
	}
	let { text, live, bout, name }: Props = $props();
	const enter = (winner: string | null) => live.ask({ type: 'result', bout: bout.id, winner });
</script>

<div class="actions">
	{#each bout.players as { id } (id)}<button type="button" class="action" onclick={() => enter(id)}>{text.won(name(id))}</button>{/each}
	<!-- The deciding game has to have a winner. -->
	{#if bout.kind !== 'decider'}<button type="button" class="action" onclick={() => enter(null)}>{text.draw}</button>{/if}
</div>

<style>
	.actions {
		gap: 8px;
		margin-top: 12px;
	}

	button {
		flex: 1 1 auto;
	}
</style>
