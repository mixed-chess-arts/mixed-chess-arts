<!-- Everyone in the night, in the order they will be called. -->
<script lang="ts">
	import type { NightText } from '#lib/text/night/en.ts';
	import { number } from '#lib/text/index.ts';
	import type { Live } from './live.svelte.ts';
	import type { HostPerson, HostView } from './protocol.ts';

	let { text, live, view }: { text: NightText; live: Live<HostView>; view: HostView } = $props();

	let added = $state('');
	let renaming: Record<string, string> = $state({});

	/** The queue first, and then those on a throne. */
	const order = $derived(new Map(view.queue.map(({ id }, index) => [id, index])));
	const people = $derived([...view.people].sort((a, b) => (order.get(a.id) ?? Infinity) - (order.get(b.id) ?? Infinity) || 0));
	const tags = (person: HostPerson) => [
		person.out && text.out, !person.phone && text.host.noPhone, person.away !== null && !person.out && text.host.isAway, person.hidden && text.host.hidden, person.guest && text.host.isGuest
	].filter((tag) => tag !== false);

	function add(event: SubmitEvent) {
		event.preventDefault();
		live.ask({ type: 'add-person', name: added });
		added = '';
	}

	function rename(event: SubmitEvent, { id, name }: HostPerson) {
		event.preventDefault();
		live.ask({ type: 'rename', person: id, name: renaming[id] ?? name });
	}
</script>

<section>
	<h2>{text.host.people} ({number(people.length)})</h2>
	<ol>
		{#each people as person (person.id)}
			{const place = $derived(order.get(person.id))}
			<li>
				<div class="row">
					<strong>{place === undefined ? '' : number(place + 1)}</strong>
					<span class="name" translate="no">{person.name}</span>
					{#each tags(person) as tag (tag)}<span class="tag">{tag}</span>{/each}
					<!-- In one tap, because a rude name is on the big screen straight away. -->
					<button type="button" class="action small" onclick={() => live.ask({ type: 'hide', person: person.id, on: !person.hidden })}>{person.hidden ? text.host.show : text.host.hide}</button>
				</div>
				<details>
					<summary>{text.host.change(person.name)}</summary>
					<div class="actions">
						{#if person.out}<button type="button" class="action small" onclick={() => live.ask({ type: 'back', person: person.id })}>{text.host.deed.back(person.name)}</button>
						{:else}<button type="button" class="action small" onclick={() => live.ask({ type: 'out', person: person.id })}>{text.host.skip(person.name)}</button>{/if}
						<button type="button" class="action small" onclick={() => live.ask({ type: 'guest', person: person.id, on: !person.guest })}>{person.guest ? text.host.makeNamed : text.host.makeGuest}</button>
						<button type="button" class="action small" onclick={() => live.ask({ type: 'remove', person: person.id })}>{text.host.remove}</button>
					</div>
					<form onsubmit={(event) => rename(event, person)}>
						<label class="field">{text.host.newName(person.name)}<input type="text" maxlength="40" required bind:value={() => renaming[person.id] ?? person.name, (value) => (renaming[person.id] = value)} /></label>
						<button type="submit" class="action small">{text.host.rename}</button>
					</form>
				</details>
			</li>
		{/each}
	</ol>

	<form onsubmit={add}>
		<label class="field">{text.host.add}<input type="text" bind:value={added} maxlength="40" required /></label>
		<button type="submit" class="action small">{text.host.addGo}</button>
	</form>
</section>

<style>
	li {
		padding: 8px 0;
		border-bottom: 1px solid #ccc;
	}

	.row {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 10px;
	}

	.row strong {
		min-width: 1.6em;
	}

	.name {
		flex: 1 1 6em;
		min-width: 0;
		overflow-wrap: anywhere;
		font-weight: 600;
	}

	.actions {
		gap: 8px;
		margin: 8px 0;
	}

	form button {
		margin: 8px 0 12px;
	}

	summary {
		font-size: 15px;
		overflow-wrap: anywhere;
	}
</style>
