<!-- A game with its status and buttons, for two people or against the computer. -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import Board from '#lib/board/Board.svelte';
	import Diagram from '#lib/board/Diagram.svelte';
	import Hand from '#lib/board/Hand.svelte';
	import { boards, boardShape } from '#lib/board/boards.ts';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import { boardPictures, type BoardVariant } from '#lib/board/shapes.ts';
	import { forgetEngine, levelsFor, loadEngine, pickMove } from '#lib/engine/index.ts';
	import { janggiStart, loadRules, type Game, type Side } from '#lib/rules/index.ts';
	import { number, words } from '#lib/text/index.ts';
	import { pieceName } from '#lib/text/pieces.ts';
	import { Match } from './match.svelte.ts';

	const t = $derived(words());
	interface Props {
		/** Fixed for the life of the component. Moving to another variant is a full page load. */
		variant: BoardVariant;
		/** Play the computer. It works only on pages under /play. Leave out for two people sharing the screen. */
		computer?: boolean;
		// A snippet is a piece of markup passed in by the parent, like a render prop.
		intro: Snippet;
		extra?: Snippet;
	}

	let { variant, computer, intro, extra }: Props = $props();

	/** Where someone who knows the game starts: level 3, counted from 0. Level 1 would be dull. */
	const experienced = 2;

	let match: Match | undefined = $state.raw();
	let failed = $state(false);
	let orientation: Side = $state('white');
	const levels = $derived(levelsFor(variant));
	/** Counted from 0, as in `levels`. */
	let level = $state(0);
	/** Whether they have said if they know the game. Until the page is running, we can't know. */
	let answered = $state(true);
	/** While the engine loads and works out its first reply. */
	let preparing = $state(false);
	let engineReady = false;
	let statusBox: HTMLElement;
	let closed = false;

	const pictures = $derived(Object.entries(boardPictures(variant, 'white', charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';'));

	// The page is built ahead of time, but ffish only runs in the browser. onMount is browser-only.
	onMount(() => {
		recallLevel();
		load();
		return () => {
			closed = true;
			match?.dispose();
		};
	});

	const levelKey = $derived(`level-${variant}`);

	/** Someone who has chosen a level for this variant before gets it again, and is not asked. */
	function recallLevel() {
		if (!computer) return;
		let saved: string | null = null;
		try {
			saved = localStorage.getItem(levelKey);
		} catch {
			// Some browsers refuse to keep anything, so ask each time.
		}
		answered = !!saved && Number(saved) in levels;
		if (answered) level = Number(saved);
	}

	function pickLevel(chosen: number) {
		level = chosen;
		answered = true;
		try {
			localStorage.setItem(levelKey, String(chosen));
		} catch {
			// It still holds for this game.
		}
	}

	/** The question goes away once answered, so put the keyboard somewhere useful first. */
	function answer(chosen: number) {
		statusBox.focus();
		pickLevel(chosen);
	}

	async function load() {
		failed = false;
		try {
			const rules = await loadRules();
			if (!closed) match = new Match(t, rules, variant, computer ? { side: 'black', choose: askEngine } : undefined);
		} catch (error) {
			console.error(error);
			failed = true;
		}
	}

	/** Loads the engine the first time it is needed, so just looking at the page stays quick. */
	async function askEngine(game: Game): Promise<string> {
		const position = { variant: game.variant, start: game.start, history: game.history(), legal: game.legalMoves().map((move) => move.uci) };
		try {
			preparing = !engineReady;
			const move = await pickMove(await loadEngine(), position, levels[level]);
			engineReady = true;
			return move;
		} catch (error) {
			forgetEngine();
			engineReady = false;
			throw error;
		} finally {
			preparing = false;
		}
	}

	function newGame() {
		if (match?.now.lastMove && mayRestart(match)) match.restart();
	}

	/** This button disappears once pressed, so put the keyboard somewhere useful first. */
	function retry() {
		statusBox.focus();
		if (failed) load();
		else match?.retry();
	}

	function swapSides() {
		if (!match?.computer || !mayRestart(match)) return;
		orientation = match.computer;
		match.restart(other(match.computer));
	}

	function mayRestart({ now }: Match): boolean {
		return !now.canUndo || now.status.over || confirm(t.play.confirmNewGame);
	}

	// Janggi: before you move, you may swap the horse and elephant on either side.
	const swaps = $state({ white: { a: false, i: false }, black: { a: false, i: false } });
	const choosing = $derived(variant === 'janggi' && !!match && !match.now.canUndo && !match.now.status.over);
	/** Left and right are as you see them, so they trade places when the board turns. */
	const swapButtons = $derived.by(() => {
		if (!choosing) return [];
		const sides: Side[] = computer && match?.computer ? [other(match.computer)] : ['white', 'black'];
		const ends = orientation === 'white' ? (['a', 'i'] as const) : (['i', 'a'] as const);
		return sides.flatMap((side) =>
			ends.map((end, index) => ({ side, end, label: t.play.swap(computer ? null : side, index === 0 ? 'left' : 'right') }))
		);
	});

	function swap(side: Side, end: 'a' | 'i') {
		swaps[side][end] = !swaps[side][end];
		match?.restart(match.computer, janggiStart(swaps));
	}

	const pass = $derived(match?.now.moves.find((move) => move.kind === 'pass'));

	const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');

	const headline = $derived.by(() => {
		if (failed) return t.play.failed;
		if (!match) return t.play.loading;
		if (match.stuck) return t.play.stuck;
		const { status } = match.now;
		if (!status.over) {
			if (!computer) return t.play.toMove(status.turn);
			if (status.turn !== match.computer) return t.play.yourMove;
			return preparing ? t.play.preparing : t.play.thinking(status.turn);
		}
		if (!status.winner) return t.play.draw;
		if (!computer) return t.play.wins(status.winner);
		return status.winner === match.computer ? t.play.youLose : t.play.youWin;
	});
	const detail = $derived.by(() => {
		if (!match) return '';
		const { status, turn, mustCapture, facing, points, lastMove } = match.now;
		if (status.over) {
			// Endless checks lose whatever the score, so compare rather than assume.
			const onPoints = !!points && status.reason !== 'checkmate' && status.winner === (points.white > points.black ? 'white' : 'black');
			const onlyCaptures = variant === 'xiangqi' || variant === 'janggi';
			const reason = t.endReason(status.reason, status.winner, turn, onlyCaptures ? null : pieceName(t, variant, 'p'), onPoints, variant === 'shogi' ? 4 : 3, variant);
			return onPoints ? `${reason} ${t.play.pointsDecide}` : reason;
		}
		if (mustCapture) return t.play.mustCapture;
		if (facing) return t.play.facing;
		if (status.check) return t.play.check(variant);
		return lastMove?.kind === 'pass' ? t.play.passed(other(turn)) : '';
	});
	const over = $derived(match?.now.status.over ?? false);
</script>

<div class="table" style="{boardShape(boards[variant])};--hands:{boards[variant].hands ? 112 : 0}px">
	<div class="intro">{@render intro()}</div>

	<div class="board">
		{#if match}
			<Board
				{variant}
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
			<!-- Shown until ffish has loaded, so the page never has a hole in it. -->
			<div style={pictures}>
				{#if boards[variant].hands}<Hand {variant} side="black" letters={[]} />{/if}
				<Diagram {variant} fen={boards[variant].start} />
				{#if boards[variant].hands}<Hand {variant} side="white" letters={[]} />{/if}
			</div>
		{/if}
	</div>

	<div class="panel">
		<p class={['status', { over }]} role="status" tabindex="-1" bind:this={statusBox}>
			<!-- A new span each time, so the same words twice in a row are still said. -->
			{#key match?.now}<span class="sr-only">{preparing ? '' : match?.now.news}</span>{/key}
			<strong>{headline}</strong>
			{detail}
		</p>
		{#if !answered && !match?.now.canUndo}
			<fieldset class="ask">
				<legend>{t.play.experience.ask}</legend>
				<div class="buttons">
					<button type="button" onclick={() => answer(0)}>{t.play.experience.new}</button>
					<button type="button" onclick={() => answer(experienced)}>{t.play.experience.played}</button>
				</div>
			</fieldset>
		{/if}
		<div class="buttons">
			{#if failed}
				<button type="button" class="main" onclick={retry}>{t.play.retry}</button>
			{:else}
				{#if match?.stuck}
					<button type="button" class="main" onclick={retry}>{t.play.retry}</button>
				{/if}
				<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
				<button type="button" aria-disabled={!match?.now.canUndo} onclick={() => match?.undo()}>{t.play.undo}</button>
				{#if variant === 'janggi'}
					<button type="button" aria-disabled={!pass} onclick={() => pass && match?.play(pass.uci)}>{t.play.pass}</button>
				{/if}
				{#if !computer}
					<button type="button" disabled={!match} onclick={() => (orientation = other(orientation))}>
						{t.play.flip}
					</button>
				{/if}
				<button type="button" class={{ main: over }} aria-disabled={!match?.now.lastMove} onclick={newGame}>
					{t.play.newGame}
				</button>
				{#if computer}
					<button type="button" disabled={!match} onclick={swapSides}>{t.play.playAs(match?.computer ?? 'black')}</button>
				{/if}
			{/if}
		</div>
		{#if match?.now.points}
			<p class="points">{t.play.points({ white: number(match.now.points.white), black: number(match.now.points.black) })}</p>
		{/if}
		{#if choosing}
			<fieldset>
				<legend>{t.play.setup}</legend>
				<div class="buttons">
					{#each swapButtons as { side, end, label } (side + end)}
						<button type="button" aria-pressed={swaps[side][end]} onclick={() => swap(side, end)}>{label}</button>
					{/each}
				</div>
			</fieldset>
		{/if}
		{#if computer}
			<!-- A new level counts from the computer's next move, so there is no need to start again. -->
			<fieldset>
				<legend>{t.play.level}</legend>
				<div class="levels">
					{#each levels as _, index (index)}
						<label><input type="radio" name="level" value={index} checked={level === index} onchange={() => pickLevel(index)} /><span>{index + 1}</span></label>
					{/each}
				</div>
				<p aria-live="polite">{t.play.levels[levels[level].text]}</p>
			</fieldset>
		{/if}
		<div class="style"><StyleSwitch {variant} /></div>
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
		/* Never taller than the screen, so it also fits when zoomed in or on a phone held sideways. */
		max-width: min(640px, max(320px, (100vh - 16px - var(--hands)) * var(--cols) / var(--rows)));
		margin: 0 auto;
	}

	.panel {
		grid-area: panel;
		padding: 12px 16px 32px;
	}

	.style:not(:empty) {
		margin-top: 20px;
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

	button:disabled,
	button[aria-disabled='true'] {
		border-color: #999;
		color: #767676;
		cursor: default;
	}

	.points {
		margin: 12px 0 0;
	}

	button[aria-pressed='true'] {
		background: #000;
		color: #fff;
	}

	fieldset {
		margin: 24px 0 0;
		padding: 0;
		border: 0;
	}

	.ask {
		margin: 0 0 20px;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-weight: 600;
	}

	fieldset p {
		margin: 8px 0 0;
	}

	.levels {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 8px;
	}

	label {
		position: relative;
		cursor: pointer;
	}

	/* The real radio button covers the box unseen, so taps, keys and screen readers all work. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	label span {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		height: 48px;
		border: 1px solid #000;
		font-weight: 600;
	}

	input:checked + span {
		background: #000;
		color: #fff;
	}

	input:focus-visible + span {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	/* High contrast mode drops backgrounds, which would hide what is chosen. */
	@media (forced-colors: active) {
		input:checked + span,
		button[aria-pressed='true'] {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}

	@media (min-width: 860px) {
		.table {
			box-sizing: border-box;
			max-width: 1360px;
			margin: 0 auto;
			/* The board takes up to half the width, and never more than fits on screen. */
			grid-template: 'intro board' auto 'panel board' 1fr / minmax(0, 1fr) max(320px, min(600px, 50vw - 76px, (100vh - 160px - var(--hands)) * var(--cols) / var(--rows)));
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
