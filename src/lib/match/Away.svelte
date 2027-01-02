<!-- The other player has lost connection. If the match is waiting for them, you may claim it after a while. -->
<script lang="ts">
	import { clockText } from '#lib/games/clock.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import { claimAfter } from './settings.ts';

	interface Props {
		text: MatchText;
		name: string;
		/** Null while they are connected. */
		since: number | null;
		time: number;
		/** It is their turn to do something, and no clock is going down. */
		waiting: boolean;
		/** A clock is going down, so it decides. */
		clock: boolean;
		onclaim: () => void;
	}
	let { text, name, since, time, waiting, clock, onclaim }: Props = $props();

	const left = $derived(since === null ? null : Math.max(0, since + claimAfter - time));
</script>

<!-- Always there, so that screen readers hear when something appears in it. The countdown is outside, or it would be read out every second. -->
<div class={{ away: left !== null }}>
	<p role="status"><strong>{left === null ? '' : text.away.lost(name)}</strong> {left !== null && clock ? text.away.clock : ''}</p>
	{#if left !== null && waiting}
		{#if left > 0}
			<p>{text.away.claimIn(clockText(left))}</p>
		{:else}
			<button type="button" class="action main" onclick={() => confirm(text.away.confirmClaim) && onclaim()}>{text.away.claim}</button>
		{/if}
	{/if}
</div>

<style>
	.away {
		margin: 16px 0;
		padding: 12px 16px;
		border: 3px solid #000;
	}

	p {
		margin: 0;
	}

	button {
		width: 100%;
		margin-top: 12px;
	}
</style>
