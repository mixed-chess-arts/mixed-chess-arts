<!-- A match on screen: the game being played, or the fight card with what to do now. For practice and for a match by link. -->
<script lang="ts">
	import { tick, type Snippet } from 'svelte';
	import type { Seat } from '#lib/challenge/protocol.ts';
	import type { VariantId } from '#lib/rules/types.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import Fight from './Fight.svelte';
	import FightCard from './FightCard.svelte';
	import { otherSeat } from './match.ts';
	import type { MatchView } from './protocol.ts';
	import { findGame, type Ring } from './ring.ts';
	import Stage from './Stage.svelte';

	interface Props {
		text: MatchText;
		shared: ChallengeText;
		reminders: Record<VariantId, string>;
		ring: Ring;
		view: MatchView;
		/** Against the computer. */
		computer?: { preparing: boolean; stuck: boolean; retry: () => void };
		notice?: Snippet;
		after?: Snippet;
	}
	let { text, shared, reminders, ring, view, computer, notice, after }: Props = $props();

	const found = $derived(ring.game ? findGame(view, ring.game) : undefined);
	/** The card names both players, so that a picture of it makes sense to anyone. In practice you have no name. */
	const who = (seat: Seat) => (computer && seat === view.you ? null : view.names[seat]);

	let box: HTMLElement;
	/** The button that was pressed goes away with its screen, so send the keyboard to the new heading. */
	const screen = $derived(found ? ring.game : `${view.match} ${view.stage} ${view.bout} ${view.banning} ${view.picked[view.you]}`);
	let last: string | undefined;
	$effect(() => {
		// Whatever the page opens on is not a change.
		if (last !== undefined && last !== screen) tick().then(() => box.querySelector<HTMLElement>('[tabindex="-1"]:is(h1, h2)')?.focus());
		last = screen;
	});
</script>

<div class="ring" bind:this={box}>
	{#if found && ring.sitting}
		<!-- A board can't change its size, so each game gets a new one. -->
		{#key ring.game}
			<Fight
				{text}
				{shared}
				{found}
				{computer}
				{notice}
				reminder={reminders[found.round.variant]}
				sitting={ring.sitting}
				you={found.bout.white === view.you ? 'white' : 'black'}
				names={{ you: view.names[view.you]!, them: view.names[otherSeat(view.you)]! }}
				ononward={() => ring.onward()}
			/>
		{/key}
	{:else}
		<FightCard {text} {view} {who}>
			{#key view.match}
				<Stage {text} {shared} {reminders} {view} {notice} {after} videos={!computer} time={computer ? undefined : ring.time} act={(wish) => ring.act(wish)} />
			{/key}
		</FightCard>
	{/if}
</div>

<style>
	/* :global reaches into the screens above, which share these. */
	.ring :global(:is(h1, h2):focus) {
		outline: none;
	}

	.ring :global(button) {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.ring :global(button[aria-pressed='true']) {
		background: #000;
		color: #fff;
	}

	.ring :global(button[aria-disabled='true']) {
		border-color: #999;
		background: #fff;
		color: #767676;
		cursor: default;
	}

	.ring :global(button:focus-visible) {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (forced-colors: active) {
		.ring :global(button[aria-pressed='true']) {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
