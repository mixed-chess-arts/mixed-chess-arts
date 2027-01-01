<!-- After a run: one big number, who you beat, and a short text to share. -->
<script lang="ts">
	import { writeRecord } from '#lib/games/record.ts';
	import { siteUrl } from '#lib/site/links.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import type { SurvivalText } from '#lib/text/survival/en.ts';
	import { beaten, score, type Run } from './run.ts';

	/** Session 18 builds the analysis board. Once it can read a game after the #, make this true. */
	const analysisReady: boolean = false;

	let { text, run, onagain }: { text: SurvivalText; run: Run; onagain: () => void } = $props();

	const t = $derived(words());
	const won = $derived(beaten(run));
	const total = $derived(score(run));
	const draws = $derived(run.bouts.length - won.length);
	const mode = $derived(text.mode(run.accepted.length, number(run.accepted.length)));
	const message = $derived(text.shareText(number(total), mode, run.today));
	const winner = $derived(run.lost?.result?.winner ? run.lost.players[run.lost.result.winner] : undefined);
	let copied = $state(false);

	async function share() {
		const url = siteUrl + to('/survival');
		copied = false;
		try {
			if (navigator.share) return await navigator.share({ text: message, url });
			await navigator.clipboard.writeText(`${message} ${url}`);
			copied = true;
		} catch (error) {
			// Closing the share window counts as an error too. The words are on the page, to copy by hand.
			if (!(error instanceof DOMException && error.name === 'AbortError')) console.error(error);
		}
	}
</script>

<h1 tabindex="-1"><span class="number">{number(total)}</span> {text.score(total)}</h1>
<p class="mode">
	<strong>{mode}</strong><br />
	{run.timed ? text.timed : text.relaxed}<br />
	{total > run.best ? text.newBest : run.best ? text.best(number(run.best)) : text.noBest}
</p>

<div class="actions">
	<button type="button" class="action main" onclick={share}>{text.share}</button>
	<button type="button" class="action" onclick={onagain}>{text.again}</button>
	{#if analysisReady && run.lost}
		<a class="action" href="{to('/analysis')}#{encodeURIComponent(writeRecord(run.lost))}">{text.look}</a>
	{/if}
</div>
<p class="message">{message}</p>
<p role="status">{copied ? text.copied : ''}</p>

<div class="lists">
	<section>
		<h2>{text.whoYouBeat}</h2>
		{#if won.length}
			<ol>
				{#each won as { variant, step }, index (index)}
					<li><strong>{text.challengers[step - 1]}</strong> <span>{t.variants[variant]}</span></li>
				{/each}
			</ol>
		{:else}
			<p>{text.nobody}</p>
		{/if}
		{#if draws}<p>{text.draws(number(draws))}</p>{/if}
	</section>
	{#if run.lost && winner?.kind === 'computer'}
		<section>
			<h2>{text.whoBeatYou}</h2>
			<p class="row"><strong>{text.challengers[winner.level - 1]}</strong> <span>{t.variants[run.lost.variant]}</span></p>
		</section>
	{/if}
</div>

<style>
	h1 {
		font-size: 26px;
	}

	.number {
		display: block;
		font-size: clamp(120px, 24vw, 220px);
		font-stretch: 118%;
		line-height: 0.95;
		letter-spacing: -0.04em;
	}

	.mode {
		margin: 16px 0 24px;
	}

	.message {
		max-width: 34em;
		margin: 16px 0 0;
		padding-left: 12px;
		border-left: 3px solid #000;
	}

	.lists {
		display: grid;
		gap: 32px;
		max-width: 720px;
		margin-top: 32px;
	}

	h2 {
		font-size: 24px;
	}

	ol {
		margin: 12px 0 0;
		padding: 0;
		list-style: none;
	}

	li,
	.row {
		display: flex;
		justify-content: space-between;
		gap: 16px;
		margin: 0;
		padding: 10px 0;
		border-bottom: 1px solid #ccc;
	}

	.row {
		margin-top: 12px;
	}

	li span,
	.row span {
		text-align: right;
	}

	section > p {
		margin: 12px 0 0;
	}
</style>
