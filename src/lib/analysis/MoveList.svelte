<!-- The moves of a game, as people write them. Tap one to go there. -->
<script lang="ts">
	import type { Side } from '#lib/rules/index.ts';
	import type { AnalysisText } from '#lib/text/analysis/en.ts';
	import { words } from '#lib/text/index.ts';
	import { count } from './open.ts';

	const t = $derived(words());
	interface Props {
		text: AnalysisText;
		/** Null for a pass. */
		names: readonly (string | null)[];
		/** Who moves first. */
		first: Side;
		/** How many moves have been played in the position on show. */
		at: number;
		/** How many of the moves are the game's own, or null if they all are. */
		branch: number | null;
		/** Turning points, as how many moves had been played. */
		marks: readonly number[];
		onpick: (at: number) => void;
	}

	let { text, names, first, at, branch, marks, onpick }: Props = $props();
	let list: HTMLElement | undefined = $state.raw();

	/** One item for each number, with White's move and Black's. */
	const turns = $derived.by(() => {
		const all: { number: number; moves: { at: number; side: Side; name: string | null }[] }[] = [];
		for (const [index, name] of names.entries()) {
			const { number, side } = count(first, index);
			if (all.at(-1)?.number !== number) all.push({ number, moves: [] });
			all.at(-1)!.moves.push({ at: index + 1, side, name });
		}
		return all;
	});

	// Keeps the move on show in view inside the list. scrollIntoView would move the whole page too.
	$effect(() => {
		const now = at && names.length ? list?.querySelector<HTMLElement>('[aria-current]') : null;
		if (!list) return;
		if (!now) return void (list.scrollTop = 0);
		const [box, own] = [list.getBoundingClientRect(), now.getBoundingClientRect()];
		if (own.top < box.top || own.bottom > box.bottom) list.scrollTop += own.top - box.top - (box.height - own.height) / 2;
	});
</script>

<h2>{text.moves.title}</h2>
{#if turns.length}
	<ol bind:this={list}>
		{#each turns as { number, moves } (number)}
			<li>
				<span class="number" translate="no">{number}{moves[0].side === 'black' ? '…' : '.'}</span>
				{#each moves as move (move.at)}
					{#if branch !== null && move.at === branch + 1}<span class="other">{text.moves.other}</span>{/if}
					<button
						type="button"
						class={{ trying: branch !== null && move.at > branch }}
						aria-current={move.at === at ? 'step' : undefined}
						onclick={() => onpick(move.at)}
					>
						{#if move.name === null}{t.play.pass}{:else}<span translate="no">{move.name}</span>{/if}
						{#if marks.includes(move.at) && (branch === null || move.at <= branch)}
							<svg viewBox="0 0 10 10" width="10" height="10" aria-hidden="true"><path d="M5 1 9.500 9H.5Z" /></svg><span class="sr-only">{text.moves.turning}</span>
						{/if}
					</button>
				{/each}
			</li>
		{/each}
	</ol>
{:else}
	<p>{text.moves.none}</p>
{/if}

<style>
	h2 {
		font-size: 20px;
	}

	ol {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0 12px;
		max-height: 232px;
		margin: 8px 0 0;
		padding: 4px;
		border: 1px solid #000;
		overflow-y: auto;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}

	.number {
		color: #595959;
		font-size: 15px;
	}

	.other {
		margin: 0 4px;
		padding: 0 6px;
		border: 1px solid #000;
		font-size: 15px;
	}

	button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 4px;
		min-width: 44px;
		min-height: 44px;
		padding: 0 6px;
		border: 0;
		background: none;
		color: #000;
		font: inherit;
		cursor: pointer;
	}

	.trying {
		text-decoration: underline dotted;
		text-underline-offset: 5px;
	}

	button[aria-current] {
		background: #000;
		color: #fff;
		font-weight: 700;
	}

	svg {
		fill: currentColor;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: -3px;
		box-shadow: inset 0 0 0 5px #fff;
	}

	p {
		margin: 8px 0 0;
	}

	@media (forced-colors: active) {
		button[aria-current] {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
