<!-- The home page's board: a position the visitor can win in a move or two, then a game they may not know. -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Board from '#lib/board/Board.svelte';
	import Diagram from '#lib/board/Diagram.svelte';
	import Hand from '#lib/board/Hand.svelte';
	import { boards, boardShape } from '#lib/board/boards.ts';
	import { boardPictures } from '#lib/board/shapes.ts';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import { Attempt } from '#lib/puzzles/attempt.svelte.ts';
	import { openings } from '#lib/puzzles/openings.ts';
	import { loadRules } from '#lib/rules/index.ts';
	import { handsIn } from '#lib/rules/position.ts';
	import { lang, to, words } from '#lib/text/index.ts';
	import { pieceName } from '#lib/text/pieces.ts';
	import { firstGame } from '#lib/variants/first.ts';

	interface Props {
		/** The heading. The line that says what to do comes after it. */
		title: Snippet;
		extra: Snippet;
	}

	let { title, extra }: Props = $props();

	const t = $derived(words());
	/** What the browser asks for. The page is built without knowing it. */
	let wanted: readonly string[] = $state.raw([]);
	const { first: variant, next } = $derived(firstGame(lang(), wanted));
	const opening = $derived(openings[variant]);
	const moves = $derived((opening.solution.length + 1) / 2);
	const hands = $derived(handsIn(opening.position));

	let attempt: Attempt | undefined = $state.raw();
	let failed = $state(false);
	let statusBox: HTMLElement;
	let closed = false;

	const pictures = $derived(Object.entries(boardPictures(variant, 'white', charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';'));

	onMount(() => {
		wanted = navigator.languages;
		load();
		return () => {
			closed = true;
			attempt?.dispose();
		};
	});

	async function load() {
		failed = false;
		try {
			const rules = await loadRules();
			if (!closed) attempt = new Attempt(t, rules, opening);
		} catch (error) {
			console.error(error);
			failed = true;
		}
	}

	/** The button that was pressed goes away, so put the keyboard somewhere useful first. */
	function again() {
		statusBox.focus();
		if (failed) load();
		else attempt?.restart();
	}

	const won = $derived(attempt?.phase === 'solved');
	const done = $derived(won || attempt?.phase === 'shown');
	const locked = $derived(attempt?.phase !== 'solving');
	const say = $derived.by(() => {
		if (failed) return t.play.failed;
		if (!attempt) return t.play.loading;
		const { solver, message, hint } = attempt;
		switch (message) {
			case 'watch':
				return t.puzzle.watch(solver);
			case 'start':
				return t.puzzle.start(solver);
			case 'wrong':
				return t.home.wrong;
			case 'right':
				return t.puzzle.right;
			case 'next':
				return t.puzzle.next(solver);
			case 'hint':
				return hint ? t.puzzle.hinted(pieceName(t, variant, hint.piece), hint.square) : '';
			case 'showing':
				return t.puzzle.showing;
			case 'solved':
				return t.play.youWin;
			case 'shown':
				return t.home.shown;
		}
	});
</script>

<div class="table" style="{boardShape(boards[variant])};--hands:{boards[variant].hands ? 112 : 0}px">
	<div class="intro">
		{@render title()}
		<p>{variant === 'atomic' ? t.home.hint : t.home.mateHint(t.variants[variant], moves, variant)}</p>
	</div>

	<div class="board">
		{#if attempt}
			<Board
				{variant}
				fen={attempt.now.fen}
				turn={attempt.now.turn}
				moves={attempt.now.moves}
				check={attempt.now.check}
				lastMove={attempt.now.lastMove}
				blast={attempt.now.blast}
				over={done}
				ring={attempt.hint?.square ?? undefined}
				onmove={(uci) => attempt?.play(uci)}
			/>
		{:else}
			<!-- The same position, shown until ffish has loaded. -->
			<div style={pictures}>
				{#if boards[variant].hands}<Hand {variant} side="black" letters={hands.black} />{/if}
				<Diagram {variant} fen={opening.position.replace(/\[.*\]/, '[]')} />
				{#if boards[variant].hands}<Hand {variant} side="white" letters={hands.white} />{/if}
			</div>
		{/if}
	</div>

	<div class="panel">
		<p class={['status', { done }]} role="status" tabindex="-1" bind:this={statusBox}>
			{#key attempt?.now}<span class="sr-only">{attempt?.now.news}</span>{/key}
			<strong>{say}</strong>
			{#if done}<span>{t.home.pitch}</span>{/if}
		</p>
		<div class="actions">
			{#if failed}
				<button type="button" class="action main" onclick={again}>{t.play.retry}</button>
			{:else if done}
				<!-- Play pages need a full load, so that they arrive with the engine's headers. -->
				<a class="action main" href={to(`/play/${next}`)} data-sveltekit-reload>{t.rules[next].play}</a>
				<button type="button" class="action" onclick={again}>{t.puzzle.again}</button>
			{:else}
				<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
				<button type="button" class="action main" aria-disabled={locked || !!attempt?.hint} onclick={() => attempt?.askHint()}>{t.puzzle.hint}</button>
				<button type="button" class="action" aria-disabled={locked} onclick={() => attempt?.showAnswer()}>{t.puzzle.answer}</button>
			{/if}
			<a class="action" href={to(`/play/${variant}`)} data-sveltekit-reload>{t.home.full}</a>
		</div>
		<div class="style"><StyleSwitch {variant} /></div>
		<div class="extra">
			<a class="how" href={to(`/${variant}`)}>{t.rules[variant].how}</a>
			{@render extra()}
		</div>
	</div>
</div>

<style>
	/* Laid out like Table.svelte. Phone first: words, board edge to edge, then status and buttons. */
	.table {
		display: grid;
		grid-template-areas: 'intro' 'board' 'panel';
		overflow-x: clip;
	}

	.intro {
		grid-area: intro;
		padding: 12px 16px;
	}

	.intro p {
		max-width: 32em;
		margin: 10px 0 0;
		line-height: 1.4;
	}

	.board {
		grid-area: board;
		width: 100%;
		max-width: min(640px, max(320px, (100vh - 16px - var(--hands)) * var(--cols) / var(--rows)));
		margin: 0 auto;
	}

	.panel {
		grid-area: panel;
		padding: 12px 16px 32px;
	}

	.status {
		box-sizing: border-box;
		min-height: 52px;
		margin: 0 0 12px;
		padding: 12px 16px;
		border: 1px solid #000;
	}

	.status.done {
		border-width: 3px;
		padding: 10px 14px;
	}

	.status.done strong {
		display: block;
		font-size: 22px;
		line-height: 1.3;
	}

	.action {
		flex: 1 1 auto;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button[aria-disabled='true'] {
		border-color: #999;
		background: #fff;
		color: #767676;
		cursor: default;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	.style:not(:empty) {
		margin-top: 20px;
	}

	.extra {
		margin-top: 20px;
	}

	.how {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	@media (min-width: 860px) {
		.table {
			box-sizing: border-box;
			max-width: 1360px;
			margin: 0 auto;
			grid-template: 'intro board' auto 'panel board' 1fr / minmax(0, 1fr) max(320px, min(600px, 50vw - 76px, (100vh - 160px - var(--hands)) * var(--cols) / var(--rows)));
			column-gap: 72px;
			padding: 56px 40px 72px;
		}

		.intro {
			padding: 0 0 28px;
		}

		.intro p {
			margin-top: 24px;
			font-size: 20px;
			line-height: 1.5;
		}

		.panel {
			padding: 0;
			max-width: 480px;
		}
	}
</style>
