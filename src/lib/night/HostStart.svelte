<!-- For the host: nights that are not over, and a new one. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import type { NightText } from '#lib/text/night/en.ts';
	import { lang, to } from '#lib/text/index.ts';
	import { languages } from '#lib/text/languages.ts';
	import DetailsForm from './DetailsForm.svelte';
	import HostKey from './HostKey.svelte';
	import type { Details } from './night.ts';
	import { forgetHostKey, makeNight } from './calls.ts';

	let { text }: { text: NightText } = $props();
	let busy = $state(false);
	let failed = $state(false);

	const day = (when: number) => new Intl.DateTimeFormat(languages[lang()].tag, { dateStyle: 'medium', timeStyle: 'short' }).format(when);

	async function make(key: string, details: Details) {
		busy = true;
		failed = false;
		try {
			await goto(to(`/night/${await makeNight(key, details)}/host`));
		} catch (error) {
			console.error(error);
			failed = true;
			busy = false;
		}
	}
</script>

<HostKey {text}>
	{#snippet children(key, open)}
		<div class="night">
			<h1>{text.host.title}</h1>
			{#if open.length}
				<h2>{text.host.open}</h2>
				<ul class="rows">
					{#each open as { id, name, when } (id)}<li><a href={to(`/night/${id}/host`)} translate="no">{name}</a> <span class="note" translate="no">{day(when)}</span></li>{/each}
				</ul>
			{/if}
			<h2>{text.host.create}</h2>
			<DetailsForm {text} button={text.host.make} {busy} onsave={(details) => make(key, details)} />
			<p role="alert">{failed ? text.failed : ''}</p>
			<button type="button" class="action small" onclick={() => (forgetHostKey(), location.reload())}>{text.host.forgetKey}</button>
		</div>
	{/snippet}
</HostKey>

<style>
	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 600;
	}
</style>
