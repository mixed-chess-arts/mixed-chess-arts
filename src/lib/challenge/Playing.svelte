<!-- The game itself, once both people are there. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import AnalyseLink from '#lib/analysis/AnalyseLink.svelte';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import { clockText } from '#lib/games/clock.ts';
	import type { GameRecord } from '#lib/games/record.ts';
	import GameScreen from '#lib/play/GameScreen.svelte';
	import type { Side, VariantId } from '#lib/rules/index.ts';
	import { otherSide } from '#lib/rules/types.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { to, words } from '#lib/text/index.ts';
	import { playable } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import type { View } from './protocol.ts';
	import type { Seat } from './seat.svelte.ts';

	interface Props {
		text: ChallengeText;
		seat: Seat;
		view: View;
		/** The time each side has, in words. */
		timeName: string;
		/** Shown once it is over. A game in a night or a match has no rematch, so it says what comes next here. */
		after?: Snippet;
	}
	let { text, seat, view, timeName, after }: Props = $props();

	const t = $derived(words());

	let statusBox: HTMLElement | undefined = $state.raw();
	let picking = $state(false);

	const turn = $derived(view.choosing ?? seat.now?.turn);
	const pass = $derived(seat.now?.moves.find((move) => move.kind === 'pass'));
	const { offer } = $derived(view);
	const offeredName = $derived(offer ? t.variants[offer.variant] : '');
	const others = $derived(playable.filter((variant) => variant !== view.variant));

	const headline = $derived.by(() => {
		if (view.result?.winner) return view.result.winner === view.you ? t.play.youWin : t.play.youLose;
		if (view.result) return undefined;
		if (!seat.online) return text.offline;
		if (view.choosing) return view.choosing === view.you ? text.setup.yours : text.setup.theirs;
		return turn === view.you ? t.play.yourMove : text.theirMove;
	});

	/** The finished game, for the analysis board. Until there is a result, looking at it there would be cheating. */
	const finished = $derived.by((): GameRecord | null => {
		const { variant, start, moves, result } = view;
		const person = { kind: 'person' } as const;
		return result && { variant, ...(start && { start }), moves, result, players: { white: person, black: person }, from: view.event ?? 'challenge' };
	});

	/** Left and right as you see them, and Black sees the board from the other end. */
	const ends = $derived(view.you === 'white' ? (['a', 'i'] as const) : (['i', 'a'] as const));

	// These buttons go away once pressed, so put the keyboard somewhere useful first.
	function ready() {
		statusBox?.focus();
		seat.ready();
	}

	function resign() {
		if (!confirm(text.confirmResign)) return;
		statusBox?.focus();
		seat.resign();
	}

	function again(variant: VariantId) {
		statusBox?.focus();
		picking = false;
		seat.again(variant);
	}
</script>

