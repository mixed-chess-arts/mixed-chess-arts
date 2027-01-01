<!--
	Only the board, over the whole window, for recording the screen. The buttons fade when nothing
	moves, and come back at a touch. The arrow keys still step through the game, and Escape closes it.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import Board from '#lib/board/Board.svelte';
	import { boards, boardShape } from '#lib/board/boards.ts';
	import type { BoardVariant } from '#lib/board/shapes.ts';
	import type { Snapshot } from '#lib/play/snapshot.ts';
	import type { Side } from '#lib/rules/index.ts';
	import type { AnalysisText } from '#lib/text/analysis/en.ts';
	import Steps from './Steps.svelte';

	interface Props {
		text: AnalysisText;
		variant: BoardVariant;
		now: Snapshot;
		orientation: Side;
		at: number;
		last: number;
		ongo: (at: number) => void;
		onmove: (uci: string) => void;
		onclose: () => void;
	}

	let { text, variant, now, orientation, at, last, ongo, onmove, onclose }: Props = $props();

	let dialog: HTMLDialogElement;
	/** The board measures itself as it starts, so wait until it can be seen. */
	let shown = $state(false);
	let idle = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	function wake() {
		idle = false;
		clearTimeout(timer);
		timer = setTimeout(() => (idle = true), 2500);
	}

	onMount(() => {
		dialog.showModal();
		// Not on a button, or the first arrow key would show its ring in the recording.
		dialog.focus();
		shown = true;
		wake();
		return () => clearTimeout(timer);
	});
</script>

<dialog bind:this={dialog} tabindex="-1" {onclose} onpointermove={wake} onpointerdown={wake} onfocusin={wake} aria-label={text.clean.label}>
	<div class="board" style="{boardShape(boards[variant])};--hands:{boards[variant].hands ? 112 : 0}px">
		{#if shown}
			<Board
				{variant}
				fen={now.fen}
				turn={now.turn}
				moves={now.moves}
				check={now.status.check}
				lastMove={now.lastMove}
				blast={now.blast}
				over={now.status.over}
				{orientation}
				{onmove}
			/>
		{/if}
	</div>
	<div class={['controls', { idle }]}>
		<Steps {text} {at} {last} {ongo} />
		<button type="button" class="action" onclick={() => dialog.close()}>{text.clean.leave}</button>
	</div>
</dialog>

<style>
	dialog {
		box-sizing: border-box;
		width: 100vw;
		max-width: none;
		height: 100vh;
		height: 100dvh;
		max-height: none;
		margin: 0;
		padding: 0;
		border: 0;
		background: #fff;
		color: #000;
		overflow: hidden;
	}

	dialog:focus {
		outline: none;
	}

	dialog[open] {
		display: grid;
		place-items: center;
	}

	.board {
		width: min(100vw, (100vh - 24px - var(--hands)) * var(--cols) / var(--rows));
	}

	/* Words have no place in a recording. Screen readers still get them. */
	.board :global(.keys),
	.board :global(.hand p) {
		visibility: hidden;
		position: absolute;
	}

	.controls {
		position: absolute;
		right: 0;
		bottom: 0;
		left: 0;
		z-index: 10;
		display: flex;
		gap: 8px;
		box-sizing: border-box;
		max-width: 480px;
		margin: 0 auto;
		padding: 8px;
		background: #fff;
		transition: opacity 0.3s;
	}

	.controls.idle:not(:focus-within:has(:focus-visible)) {
		opacity: 0;
		pointer-events: none;
	}

	.action {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.action:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}
</style>
