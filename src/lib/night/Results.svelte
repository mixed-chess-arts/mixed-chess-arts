<!-- What stays of a night: who played, and every game. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import AnalyseLink from '#lib/analysis/AnalyseLink.svelte';
	import type { NightText } from '#lib/text/night/en.ts';
	import { lang, number, to, words } from '#lib/text/index.ts';
	import { languages } from '#lib/text/languages.ts';
	import type { GameResult, NightResults } from './results.ts';
	import { makeGuest, recallHostKey } from './calls.ts';

	let { text, results, onchange }: { text: NightText; results: NightResults; onchange: () => void } = $props();
	const t = $derived(words());

	const names = $derived(new Map(results.players.map(({ id, name }) => [id, name ?? text.guest])));
	const name = (id: string) => names.get(id) ?? text.guest;
	const day = $derived(new Intl.DateTimeFormat(languages[lang()].tag, { dateStyle: 'long' }).format(results.when));

	function told({ players: [a, b], winner }: GameResult): string {
		if (winner === null) return text.results.drew(name(a), name(b));
		return text.results.beat(name(winner), name(winner === a ? b : a));
	}

	/** Only on the host's own device. The server checks the key again. */
	let key: string | null = $state(null);
	let failed = $state(false);
	onMount(() => void (key = recallHostKey()));

	async function hide(person: string) {
		failed = false;
		try {
			await makeGuest(key!, results.id, person);
			onchange();
		} catch (error) {
			console.error(error);
			failed = true;
		}
	}
</script>

<div class="night">
	<h1 translate="no">{results.name}</h1>
	<p><span translate="no">{day}</span>{#if results.place}. <span translate="no">{results.place}</span>{/if}</p>

	{#if !results.list.length}
		<p>{text.results.none}</p>
	{:else}
		<div class="top">
			{#if results.best}<p class="box"><span>{text.results.reign}</span><strong>{text.reign(name(results.best.person), number(results.best.defences))}</strong></p>{/if}
			{#each results.titles as { variant, winner }, index (index)}<p class="box"><span>{text.titles.name(t.variants[variant])}</span><strong>{name(winner)}</strong></p>{/each}
		</div>

		<h2 id="players">{text.results.players}</h2>
		<!-- Scrolls sideways on a narrow phone, rather than making the page too wide. -->
		<!-- svelte-ignore a11y_no_noninteractive_tabindex (so that it scrolls with the keyboard too) -->
		<div class="wide" tabindex="0" role="region" aria-labelledby="players">
			<table>
				<thead><tr>{#each ['player', 'wins', 'games', 'variants', 'reign'] as const as column (column)}<th scope="col">{text.results[column]}</th>{/each}</tr></thead>
				<tbody>
					{#each results.players as row (row.id)}
						<tr><th scope="row" translate={row.name === null ? undefined : 'no'}>{name(row.id)}</th>{#each [row.wins, row.games, row.variants, row.defences] as value, index (index)}<td>{number(value)}</td>{/each}</tr>
					{/each}
				</tbody>
			</table>
		</div>

		<h2>{text.results.games}</h2>
		<ol>
			{#each results.list as game, index (index)}
				<li>
					<div><strong>{told(game)}</strong><br />{t.variants[game.variant]}{#if game.byHand}. {text.results.real}{/if}</div>
					{#if game.record}<div class="look"><AnalyseLink record={game.record} label={text.results.open} /></div>{/if}
				</li>
			{/each}
		</ol>

		{#if key}
			<h2>{text.host.isGuest}</h2>
			<div class="actions">
				{#each results.players.filter((row) => row.name !== null) as row (row.id)}<button type="button" class="action small" onclick={() => hide(row.id)}>{text.results.makeGuest(row.name!)}</button>{/each}
			</div>
			{#if failed}<p role="alert">{text.failed}</p>{/if}
		{/if}
	{/if}
	<p class="more"><a href={to('/night')}>{text.allNights}</a></p>
</div>

<style>
	.top {
		display: grid;
		gap: 12px;
		margin-top: 24px;
	}

	.top p {
		margin: 0;
	}

	.top strong {
		display: block;
		font-size: 24px;
		font-stretch: 116%;
	}

	.wide {
		overflow-x: auto;
	}

	.wide:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	table {
		width: 100%;
		border-collapse: collapse;
	}

	:is(th, td) {
		padding: 10px 8px 10px 0;
		border-bottom: 1px solid #ccc;
		text-align: left;
		font-variant-numeric: tabular-nums;
	}

	thead th {
		border-bottom: 2px solid #000;
		font-size: 14px;
		vertical-align: bottom;
	}

	tbody th {
		min-width: 4.5em;
		max-width: 12em;
		overflow-wrap: anywhere;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 8px 24px;
		padding: 12px 0;
		border-bottom: 1px solid #ccc;
		overflow-wrap: anywhere;
	}

	.more a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	@media (min-width: 860px) {
		.top {
			grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
		}

		table,
		ol {
			max-width: 860px;
		}
	}
</style>
