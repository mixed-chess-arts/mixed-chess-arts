<!-- Who is on each throne, what they are playing, and who is waiting. For players. -->
<script lang="ts">
	import type { NightText } from '#lib/text/night/en.ts';
	import { number, words } from '#lib/text/index.ts';
	import type { Named, NightView } from './protocol.ts';

	let { text, view, you }: { text: NightText; view: NightView; you?: string } = $props();
	const t = $derived(words());

	const { title } = $derived(view);
	const name = (person: Named) => person.name ?? text.guest;
</script>

<section>
	<h2>{text.onNow}</h2>
	<ul class="thrones">
		{#each view.thrones as { champion, defences, bout }, index (index)}
			<li class="box">
				{#if view.thrones.length > 1}<p class="note">{text.throne(number(index + 1))}</p>{/if}
				{#if champion}
					<h3>{bout ? text.versus(name(bout.players[0]), name(bout.players[1])) : name(champion)}</h3>
					<p>{bout ? (bout.variant ? t.variants[bout.variant] : text.picking) : text.waiting}. {text.defences(number(defences))}.</p>
				{:else}
					<h3>{text.empty}</h3>
				{/if}
			</li>
		{/each}
	</ul>
</section>

{#if title}
	<section>
		<h2>{text.titles.name(t.variants[title.variant])}</h2>
		<p>{text.titles.round(number(title.round), number(title.rounds))}</p>
		<ul class="rows">
			{#each title.bouts as { id, players, kind } (id)}<li>{text.versus(name(players[0]), name(players[1]))}{#if kind === 'decider'}<span class="note">{text.titles.decider}</span>{/if}</li>{/each}
			{#if title.bye}<li>{text.titles.bye(name(title.bye))}</li>{/if}
		</ul>
		<h3>{text.titles.table}</h3>
		<ol class="rows">
			{#each title.table as row (row.id)}<li class={{ you: row.id === you }}><strong>{number(row.points / 2)}</strong>{name(row)}</li>{/each}
		</ol>
	</section>
{/if}

<section>
	<h2>{text.queue}</h2>
	{#if view.queue.length}
		<ol class="rows">
			{#each view.queue as person (person.id)}
				<li class={{ you: person.id === you }}>{name(person)}{#if person.out}<span class="tag">{text.out}</span>{/if}</li>
			{/each}
		</ol>
	{:else}
		<p>{text.nobody}</p>
	{/if}
	{#if view.best}<p>{text.longest}: <strong>{text.reign(name(view.best), number(view.best.defences))}</strong></p>{/if}
	{#each view.titles as { variant, winner }, index (index)}<p>{text.titles.name(t.variants[variant])}: <strong>{name(winner)}</strong></p>{/each}
</section>

<style>
	.thrones {
		display: grid;
		gap: 12px;
	}

	.you {
		font-weight: 700;
	}

	h3 {
		margin-top: 20px;
	}

	.box h3 {
		margin: 0;
	}

	.box p {
		margin: 4px 0 0;
	}

	.rows strong {
		min-width: 2em;
	}

	@media (min-width: 860px) {
		.thrones {
			grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
		}
	}
</style>
