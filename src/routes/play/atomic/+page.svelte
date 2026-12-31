<script lang="ts">
	import { onMount } from 'svelte';
	import Board from '#lib/board/Board.svelte';
	import { Match } from '#lib/play/match.svelte.ts';
	import { loadRules, type Side } from '#lib/rules/index.ts';
	import { en } from '#lib/text/en.ts';

	let match: Match | undefined = $state.raw();
	let failed = $state(false);
	let orientation: Side = $state('white');
	let closed = false;

	// The page is built ahead of time, but ffish only runs in the browser. onMount is browser-only.
	onMount(() => {
		start();
		return () => {
			closed = true;
			match?.dispose();
		};
	});

	async function start() {
		failed = false;
		try {
			const rules = await loadRules();
			if (!closed) match = new Match(rules, 'atomic');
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
		if (!status.over) return en.play.toMove(status.turn);
		return status.winner ? en.play.wins(status.winner) : en.play.draw;
	});
	const detail = $derived.by(() => {
		if (!match) return '';
		const { status, turn } = match.now;
		if (status.over) return en.endReason(status.reason, status.winner, turn);
		return status.check ? en.play.check : '';
	});
	const over = $derived(match?.now.status.over ?? false);
</script>

<svelte:head>
	<title>{en.variants.atomic} | {en.siteName}</title>
</svelte:head>

<main>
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
				{orientation}
				onmove={(uci) => match?.play(uci)}
			/>
		{/if}
	</div>

	<div class="intro">
		<h1>{en.variants.atomic}</h1>
		<p>{en.play.atomicIntro}</p>
	</div>

	<div class="panel">
		<p class={['status', { over }]} role="status">
			<strong>{headline}</strong>
			{detail}
		</p>
		<div class="buttons">
			{#if failed}
				<button type="button" class="main" onclick={start}>{en.play.retry}</button>
			{:else}
				<button type="button" disabled={!match?.now.lastMove} onclick={() => match?.undo()}>{en.play.undo}</button>
				<button type="button" disabled={!match} onclick={() => (orientation = orientation === 'white' ? 'black' : 'white')}>
					{en.play.flip}
				</button>
				<button type="button" class={{ main: over }} disabled={!match?.now.lastMove} onclick={newGame}>
					{en.play.newGame}
				</button>
			{/if}
		</div>
	</div>
</main>

<style>
	/* Phone first: title, board edge to edge, then status and buttons. */
	main {
		display: grid;
		grid-template-areas: 'intro' 'board' 'panel';
		overflow-x: clip; /* rings and blasts may poke past the edge of the board */
	}

	.intro {
		grid-area: intro;
		padding: 12px 16px;
	}

	h1 {
		margin: 0;
		font-size: 28px;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}

	.intro p {
		margin: 2px 0 0;
		font-size: 15px;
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
		padding: 12px 16px 24px;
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

	.buttons button {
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

	.buttons button.main {
		background: #000;
		color: #fff;
	}

	.buttons button:disabled {
		border-color: #999;
		color: #767676;
		cursor: default;
	}

	.buttons button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (min-width: 860px) {
		main {
			grid-template: 'board intro' auto 'board panel' 1fr / minmax(0, 640px) minmax(0, 400px);
			justify-content: center;
			gap: 0 72px;
			padding: 56px 40px;
		}

		.board {
			max-width: min(640px, calc(100vh - 112px));
		}

		.intro,
		.panel {
			padding: 0 0 24px;
		}

		.intro {
			align-self: end;
			padding-top: 24px;
		}

		h1 {
			font-size: 56px;
		}

		.intro p {
			margin-top: 8px;
			font-size: 17px;
		}
	}
</style>
