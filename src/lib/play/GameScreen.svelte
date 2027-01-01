<!--
	A board with the state of the game beside it. It shows the position it is given and reports the move
	someone chose. It does not know who is on the other side: a person, the computer or a replay.
-->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import Board from '#lib/board/Board.svelte';
	import { boards, boardShape } from '#lib/board/boards.ts';
	import Diagram from '#lib/board/Diagram.svelte';
	import Hand from '#lib/board/Hand.svelte';
	import { boardPictures, type BoardVariant } from '#lib/board/shapes.ts';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import type { Move, Result, Side } from '#lib/rules/index.ts';
	import { number, words } from '#lib/text/index.ts';
	import { pieceName } from '#lib/text/pieces.ts';
	import type { Snapshot } from './snapshot.ts';

	const t = $derived(words());
	interface Props {
		/** Fixed for the life of the component. */
		variant: BoardVariant;
		/** The position to show, from a `Match` or a `Timeline`. Leave out while the rules load. */
		now?: Snapshot;
		/** An ending that ffish can't know about, such as running out of time. It locks the board. */
		result?: Result | null;
		orientation?: Side;
		/** A move to point at, such as the engine's best. */
		arrow?: Move | null;
		/** Says more than whose turn it is or who won, such as "You win." */
		headline?: string;
		/** Keeps what just happened from being read out, while something else is. */
		quiet?: boolean;
		/** The box that says whose turn it is. Move the keyboard here when a button goes away. */
		statusBox?: HTMLElement;
		onmove: (uci: string) => void;
		// A snippet is a piece of markup passed in by the parent, like a render prop.
		intro: Snippet;
		/** Buttons, right under the state of the game. */
		actions?: Snippet;
		/** Anything else, below the buttons. */
		children?: Snippet;
	}

	// $bindable lets the parent write `bind:statusBox`, and so get the element back.
	let {
		variant, now, result = null, orientation = 'white', arrow, headline, quiet = false, statusBox = $bindable(), onmove, intro, actions, children
	}: Props = $props();

	const pictures = $derived(Object.entries(boardPictures(variant, 'white', charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';'));
	const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');

	const ending: Result | null = $derived(now?.status.over ? now.status : result);
	const over = $derived(!!now && !!ending);

	const usualHeadline = $derived.by(() => {
		if (!now) return t.play.loading;
		if (!ending) return t.play.toMove(now.turn);
		return ending.winner ? t.play.wins(ending.winner) : t.play.draw;
	});
	const detail = $derived.by(() => {
		if (!now) return '';
		const { status, turn, mustCapture, facing, points, lastMove } = now;
		if (ending) {
			// Endless checks lose whatever the score, so compare rather than assume.
			const decided = ending.reason !== 'checkmate' && ending.reason !== 'time' && ending.reason !== 'resigned';
			const onPoints = !!points && decided && ending.winner === (points.white > points.black ? 'white' : 'black');
			const onlyCaptures = variant === 'xiangqi' || variant === 'janggi';
			const reason = t.endReason(ending.reason, ending.winner, turn, onlyCaptures ? null : pieceName(t, variant, 'p'), onPoints, variant === 'shogi' ? 4 : 3, variant);
			return onPoints ? `${reason} ${t.play.pointsDecide}` : reason;
		}
		if (mustCapture) return t.play.mustCapture;
		if (facing) return t.play.facing;
		if (status.check) return t.play.check(variant);
		return lastMove?.kind === 'pass' ? t.play.passed(other(turn)) : '';
	});
</script>

<div class="table" style="{boardShape(boards[variant])};--hands:{boards[variant].hands ? 112 : 0}px">
	<div class="intro">{@render intro()}</div>

	<div class="board">
		{#if now}
			<Board
				{variant}
				fen={now.fen}
				turn={now.turn}
				moves={over ? [] : now.moves}
				check={now.status.check}
				lastMove={now.lastMove}
				blast={now.blast}
				{over}
				{orientation}
				{arrow}
				{onmove}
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
			{#key now}<span class="sr-only">{quiet ? '' : now?.news}</span>{/key}
			<strong>{headline ?? usualHeadline}</strong>
			{detail}
		</p>
		{@render actions?.()}
		{#if now?.points}
			<p class="points">{t.play.points({ white: number(now.points.white), black: number(now.points.black) })}</p>
		{/if}
		{@render children?.()}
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

	.points {
		margin: 12px 0 0;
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
