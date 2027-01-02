<!-- A night's name, time and settings. Makes one, or changes one. -->
<script lang="ts">
	import { cleanName } from '#lib/players/person.ts';
	import Choices from '#lib/site/Choices.svelte';
	import type { NightText } from '#lib/text/night/en.ts';
	import { number, words } from '#lib/text/index.ts';
	import { playable, type PlayableVariant } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { longestLine, speedIds, speeds, type Details, type Speed } from './night.ts';

	interface Props {
		text: NightText;
		/** What it says now. Leave out for a new night. */
		details?: Details;
		button: string;
		busy?: boolean;
		onsave: (details: Details) => void;
	}
	let { text, details, button, busy = false, onsave }: Props = $props();
	const t = $derived(words());

	/** As the browser's own date box writes it, in the host's own time zone. */
	const local = (time: number) => new Date(time - new Date(time).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

	// Only how it begins. After that it is the host's to change.
	// svelte-ignore state_referenced_locally
	const first = details;
	let name = $state(first?.name ?? '');
	let when = $state(local(first?.when ?? Date.now()));
	let place = $state(first?.place ?? '');
	let featured: PlayableVariant | 'none' = $state(first?.featured ?? 'none');
	let speed: Speed = $state(first?.speed ?? '5+3');
	let where: 'phones' | 'real' = $state(first?.real ? 'real' : 'phones');
	let problem = $state(false);

	function save(event: SubmitEvent) {
		event.preventDefault();
		const time = new Date(when).getTime();
		problem = cleanName(name, longestLine) === null || Number.isNaN(time);
		if (!problem && !busy) onsave({ name, when: time, place, featured: featured === 'none' ? null : featured, speed, real: where === 'real' });
	}
</script>

<form onsubmit={save}>
	<label class="field">{text.host.name}<input type="text" bind:value={name} maxlength={longestLine} required /></label>
	<label class="field">{text.host.when}<input type="datetime-local" bind:value={when} required /></label>
	<label class="field">{text.host.place}<input type="text" bind:value={place} maxlength={longestLine} /></label>
	<Choices title={text.host.speed} name="speed" columns={3} options={speedIds.map((value) => ({ value, label: text.time(number(speeds[value][0]), number(speeds[value][1])) }))} bind:value={speed} />
	<Choices title={text.host.where} name="where" columns={2} options={(['phones', 'real'] as const).map((value) => ({ value, label: text.host[value] }))} bind:value={where} />
	<Choices
		title={text.host.featured}
		name="featured"
		columns={2}
		options={[{ value: 'none' as const, label: text.host.none }, ...playable.map((value) => ({ value, label: t.variants[value], picture: symbols[value] }))]}
		bind:value={featured}
	/>
	<button type="submit" class="action main" aria-disabled={busy}>{button}</button>
	<p role="alert">{problem ? text.host.incomplete : ''}</p>
</form>

<style>
	form {
		max-width: 560px;
	}

	button {
		width: 100%;
		margin-top: 28px;
	}
</style>
