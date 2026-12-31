<!-- The pieces one side has captured and can drop back in. A parent must set the pictures from boardPictures(). -->
<script lang="ts">
	import type { Side } from '#lib/rules/index.ts';
	import { words } from '#lib/text/index.ts';
	import { pieceName } from '#lib/text/pieces.ts';
	import { handOrder } from './boards.ts';
	import { pieceVar, type BoardVariant } from './shapes.ts';

	const t = $derived(words());
	interface Props {
		variant: BoardVariant;
		side: Side;
		/** Lower case letters, one for each piece. */
		letters: string[];
		usable?: (letter: string) => boolean;
		selected?: (letter: string) => boolean;
		onpick?: (letter: string, byKeyboard: boolean) => void;
		oncancel?: () => void;
	}

	let { variant, side, letters, usable = () => false, selected = () => false, onpick, oncancel }: Props = $props();

	const kinds = $derived(
		[...handOrder]
			.map((letter) => ({ letter, count: letters.filter((each) => each === letter).length }))
			.filter(({ count }) => count > 0)
	);
</script>

<div class="hand" role="group" aria-label={t.board.hand(side)}>
	{#each kinds as { letter, count } (letter)}
		<button
			type="button"
			data-hand={letter}
			disabled={!usable(letter)}
			aria-pressed={selected(letter)}
			aria-label={t.board.inHand(pieceName(t, variant, letter), count)}
			onclick={(event) => onpick?.(letter, event.detail === 0)}
			onkeydown={(event) => event.key === 'Escape' && oncancel?.()}
		>
			<span class="piece" style="background-image:var({pieceVar(side === 'white' ? letter.toUpperCase() : letter)})"></span>
			{#if count > 1}<span class="count">{count}</span>{/if}
		</button>
	{:else}
		<p>{t.board.emptyHand(side)}</p>
	{/each}
</div>

<style>
	/* All seven kinds fit side by side on a 320 px screen, at 44 px each. */
	.hand {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		height: 56px;
		padding: 0 4px;
	}

	p {
		margin: 0 12px;
		color: #767676;
		font-size: 15px;
	}

	button {
		position: relative;
		box-sizing: border-box;
		flex: 0 1 52px;
		min-width: 0;
		height: 52px;
		padding: 0;
		border: 0;
		background: none;
		color: #000;
		font: inherit;
		cursor: pointer;
	}

	button:disabled {
		cursor: default;
	}

	button[aria-pressed='true'] {
		border: 3px solid #000;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	.piece {
		position: absolute;
		inset: 0;
		width: 40px;
		height: 40px;
		margin: auto;
		background-size: cover;
	}

	.count {
		position: absolute;
		right: 2px;
		bottom: 0;
		font-size: 17px;
		font-weight: 700;
		line-height: 1;
		-webkit-text-stroke: 4px #fff;
		paint-order: stroke;
	}
</style>
