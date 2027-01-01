<script lang="ts">
	import { onMount } from 'svelte';
	import Board from '#lib/board/Board.svelte';
	import Diagram from '#lib/board/Diagram.svelte';
	import Hand from '#lib/board/Hand.svelte';
	import { boards, boardShape } from '#lib/board/boards.ts';
	import { boardPictures } from '#lib/board/shapes.ts';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import { Attempt } from '#lib/puzzles/attempt.svelte.ts';
	import { mateFor, mateIn, puzzleFor, puzzles, type Puzzle } from '#lib/puzzles/index.ts';
	import { loadRules } from '#lib/rules/index.ts';
	import Head from '#lib/site/Head.svelte';
	import { pieceName } from '#lib/text/pieces.ts';
	import { to, words } from '#lib/text/index.ts';
	import { symbols } from '#lib/variants/symbols.ts';

	const t = $derived(words());
	const text = $derived(t.puzzle);
	// The page is built once, so today's puzzle has to be chosen in the browser.
	let puzzle: Puzzle | undefined = $state.raw();
	let attempt: Attempt | undefined = $state.raw();
	/** Before today's puzzle is known, leave room for an eight by eight board. */
	const variant = $derived(puzzle?.variant ?? 'chess');
	const pictures = $derived(Object.entries(boardPictures(variant, 'white', charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';'));
	let failed = $state(false);
	/** Dev server only: `?review=3` plays the third puzzle waiting for approval, or else the third from tomorrow. */
	let review: { at: number; of: number } | undefined = $state.raw();
	let closed = false;

	onMount(() => {
		load();
		return () => {
			closed = true;
			attempt?.dispose();
		};
	});

	async function load() {
		failed = false;
		try {
			const today = (import.meta.env.DEV && (await waiting())) || puzzleFor(new Date());
			if (closed || (attempt && today === puzzle)) return;
			attempt?.dispose();
			attempt = undefined;
			puzzle = today; // the board takes its shape before ffish has loaded
			const rules = await loadRules();
			if (closed || today !== puzzle) return;
			attempt = new Attempt(t, rules, today);
		} catch (error) {
			console.error(error);
			failed = true;
		}
	}

	async function waiting(): Promise<Puzzle | undefined> {
		const at = Number(new URLSearchParams(location.search).get('review'));
		if (!at) return;
		const { default: list } = await import('../../../../puzzles/waiting.json');
		const now = new Date().toISOString().slice(0, 10);
		const queue = list.length ? (list as unknown as Puzzle[]) : puzzles.filter(({ date }) => date > now);
		review = { at, of: queue.length };
		return queue[at - 1];
	}

	/** A tab left open overnight gets the new puzzle when someone comes back to it. */
	function cameBack() {
		if (document.visibilityState === 'visible' && attempt) load();
	}

	const say = $derived.by(() => {
		if (failed) return t.play.failed;
		if (!attempt || !puzzle) return t.play.loading;
		const { solver, message, hint, wrong, hinted } = attempt;
		switch (message) {
			case 'watch':
				return text.watch(solver);
			case 'start':
				return text.start(solver);
			case 'wrong':
				return text.wrong(mateIn(puzzle), mateFor(puzzle));
			case 'right':
				return text.right;
			case 'next':
				return text.next(solver);
			case 'hint':
				return hint ? text.hinted(pieceName(t, puzzle.variant, hint.piece), hint.square) : '';
			case 'showing':
				return text.showing;
			case 'solved':
				return text.solved(wrong, hinted, mateFor(puzzle));
			case 'shown':
				return text.shown(mateFor(puzzle));
		}
	});
	const done = $derived(attempt?.phase === 'solved' || attempt?.phase === 'shown');
	const locked = $derived(attempt?.phase !== 'solving');
</script>

<svelte:document onvisibilitychange={cameBack} />

<Head title={text.title} description={text.description} image="puzzle" />

<main id="main" tabindex="-1">
	<div class="board" style="{boardShape(boards[variant])};--hands:{boards[variant].hands ? 112 : 0}px">
		{#if attempt && puzzle}
			<Board
				variant={puzzle.variant}
				fen={attempt.now.fen}
				turn={attempt.now.turn}
				moves={attempt.now.moves}
				check={attempt.now.check}
				lastMove={attempt.now.lastMove}
				blast={attempt.now.blast}
				ring={attempt.hint?.square ?? undefined}
				orientation={attempt.solver}
				onmove={(uci) => attempt?.play(uci)}
			/>
		{:else}
			<div style={pictures}>
				{#if boards[variant].hands}<Hand {variant} side="black" letters={[]} />{/if}
				<Diagram {variant} fen={Array(boards[variant].height).fill(boards[variant].width).join('/')} />
				{#if boards[variant].hands}<Hand {variant} side="white" letters={[]} />{/if}
			</div>
		{/if}
	</div>

	<div class="panel">
		<h1>{text.title}</h1>
		<p class="goal">
			{#if puzzle}
				<!-- The symbol is decoration: the name beside it says the same. -->
				<strong class="with-symbol">
					<img src={symbols[puzzle.variant]} alt="" width="100" height="100" />{t.variants[puzzle.variant]}
				</strong>
			{/if}
			{#if attempt && puzzle}<span>{text.goal(attempt.solver, mateIn(puzzle), mateFor(puzzle))}</span>{/if}
			{#if puzzle?.quiet}<span>{text.quiet}</span>{/if}
		</p>
		<p class={['say', { done }]} role="status">
			{#key attempt?.now}<span class="sr-only">{attempt?.now.news}</span>{/key}
			{say}
		</p>
		<div class="actions">
			<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
			{#if failed}
				<button type="button" class="action main" onclick={load}>{t.play.retry}</button>
			{:else}
				<button
					type="button"
					class="action main"
					aria-disabled={!done && (locked || !!attempt?.hint)}
					onclick={() => (done ? attempt?.restart() : attempt?.askHint())}
				>
					{done ? text.again : text.hint}
				</button>
				<button type="button" class="action" aria-disabled={locked} onclick={() => attempt?.showAnswer()}>{text.answer}</button>
			{/if}
		</div>
		<div class="style"><StyleSwitch {variant} /></div>
		<p class="source">
			{#if puzzle?.source === 'self-play'}{text.selfPlay}{:else if puzzle}<a href={puzzle.source}>{text.source}</a>{/if}
		</p>
		<p class="source">
			{#if puzzle}<a href={to(`/${puzzle.variant}`)}>{t.rules[puzzle.variant].how}</a>{/if}
		</p>
		{#if review}
			<p>
				{review.at} / {review.of}, level {puzzle?.difficulty}
				{#if review.at < review.of}<a class="action" href="?review={review.at + 1}" data-sveltekit-reload>Next</a>{/if}
			</p>
		{/if}
	</div>
</main>

<style>
	/* Phone first: the board edge to edge, then the words. */
	main {
		overflow-x: clip;
	}

	.board {
		width: 100%;
		/* Never taller than the screen, so it also fits when zoomed in. */
		max-width: min(640px, max(320px, (100vh - 16px - var(--hands)) * var(--cols) / var(--rows)));
		margin: 0 auto;
	}

	.panel {
		padding: 16px 16px 40px;
	}

	h1 {
		font-size: clamp(28px, 5vw, 64px);
		font-stretch: 118%;
		line-height: 1;
		letter-spacing: -0.02em;
		text-wrap: balance;
	}

	.goal {
		min-height: 3em; /* so nothing jumps when today's puzzle arrives */
		margin: 8px 0 12px;
	}

	.goal span {
		display: block;
	}

	.say {
		box-sizing: border-box;
		min-height: 78px;
		margin: 0 0 12px;
		padding: 12px 16px;
		border: 1px solid #000;
	}

	.say.done {
		border-width: 3px;
		padding: 10px 14px;
		font-weight: 700;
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

	.source {
		min-height: 44px;
		margin: 12px 0 0;
		font-size: 15px;
	}

	.source a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	@media (min-width: 860px) {
		main {
			box-sizing: border-box;
			max-width: 1360px;
			margin: 0 auto;
			padding: 56px 40px 72px;
			display: grid;
			grid-template-columns: max(320px, min(624px, 50vw - 76px, 100vh - 160px)) minmax(0, 1fr);
			align-items: center;
			gap: 72px;
		}

		.panel {
			max-width: 510px;
			padding: 0;
		}

		.goal {
			margin: 24px 0;
			font-size: 20px;
		}

		.say {
			margin-bottom: 24px;
		}
	}
</style>
