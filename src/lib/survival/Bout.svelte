<!-- One game of a run, on the shared game screen, with your time above the board. -->
<script lang="ts">
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import AfterGame from '#lib/seven/AfterGame.svelte';
	import { clockText } from '#lib/games/clock.ts';
	import GameScreen from '#lib/play/GameScreen.svelte';
	import { number, to, words } from '#lib/text/index.ts';
	import type { SurvivalText } from '#lib/text/survival/en.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import type { Survival } from './survival.svelte.ts';

	let { text, survival }: { text: SurvivalText; survival: Survival } = $props();

	const t = $derived(words());
	const table = $derived(survival.table!);
	const { variant, now, result, side } = $derived(table);
	let statusBox: HTMLElement | undefined = $state.raw();

	const low = $derived(survival.left !== null && survival.left <= 30_000 && !result);
	const pass = $derived(result ? undefined : now?.moves.find((move) => move.kind === 'pass'));
	const won = $derived(!!result && result.winner === side);

	const headline = $derived.by(() => {
		if (survival.failed) return t.play.failed;
		if (!now) return undefined;
		if (result) return won ? t.play.youWin : result.winner ? text.lost : text.drawn;
		if (survival.stuck) return t.play.stuck;
		if (now.turn === side) return t.play.yourMove;
		return survival.preparing ? t.play.preparing : t.play.thinking(now.turn);
	});

	/** These buttons go away once pressed, so put the keyboard somewhere useful first. */
	function retry() {
		statusBox?.focus();
		survival.retry();
	}

	function resign() {
		if (!confirm(text.confirmResign)) return;
		statusBox?.focus();
		survival.resign();
	}
</script>

<GameScreen {variant} {now} {result} orientation={side} {headline} quiet={survival.preparing} bind:statusBox onmove={(uci) => survival.move(uci)}>
	{#snippet intro()}
		<div class="top">
			<div>
				<h1 class="with-symbol" tabindex="-1"><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</h1>
				<p>{text.round(number(table.round))}<br />{text.challengers[table.step - 1]}</p>
			</div>
			{#if survival.left !== null}
				<p class={['clock', { low }]} role="timer"><span>{text.time}</span><strong>{clockText(survival.left)}</strong></p>
			{/if}
		</div>
		<p class="sr-only" aria-live="assertive">{low ? text.halfMinute : ''}</p>
	{/snippet}
	{#snippet actions()}
		<div class="actions">
			{#if survival.failed || survival.stuck}
				<button type="button" class="action main" onclick={retry}>{t.play.retry}</button>
			{/if}
			{#if result}
				<button type="button" class="action main" onclick={() => survival.onward()}>{survival.run?.ended ? text.seeResult : text.onward}</button>
			{:else}
				{#if variant === 'janggi'}
					<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
					<button type="button" class="action" aria-disabled={!pass} onclick={() => pass && survival.move(pass.uci)}>{t.play.pass}</button>
				{/if}
				<button type="button" class="action" aria-disabled={!now} onclick={() => now && resign()}>{text.resign}</button>
			{/if}
		</div>
		<AfterGame shown={!!result} />
	{/snippet}
	<p class="reminder">{text.reminders[variant]}</p>
	<a href={to(`/${variant}`)} target="_blank">{t.rules[variant].how}</a>
	<div class="style"><StyleSwitch {variant} /></div>
</GameScreen>

<style>
	.top {
		display: flex;
		justify-content: space-between;
		align-items: flex-start;
		gap: 16px;
	}

	/* As wide as the panel below it. */
	@media (min-width: 860px) {
		.top {
			max-width: 480px;
		}
	}

	h1 {
		font-size: clamp(24px, 4vw, 48px);
		letter-spacing: -0.02em;
	}

	.top p {
		margin: 4px 0 0;
		line-height: 1.3;
	}

	.top .clock {
		flex: none;
		min-width: 84px;
		margin: 0;
		padding: 6px 12px;
		border: 1px solid #000;
		text-align: right;
	}

	.clock span {
		display: block;
		font-size: 14px;
	}

	.clock strong {
		font-size: 28px;
		font-variant-numeric: tabular-nums;
		line-height: 1.1;
	}

	.clock.low {
		background: #000;
		color: #fff;
	}

	.action {
		flex: 1 1 auto;
	}

	.reminder {
		margin: 20px 0 0;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	.style:not(:empty) {
		margin-top: 12px;
	}
</style>
