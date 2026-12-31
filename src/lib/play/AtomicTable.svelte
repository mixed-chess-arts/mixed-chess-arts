<!-- An atomic game with its status and buttons, for two people or against the simple opponent. -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Board from '#lib/board/Board.svelte';
	import Diagram from '#lib/board/Diagram.svelte';
	import { boardPictures } from '#lib/board/shapes.ts';
	import { loadRules, type Side } from '#lib/rules/index.ts';
	import { en } from '#lib/text/en.ts';
	import { Match } from './match.svelte.ts';

	interface Props {
		/** Play Black with the simple opponent. Otherwise two people share the screen. */
		computer?: boolean;
		// A snippet is a piece of markup passed in by the parent, like a render prop.
		intro: Snippet;
		extra?: Snippet;
	}

	let { computer = false, intro, extra }: Props = $props();

	let match: Match | undefined = $state.raw();
	let failed = $state(false);
	let orientation: Side = $state('white');
	let closed = false;

	/** Shown until ffish has loaded, so the page never has a hole in it. */
	const start = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR';
	const pictures = Object.entries(boardPictures('atomic')).map(([name, value]) => `${name}:${value}`).join(';');

	// The page is built ahead of time, but ffish only runs in the browser. onMount is browser-only.
	onMount(() => {
		load();
		return () => {
			closed = true;
			match?.dispose();
		};
	});

	async function load() {
		failed = false;
		try {
			const rules = await loadRules();
			if (!closed) match = new Match(rules, 'atomic', computer ? 'black' : undefined);
		} catch (error) {
			console.error(error);
			failed = true;
		}
	}

	function newGame() {
		if (!match) return;
		if (match.now.lastMove && !match.now.status.over && !confirm(en.play.confirmNewGame)) return;
		match.restart();
	}

	const headline = $derived.by(() => {
		if (failed) return en.play.failed;
		if (!match) return en.play.loading;
		const { status } = match.now;
		if (!status.over) {
			if (!computer) return en.play.toMove(status.turn);
			return status.turn === match.computer ? en.play.thinking : en.play.yourMove;
		}
		if (!status.winner) return en.play.draw;
		if (!computer) return en.play.wins(status.winner);
		return status.winner === match.computer ? en.play.youLose : en.play.youWin;
	});
	const detail = $derived.by(() => {
		if (!match) return '';
		const { status, turn } = match.now;
		if (status.over) return en.endReason(status.reason, status.winner, turn);
		return status.check ? en.play.check : '';
	});
	const over = $derived(match?.now.status.over ?? false);
</script>

<div class={['table', { computer }]}>
	<div class="intro">{@render intro()}</div>

	<div class="board">
		{#if match}
			<Board
				variant="atomic"
				fen={match.now.fen}
				turn={match.now.turn}
				moves={match.now.moves}
				check={match.now.status.check}
				lastMove={match.now.lastMove}
				blast={match.now.blast}
				{over}
				{orientation}
				onmove={(uci) => match?.play(uci)}
			/>
		{:else}
			<div style={pictures}><Diagram fen={start} /></div>
		{/if}
	</div>

	<div class="panel">
		<p class={['status', { over }]} role="status">
			<strong>{headline}</strong>
			{detail}
		</p>
		<div class="buttons">
			{#if failed}
				<button type="button" class="main" onclick={load}>{en.play.retry}</button>
			{:else}
				<button type="button" disabled={!match?.now.lastMove} onclick={() => match?.undo()}>{en.play.undo}</button>
				{#if !computer}
					<button type="button" disabled={!match} onclick={() => (orientation = orientation === 'white' ? 'black' : 'white')}>
						{en.play.flip}
					</button>
				{/if}
				<button type="button" class={{ main: over }} disabled={!match?.now.lastMove} onclick={newGame}>
					{en.play.newGame}
				</button>
			{/if}
		</div>
		{#if extra}
			<div class="extra">{@render extra()}</div>
		{/if}
	</div>
</div>

<style>
	/* Phone first: words, board edge to edge, then status and buttons. */
	.table {
		display: grid;
		grid-template-areas: 'intro' 'board' 'panel';
		overflow-x: clip; /* rings and blasts may poke past the edge of the board */
	}

	.intro {
		grid-area: intro;
		padding: 12px 16px;
	}

	.board {
		grid-area: board;
		width: 100%;
		max-width: 640px;
		aspect-ratio: 1;
		margin: 0 auto;
	}

	.panel {
		grid-area: panel;
		padding: 12px 16px 32px;
	}

	.extra {
		margin-top: 28px;
	}

	.status {
		box-sizing: border-box;
		min-height: 52px;
		margin: 0 0 12px;
		padding: 12px 16px;
		border: 1px solid #000;
	}

	.status.over {
		border-width: 3px;
		padding: 10px 14px;
	}

	.status.over strong {
		display: block;
		font-size: 22px;
		line-height: 1.3;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	button {
		flex: 1 1 auto;
		min-height: 52px;
		padding: 0 14px;
		border: 1px solid #000;
		background: #fff;
		color: #000;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button.main {
		background: #000;
		color: #fff;
	}

	button:disabled {
		border-color: #999;
		color: #767676;
		cursor: default;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (min-width: 860px) {
		.table {
			box-sizing: border-box;
			max-width: 1360px;
			margin: 0 auto;
			/* The board takes up to half the width, and never more than fits on screen. */
			grid-template: 'intro board' auto 'panel board' 1fr / minmax(0, 1fr) max(320px, min(600px, 50vw - 76px, 100vh - 160px));
			column-gap: 72px;
			padding: 56px 40px 72px;
		}

		.intro {
			padding: 0 0 28px;
		}

		.panel {
			padding: 0;
			max-width: 480px;
		}
	}
</style>
