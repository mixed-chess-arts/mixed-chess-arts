<!-- One throne, with the one thing the host most likely does next. -->
<script lang="ts">
	import type { NightText } from '#lib/text/night/en.ts';
	import { number, words } from '#lib/text/index.ts';
	import { playable, type PlayableVariant } from '#lib/variants/playable.ts';
	import type { Live } from './live.svelte.ts';
	import HostResult from './HostResult.svelte';
	import { awayAfter, type HostView } from './protocol.ts';

	interface Props {
		text: NightText;
		live: Live<HostView>;
		view: HostView;
		index: number;
		/** The time on the server. */
		now: number;
	}
	let { text, live, view, index, now }: Props = $props();
	const t = $derived(words());

	const throne = $derived(view.thrones[index]);
	const { bout, champion } = $derived(throne);
	/** The host sees every name. */
	const name = (id: string) => view.people.find((person) => person.id === id)?.name ?? text.guest;
	const next = $derived(view.next[index]);
	const names = $derived(next.length > 1 ? text.host.and(name(next[0]), name(next[1])) : next.length ? name(next[0]) : '');

	/** The host chose to wait for this person, until this time. */
	let waiting: { id: string; until: number } | undefined = $state();
	const away = $derived.by(() => {
		if (!champion) return undefined;
		const since = view.people.find(({ id }) => id === champion.id)?.away;
		if (since == null || now - since < awayAfter) return undefined;
		return waiting?.id === champion.id && now < waiting.until ? undefined : Math.floor((now - since) / 60_000);
	});

	const vacate = () => champion && live.ask({ type: 'vacate', throne: index, person: champion.id });
	const pick = (variant: string) => bout && variant && live.ask({ type: 'pick', bout: bout.id, variant: variant as PlayableVariant });
</script>

<li class={['box', { now: !!bout }]}>
	{#if view.thrones.length > 1}<p class="note">{text.throne(number(index + 1))}</p>{/if}
	{#if champion}
		<h3>{bout ? text.versus(name(bout.players[0].id), name(bout.players[1].id)) : name(champion.id)}</h3>
		<p>{text.defences(number(throne.defences))}{#if bout?.variant}. {t.variants[bout.variant]}{/if}</p>
	{:else}
		<h3>{text.empty}</h3>
	{/if}

	{#if away !== undefined && champion}
		<div class="away" role="alert">
			<p><strong>{text.host.away(name(champion.id), number(away))}</strong></p>
			<div class="actions">
				<button type="button" class="action small" onclick={() => (waiting = { id: champion.id, until: now + awayAfter })}>{text.host.wait}</button>
				<button type="button" class="action small" onclick={vacate}>{bout ? text.host.give(name(bout.players[1].id)) : text.host.leave(name(champion.id))}</button>
			</div>
		</div>
	{/if}

	{#if !bout}
		{#if next.length}
			<button type="button" class="action main wide" onclick={() => live.ask({ type: 'next', throne: index })}>{text.host.call(names)}</button>
		{:else if !view.title}
			<p>{text.nobody}</p>
		{/if}
	{:else if !bout.variant}
		<p>{text.you.theyPick(name(bout.players[1].id))}</p>
		<label class="field">{text.host.pickFor(name(bout.players[1].id))}
			<select onchange={(event) => pick(event.currentTarget.value)}>
				<option value=""></option>
				{#each playable as variant (variant)}<option value={variant}>{t.variants[variant]}</option>{/each}
			</select>
		</label>
	{:else if !bout.white}
		<p>{text.you.theySide(name(bout.players[0].id))}</p>
		<div class="actions" role="group" aria-labelledby="side-{index}">
			<span id="side-{index}">{text.host.sideFor(name(bout.players[0].id))}</span>
			{#each ['white', 'black'] as const as side (side)}<button type="button" class="action small" onclick={() => live.ask({ type: 'side', bout: bout.id, side })}>{text.sides[side]}</button>{/each}
		</div>
	{:else if bout.real}
		<p>{text.host.onBoard}</p>
		<HostResult {text} {live} {bout} {name} />
	{:else}
		<p>{bout.game ? text.host.playing : text.host.making}</p>
	{/if}

	{#if bout}
		{#if bout.variant && !(bout.real && bout.white)}
			<details><summary>{text.host.byHand}</summary><HostResult {text} {live} {bout} {name} /></details>
		{/if}
		<div class="actions less">
			<button type="button" class="action small" onclick={() => live.ask({ type: 'out', person: bout.players[1].id })}>{text.host.skip(name(bout.players[1].id))}</button>
			{#if champion && away === undefined}<button type="button" class="action small" onclick={vacate}>{text.host.leave(name(champion.id))}</button>{/if}
		</div>
	{:else if champion && away === undefined}
		<div class="actions less"><button type="button" class="action small" onclick={vacate}>{text.host.leave(name(champion.id))}</button></div>
	{/if}
</li>

<style>
	p {
		margin: 4px 0 0;
	}

	.wide {
		width: 100%;
		margin-top: 16px;
	}

	.away {
		margin-top: 12px;
		padding: 12px;
		background: #000;
		color: #fff;
	}

	.away .actions {
		margin-top: 12px;
	}

	.away button:focus-visible {
		outline-color: #fff;
	}

	.actions {
		align-items: center;
		gap: 8px;
		margin-top: 12px;
	}

	.less {
		margin-top: 16px;
		padding-top: 12px;
		border-top: 1px solid #ccc;
	}

	.field {
		margin-top: 12px;
	}

	details {
		margin-top: 8px;
	}
</style>
