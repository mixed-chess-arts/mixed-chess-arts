<!-- Between games: who is next, and which side you take. Nothing starts until you tap. -->
<script lang="ts">
	import { boards, boardShape } from '#lib/board/boards.ts';
	import Diagram from '#lib/board/Diagram.svelte';
	import { boardPictures } from '#lib/board/shapes.ts';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import { janggiStart, type Side } from '#lib/rules/index.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import type { SurvivalText } from '#lib/text/survival/en.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { challenger, score, type Run } from './run.ts';

	interface Props {
		text: SurvivalText;
		run: Run;
		onplay: (side: Side, start?: string) => void;
		onstop: () => void;
	}

	let { text, run, onplay, onstop }: Props = $props();

	const t = $derived(words());
	const next = $derived(challenger(run));
	const variant = $derived(next.variant);
	const won = $derived(score(run));
	const pictures = $derived(Object.entries(boardPictures(variant, 'white', charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';'));

	/** Janggi: your own horses and elephants, as you see them from your side of the board. */
	const swaps = $state({ left: false, right: false });
	const unswapped = { a: false, i: false };
	/** Left is file a for White, and file i for Black, who sees the board from the other end. */
	const startFor = (side: Side) =>
		side === 'white'
			? janggiStart({ white: { a: swaps.left, i: swaps.right }, black: unswapped })
			: janggiStart({ white: unswapped, black: { a: swaps.right, i: swaps.left } });
	const position = $derived(variant === 'janggi' ? startFor('white').split(' ')[0] : boards[variant].start);

	const play = (side: Side) => onplay(side, variant === 'janggi' ? startFor(side) : undefined);

	function stop() {
		if (confirm(text.confirmStop)) onstop();
	}
</script>

<div class="next">
	<div class="words">
		<h1 tabindex="-1">{text.round(number(run.bouts.length + 1))}</h1>
		<p class="so-far">{text.beaten(won, number(won))}</p>
		<p class="who">{text.next}<strong>{text.challengers[next.step - 1]}</strong></p>
		<h2 class="with-symbol"><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</h2>
		<p>{text.reminders[variant]}</p>
		<a href={to(`/${variant}`)}>{t.rules[variant].how}</a>

		{#if variant === 'janggi'}
			<fieldset>
				<legend>{t.play.setup}</legend>
				<div class="actions">
					{#each ['left', 'right'] as const as end (end)}
						<button type="button" class="action" aria-pressed={swaps[end]} onclick={() => (swaps[end] = !swaps[end])}>{t.play.swap(null, end)}</button>
					{/each}
				</div>
			</fieldset>
		{/if}

		<p class="side" id="side">{text.side}</p>
		<div class="actions" role="group" aria-labelledby="side">
			<button type="button" class="action main" onclick={() => play('white')}>{t.play.playAs('white')}</button>
			<button type="button" class="action main" onclick={() => play('black')}>{t.play.playAs('black')}</button>
		</div>
		<button type="button" class="stop" onclick={stop}>{text.stop}</button>
	</div>
	<!-- Decoration: the start of the game to come, with any swap you have chosen. -->
	<div class="board" style="{pictures};{boardShape(boards[variant])}"><Diagram {variant} fen={position} /></div>
</div>

<style>
	p {
		max-width: 34em;
		margin: 8px 0 0;
	}

	.who {
		margin-top: 24px;
	}

	.who strong {
		display: block;
		font-size: 30px;
		font-stretch: 116%;
		line-height: 1.15;
	}

	h2 {
		margin-top: 20px;
		font-size: 24px;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	fieldset {
		margin: 16px 0 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-weight: 600;
	}

	.side {
		margin: 20px 0 8px;
		font-weight: 600;
	}

	.actions {
		max-width: 480px;
	}

	.action {
		flex: 1 1 auto;
	}

	.action[aria-pressed='true'] {
		background: #000;
		color: #fff;
	}

	.stop {
		min-height: 44px;
		margin-top: 12px;
		padding: 0;
		border: 0;
		background: none;
		text-decoration: underline;
		text-underline-offset: 5px;
	}

	.board {
		max-width: 320px;
		margin: 32px auto 0;
	}

	@media (min-width: 860px) {
		.next {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(320px, 440px);
			gap: 72px;
		}

		.board {
			width: 100%;
			max-width: none;
			margin: 0;
		}
	}

	@media (forced-colors: active) {
		.action[aria-pressed='true'] {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