{#snippet clock(side: Side, name: string)}
	<div class={['clock', { turn: turn === side && !view.result }]}>
		<span>{name}</span>
		<!-- Not read out as it changes. Someone using a screen reader can still go to it. -->
		{#if seat.left}<strong role="timer" aria-label={`${name}, ${text.sides[side]}`}>{clockText(seat.left[side])}</strong>{/if}
	</div>
{/snippet}

<GameScreen variant={view.variant} now={seat.now} result={view.result} orientation={view.you} {headline} bind:statusBox onmove={(uci) => seat.play(uci)}>
	{#snippet intro()}
		<h1 class="with-symbol"><img src={symbols[view.variant]} alt="" width="100" height="100" />{t.variants[view.variant]}</h1>
		<p>{text.invite.youPlay(view.you)} {timeName}.</p>
		<div class="clocks">
			{@render clock(otherSide(view.you), view.names?.[otherSide(view.you)] || text.opponent)}
			{@render clock(view.you, view.names?.[view.you] || text.you)}
		</div>
	{/snippet}

	{#snippet actions()}
		<div aria-live="polite">
			{#if !view.connected}
				<p class="lost"><strong>{text.lost}</strong> {view.result ? '' : view.clock?.running ? text.lostClock : text.lostNoClock}</p>
			{/if}
			{#if offer}
				<p class="offer">{offer.by === 'them' ? text.again.offered(offeredName, otherSide(view.you)) : text.again.asked(offeredName)}</p>
			{/if}
		</div>

		{#if view.result}
			{@render after?.()}
			{#if !view.event}<div class="actions">
				{#if offer?.by === 'them'}
					<button type="button" class="action main" onclick={() => again(offer.variant)}>{text.again.accept}</button>
				{/if}
				{#if offer?.variant !== view.variant}
					<button type="button" class={['action', { main: !offer }]} onclick={() => again(view.variant)}>{text.again.rematch}</button>
				{/if}
				<button type="button" class="action" aria-expanded={picking} onclick={() => (picking = !picking)}>{text.again.different}</button>
			</div>{/if}
			{#if picking}
				<div class="actions variants">
					{#each others as variant (variant)}
						<button type="button" class="action" onclick={() => again(variant)}><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</button>
					{/each}
				</div>
			{/if}
			{#if finished}<p class="analyse"><AnalyseLink record={finished} /></p>{/if}
		{:else}
			{#if view.choosing === view.you}
				<fieldset>
					<legend>{text.setup.swap}</legend>
					<div class="actions">
						{#each ends as end, index (end)}
							<button type="button" class="action" aria-pressed={seat.swaps[end]} onclick={() => seat.swap(end)}>{index ? text.setup.right : text.setup.left}</button>
						{/each}
						<button type="button" class="action main" onclick={ready}>{text.setup.ready}</button>
					</div>
				</fieldset>
			{/if}
			<div class="actions">
				{#if view.variant === 'janggi' && !view.choosing}
					<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
					<button type="button" class="action" aria-disabled={!pass} onclick={() => pass && seat.play(pass.uci)}>{t.play.pass}</button>
				{/if}
				<button type="button" class="action" onclick={resign}>{text.resign}</button>
			</div>
		{/if}
	{/snippet}

	<div class="style"><StyleSwitch variant={view.variant} /></div>
	<p><a href={to(`/${view.variant}`)} target="_blank">{t.rules[view.variant].how}</a></p>
</GameScreen>

<style>
	h1 {
		font-size: clamp(28px, 4vw, 56px);
		letter-spacing: -0.02em;
	}

	p {
		margin: 8px 0 0;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	.clocks {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
		margin-top: 12px;
	}

	/* On a phone the name goes above the time, because "Opponent" does not fit beside it. */
	.clock {
		display: flex;
		flex-direction: column;
		min-width: 0;
		padding: 7px 11px;
		border: 1px solid #999;
	}

	/* A thicker line, not only a darker one. The status below the board says whose turn it is too. */
	.clock.turn {
		padding: 5px 9px;
		border: 3px solid #000;
	}

	.clock span {
		min-width: 0;
		overflow-wrap: anywhere;
	}

	.clock strong {
		font-size: 22px;
		font-variant-numeric: tabular-nums;
		line-height: 1.3;
	}

	@media (min-width: 860px) {
		.clock {
			flex-direction: row;
			align-items: center;
			justify-content: space-between;
			gap: 8px;
		}
	}

	.lost,
	.offer {
		margin: 0 0 12px;
	}

	.analyse {
		margin-top: 12px;
	}

	.style:not(:empty) {
		margin-top: 20px;
	}

	fieldset {
		margin: 0 0 12px;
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
		grid-template-columns: 1fr 1fr;
		margin-top: 8px;
	}

	.variants button {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-width: 0;
		padding: 6px 8px;
		line-height: 1.2;
		overflow-wrap: anywhere;
	}

	.variants img {
		flex: none;
		width: 24px;
		height: 24px;
	}

	button {
		flex: 1 1 auto;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button[aria-pressed='true'] {
		background: #000;
		color: #fff;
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

	@media (forced-colors: active) {
		button[aria-pressed='true'] {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
