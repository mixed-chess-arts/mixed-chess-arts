<!-- A small title in one variant. -->
<script lang="ts">
	import Choices from '#lib/site/Choices.svelte';
	import type { NightText } from '#lib/text/night/en.ts';
	import { number, words } from '#lib/text/index.ts';
	import { playable, type PlayableVariant } from '#lib/variants/playable.ts';
	import HostResult from './HostResult.svelte';
	import type { Live } from './live.svelte.ts';
	import { fewestRounds, mostTitleRounds } from './night.ts';
	import { mostRounds } from './pairing.ts';
	import type { HostView } from './protocol.ts';

	let { text, live, view }: { text: NightText; live: Live<HostView>; view: HostView } = $props();
	const t = $derived(words());

	// Only how it begins. After that it is the host's to change.
	// svelte-ignore state_referenced_locally
	let variant: PlayableVariant = $state(view.details.featured ?? 'chess');
	let rounds = $state('3');
	const { title } = $derived(view);
	const name = (id: string) => view.people.find((person) => person.id === id)?.name ?? text.guest;
	const most = $derived(Math.min(mostTitleRounds, mostRounds(view.entrants)));
	const options = $derived(Array.from({ length: Math.max(0, most - fewestRounds + 1) }, (_, n) => ({ value: String(fewestRounds + n), label: number(fewestRounds + n) })));
	const busy = $derived(view.thrones.some(({ bout }) => bout));
	const roundsLeft = $derived(!!title && !title.level && title.round < title.rounds);
</script>

<section>
	{#if title}
		<h2>{text.titles.name(t.variants[title.variant])}</h2>
		{#if title.round}<p>{text.titles.round(number(title.round), number(title.rounds))}</p>{/if}
		{#if title.bouts.length}
			<ul>
				{#each title.bouts as bout (bout.id)}
					<li class="box now">
						<h3>{text.versus(name(bout.players[0].id), name(bout.players[1].id))}</h3>
						{#if bout.kind === 'decider'}<p>{text.titles.decider}</p>{/if}
						{#if bout.real}
							<HostResult {text} {live} {bout} {name} />
						{:else}
							<p>{bout.game ? text.host.playing : text.host.making}</p>
							<details><summary>{text.host.byHand}</summary><HostResult {text} {live} {bout} {name} /></details>
						{/if}
					</li>
				{/each}
			</ul>
			{#if title.bye}<p>{text.titles.bye(name(title.bye.id))}</p>{/if}
		{:else}
			{#if title.level}<p>{text.titles.level(title.level.map(({ id }) => name(id)).join(', '))}</p>{/if}
			{#if view.canPair}
				<button type="button" class="action main" onclick={() => live.ask({ type: 'begin-round' })}>{text.host.beginRound(number(title.round + 1))}</button>
			{:else if view.canDecide}
				<button type="button" class="action main" onclick={() => live.ask({ type: 'begin-decider' })}>{text.host.beginDecider}</button>
			{:else if roundsLeft || title.level}
				<p>{text.host.missing}</p>
			{/if}
		{/if}
		<h3>{text.titles.table}</h3>
		<ol class="rows">{#each title.table as row (row.id)}<li><strong>{number(row.points / 2)}</strong>{name(row.id)}</li>{/each}</ol>
		<button type="button" class="action small" onclick={() => live.ask({ type: 'stop' })}>{text.host.stop}</button>
	{:else}
		<details>
			<summary>{text.host.titleHead}</summary>
			<p>{text.host.titleHelp}</p>
			{#if busy}
				<p>{text.host.busy}</p>
			{:else if !options.length}
				<p>{text.host.tooFew}</p>
			{:else}
				<label class="field">{text.host.variant}<select bind:value={variant}>{#each playable as each (each)}<option value={each}>{t.variants[each]}</option>{/each}</select></label>
				<Choices title={text.host.rounds} name="rounds" columns={3} {options} bind:value={rounds} />
				<button type="button" class="action main" onclick={() => live.ask({ type: 'begin-title', variant, rounds: Math.min(Number(rounds), most) })}>{text.host.begin}</button>
			{/if}
		</details>
	{/if}
</section>

<style>
	section {
		max-width: 640px;
	}

	ul {
		display: grid;
		gap: 12px;
	}

	h3 {
		margin-top: 24px;
	}

	.box h3 {
		margin: 0;
	}

	.rows strong {
		min-width: 2em;
	}

	button {
		margin-top: 16px;
	}
</style>
