<!-- What the engine thinks of the position on show. Analysis.svelte asks it. -->
<script lang="ts" module>
	export type EngineState = 'off' | 'loading' | 'working' | 'done' | 'failed' | 'over' | 'paused';
</script>

<script lang="ts">
	import type { AnalysisText } from '#lib/text/analysis/en.ts';
	import { number, words } from '#lib/text/index.ts';
	import type { Verdict } from './chance.ts';
	import type { Reading } from './lines.ts';

	const t = $derived(words());
	interface Props {
		text: AnalysisText;
		now: EngineState;
		lines: readonly Reading[];
		/** How many moves ahead it has looked. */
		depth: number;
		/** White's, from 0 to 1. Kept from the last position until there is a new one, so the bar does not jump. */
		chance: number;
		ontoggle: () => void;
		onretry: () => void;
		onfollow: (moves: readonly string[]) => void;
	}

	let { text, now, lines, depth, chance, ontoggle, onretry, onfollow }: Props = $props();

	const percent = (value: number) => number(Math.round(value * 100));
	const say = (verdict: Verdict): string => {
		if (verdict.kind === 'even') return text.engine.even;
		if (verdict.kind === 'forced') return text.engine.forced(verdict.side, number(verdict.moves));
		return text.engine[verdict.kind](verdict.side);
	};
	const verdict = $derived(lines.length ? say(lines[0].verdict) : '');
	const state = $derived(now === 'off' ? text.engine.intro : now === 'done' ? text.engine.done(depth) : text.engine[now]);
</script>

<h2>{text.engine.title}</h2>
<p>{state}</p>
<!-- Said once it has finished, not at every change on the way. -->
<p class="sr-only" aria-live="polite">{now === 'done' ? verdict : now === 'failed' ? text.engine.failed : ''}</p>

{#if now !== 'off' && now !== 'failed' && now !== 'over' && now !== 'paused'}
	<div class="bar" aria-hidden="true"><span style:width="{chance * 100}%"></span></div>
	<p class="verdict"><strong>{verdict}</strong> {lines.length ? text.engine.chance(percent(chance)) : ''}</p>
	<h3>{text.engine.lines}</h3>
	<ol>
		{#each lines as line, index (index)}
			<li>
				<button type="button" onclick={() => onfollow(line.moves)}>
					<strong>{line.verdict.kind === 'forced' ? say(line.verdict) : `${percent(line.chance)}%`}</strong>
					<span translate="no">{#each line.names as name, n (n)}{n ? ' ' : ''}{#if name === null}<span translate="yes">{t.play.pass}</span>{:else}{name}{/if}{/each}</span>
				</button>
			</li>
		{/each}
	</ol>
	<p class="note">{text.engine.follow}</p>
{/if}

<div class="actions">
	{#if now === 'failed'}<button type="button" class="action main" onclick={onretry}>{text.engine.retry}</button>{/if}
	<button type="button" class={['action', { main: now === 'off' }]} onclick={ontoggle}>{now === 'off' ? text.engine.on : text.engine.off}</button>
</div>

<style>
	h2 {
		font-size: 20px;
	}

	h3 {
		margin-top: 12px;
		font-size: 17px;
	}

	p {
		margin: 8px 0;
	}

	.bar {
		height: 20px;
		border: 1px solid #000;
		background: #000;
		forced-color-adjust: none;
	}

	.bar span {
		display: block;
		height: 100%;
		background: #fff;
		transition: width 0.2s;
	}

	.verdict {
		min-height: 26px;
	}

	/* Room for all three, so the page does not jump while they arrive. */
	ol {
		min-height: 156px;
		margin: 8px 0;
		padding: 0;
		list-style: none;
	}

	li button {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 0 10px;
		box-sizing: border-box;
		width: 100%;
		min-height: 52px;
		padding: 12px;
		border: 1px solid #000;
		border-bottom-width: 0;
		background: #fff;
		color: #000;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}

	li:last-child button {
		border-bottom-width: 1px;
	}

	.note {
		font-size: 15px;
	}

	.action {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button:focus-visible {
		position: relative;
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (prefers-reduced-motion: reduce) {
		.bar span {
			transition: none;
		}
	}
</style>
