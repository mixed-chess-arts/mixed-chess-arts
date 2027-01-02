<!-- One game of a match, on the shared game screen. It does not know who is on the other side. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import { clockText } from '#lib/games/clock.ts';
	import GameScreen from '#lib/play/GameScreen.svelte';
	import type { Side } from '#lib/rules/types.ts';
	import { otherSide } from '#lib/rules/types.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import type { BoutView, RoundView } from './protocol.ts';
	import type { Sitting } from './ring.ts';

	interface Props {
		text: MatchText;
		/** Words for a game against someone else, which a match shares. */
		shared: ChallengeText;
		/** One line of rules for this variant. */
		reminder: string;
		sitting: Sitting;
		found: { round: RoundView; number: number; bout: BoutView };
		you: Side;
		/** Your name and theirs. */
		names: { you: string; them: string };
		/** The engine: what it is doing, if the other player is the computer. */
		computer?: { preparing: boolean; stuck: boolean; retry: () => void };
		/** When the other player has gone. */
		notice?: Snippet;
		ononward: () => void;
	}
	let { text, shared, reminder, sitting, found, you, names, computer, notice, ononward }: Props = $props();

	const t = $derived(words());
	const { variant } = $derived(found.round);
	const { kind } = $derived(found.bout);
	const view = $derived(sitting.view);
	const result = $derived(view?.result ?? null);
	let statusBox: HTMLElement | undefined = $state.raw();

	const turn = $derived(view?.choosing ?? sitting.now?.turn);
	const pass = $derived(result ? undefined : sitting.now?.moves.find((move) => move.kind === 'pass'));

	const headline = $derived.by(() => {
		if (!view || !sitting.now) return undefined;
		if (result?.winner) return result.winner === you ? t.play.youWin : t.play.youLose;
		if (result) return kind === 'last' ? text.game.drawCounts('black') : undefined;
		if (!sitting.online) return shared.offline;
		if (computer?.stuck) return t.play.stuck;
		if (view.choosing) return view.choosing === you ? shared.setup.yours : shared.setup.theirs;
		if (turn === you) return t.play.yourMove;
		if (!computer) return text.game.theirMove(names.them);
		return computer.preparing ? t.play.preparing : t.play.thinking(sitting.now.turn);
	});

	/** Left and right as you see them, and Black sees the board from the other end. */
	const ends = $derived(you === 'white' ? (['a', 'i'] as const) : (['i', 'a'] as const));

	// These buttons go away once pressed, so put the keyboard somewhere useful first.
	const andThen = (what: () => void) => () => {
		statusBox?.focus();
		what();
	};
	function resign() {
		if (confirm(text.game.confirmResign)) andThen(() => sitting.resign())();
	}
</script>

{#snippet clock(side: Side, name: string)}
	<div class={['clock', { turn: turn === side && !result }]}>
		<span translate="no">{name}</span>
		<!-- Not read out as it changes. Someone using a screen reader can still go to it. -->
		{#if sitting.left}<strong role="timer" aria-label={`${name}, ${shared.sides[side]}`}>{clockText(sitting.left[side])}</strong>{/if}
	</div>
{/snippet}

<GameScreen {variant} now={sitting.now} {result} orientation={you} {headline} quiet={computer?.preparing} bind:statusBox onmove={(uci) => sitting.play(uci)}>
	{#snippet intro()}
		<h1 class="with-symbol" tabindex="-1"><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</h1>
		<p>{found.round.pickedBy ? text.round(number(found.number)) : text.tie}{#if kind === 'replay'}<span aria-hidden="true">{' · '}</span>{text.game.replay}{/if}<br />{shared.invite.youPlay(you)}</p>
		{#if kind === 'last'}<p><strong>{text.game.last}</strong></p>{/if}
		<div class="clocks">
			{@render clock(otherSide(you), names.them)}
			{@render clock(you, names.you)}
		</div>
	{/snippet}

	{#snippet actions()}
		{#if !result}{@render notice?.()}{/if}
		{#if result}
			<div class="actions"><button type="button" class="action main" onclick={ononward}>{text.game.onward}</button></div>
		{:else}
			{#if view?.choosing === you}
				<fieldset>
					<legend>{shared.setup.swap}</legend>
					<div class="actions">
						{#each ends as end, index (end)}
							<button type="button" class="action" aria-pressed={sitting.swaps[end]} onclick={() => sitting.swap(end)}>{index ? shared.setup.right : shared.setup.left}</button>
						{/each}
						<button type="button" class="action main" onclick={andThen(() => sitting.ready())}>{shared.setup.ready}</button>
					</div>
				</fieldset>
			{/if}
			<div class="actions">
				{#if computer?.stuck}<button type="button" class="action main" onclick={andThen(computer.retry)}>{t.play.retry}</button>{/if}
				{#if variant === 'janggi' && !view?.choosing}
					<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
					<button type="button" class="action" aria-disabled={!pass} onclick={() => pass && sitting.play(pass.uci)}>{t.play.pass}</button>
				{/if}
				<button type="button" class="action" aria-disabled={!sitting.now} onclick={() => sitting.now && resign()}>{shared.resign}</button>
			</div>
		{/if}
	{/snippet}

	<p class="reminder">{reminder}</p>
	<p><a href={to(`/${variant}`)} target="_blank">{t.rules[variant].how}</a></p>
	<div class="style"><StyleSwitch {variant} /></div>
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

	.clock {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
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
		line-height: 1.3;
		overflow-wrap: anywhere;
	}

	.clock strong {
		font-size: 22px;
		font-variant-numeric: tabular-nums;
		line-height: 1.3;
	}

	.reminder {
		margin-top: 20px;
	}

	.style:not(:empty) {
		margin-top: 12px;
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

	.action {
		flex: 1 1 auto;
	}
</style>
