<!-- The host's screen. They will be tired and talking to people, so what they most likely need comes first, and all of it can be undone. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Choices from '#lib/site/Choices.svelte';
	import type { NightText } from '#lib/text/night/en.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import DetailsForm from './DetailsForm.svelte';
	import HostPeople from './HostPeople.svelte';
	import HostThrone from './HostThrone.svelte';
	import HostTitle from './HostTitle.svelte';
	import { Live } from './live.svelte.ts';
	import './night.css';
	import type { Deed, HostView } from './protocol.ts';
	import QrCode from './QrCode.svelte';

	/** Both are fixed for the life of the component. */
	let { id, hostKey, text }: { id: string; hostKey: string; text: NightText } = $props();
	const t = $derived(words());

	let live: Live<HostView> | undefined = $state.raw();
	const view = $derived(live?.view);
	let link = $state('');
	let copied = $state('');
	let now = $state(0);

	onMount(() => {
		const opened = new Live<HostView>(id, 'host', hostKey);
		live = opened;
		link = location.origin + to(`/night/${id}`);
		const tick = () => (now = Date.now() + opened.ahead);
		tick();
		const ticking = setInterval(tick, 5000);
		return () => {
			clearInterval(ticking);
			opened.dispose();
		};
	});

	const people = $derived(view?.entrants ?? 0);
	const last = $derived(view?.deeds[0]);

	function told(deed: Deed): string {
		const { type, names, variant, throne = 0, on, draw } = deed;
		const [name = text.guest, other = text.guest] = names;
		const { deed: words } = text.host;
		switch (type) {
			case 'result':
				return `${draw ? text.results.drew(name, other) : text.results.beat(name, other)}${variant ? `. ${t.variants[variant]}` : ''}`;
			case 'call':
				return words.call(names.length > 1 ? text.host.and(name, other) : name, number(throne + 1));
			case 'hide':
				return on ? words.hide(name) : words.show(name);
			case 'guest':
				return on ? words.guest(name) : words.notGuest(name);
			case 'pick':
				return words.pick(t.variants[variant!]);
			case 'title':
				return words.title(t.variants[variant!]);
			case 'join':
			case 'started':
				return ''; // the host can't undo these
			default: {
				const say = words[type];
				return typeof say === 'string' ? say : say(name);
			}
		}
	}

	async function copy() {
		copied = '';
		try {
			await navigator.clipboard.writeText(link);
			copied = text.host.copied;
		} catch {
			copied = text.host.notCopied;
		}
	}
</script>

<div class="night">
	{#if live?.ended}
		{const why = $derived(text[live.ended])}
		<h1>{why.title}</h1>
		<p role="status">{why.text}</p>
	{:else if !live || !view}
		<h1>{text.host.title}</h1>
		<p role="status">{live && !live.online ? text.offline : text.loading}</p>
	{:else}
		<h1 translate="no">{view.details.name}</h1>
		<div aria-live="polite">
			{#if !live.online}<p><strong>{text.offline}</strong></p>{/if}
			{#if live.refused}<p><strong>{text.host.refused[live.refused]}</strong></p>{/if}
		</div>

		<div class="box undo">
			{#if view.redo}
				<p><span class="note">{text.host.undone}</span><br />{told(view.redo)}</p>
				<button type="button" class="action small" onclick={() => live!.ask({ type: 'redo' })}>{text.host.redo}</button>
			{/if}
			{#if last}
				<p><span class="note">{text.host.last}</span><br />{told(last)}</p>
				<button type="button" class="action small" onclick={() => live!.ask({ type: 'undo', id: last.id })}>{text.host.undo}</button>
			{:else}
				<p>{text.host.nothing}</p>
			{/if}
			{#if view.deeds.length > 1}
				<details>
					<summary>{text.host.earlier}</summary>
					<ul class="rows">
						{#each view.deeds.slice(1) as deed (deed.id)}
							<li>
								<span>{told(deed)}</span>
								{#if deed.clear}<button type="button" class="action small" aria-label={`${text.host.undo}: ${told(deed)}`} onclick={() => live!.ask({ type: 'undo', id: deed.id })}>{text.host.undo}</button>
								{:else}<span class="note">{text.host.notYet}</span>{/if}
							</li>
						{/each}
					</ul>
				</details>
			{/if}
		</div>

		{#if view.ended}
			<h2>{text.host.over}</h2>
			<div class="actions"><a class="action main" href={to(`/night/${id}`)}>{text.host.seeResults}</a></div>
		{:else}
			{#if view.title}<HostTitle {text} {live} {view} />{/if}
			<h2>{text.host.thrones}</h2>
			<ul class="thrones">
				{#each view.thrones as _, index (index)}<HostThrone {text} {live} {view} {index} {now} />{/each}
			</ul>
			<div class="how-many">
				<Choices
					title={text.host.suggest(number(people), number(view.suggested))}
					name="thrones"
					columns={3}
					options={['1', '2', '3'].map((value) => ({ value, label: number(Number(value)) }))}
					bind:value={() => String(view.thrones.length), (value) => live!.ask({ type: 'thrones', count: Number(value) })}
				/>
			</div>

			<div class="columns">
				<HostPeople {text} {live} {view} />
				<div>
					<h2>{text.host.link}</h2>
					<div class="code">{#if link}<QrCode {link} label={text.host.qr} />{/if}</div>
					<p class="note" translate="no">{link}</p>
					<div class="actions">
						<button type="button" class="action" onclick={copy}>{text.host.copy}</button>
						<a class="action" href={to(`/night/${id}/screen`)} target="_blank">{text.host.screen}</a>
					</div>
					<p role="status">{copied}</p>

					{#if !view.title}<HostTitle {text} {live} {view} />{/if}
					<details>
						<summary>{text.host.settings}</summary>
						<!-- Starts again when the settings change, such as after an undo. -->
						{#key JSON.stringify(view.details)}<DetailsForm {text} details={view.details} button={text.host.save} onsave={(details) => live!.ask({ type: 'details', details })} />{/key}
					</details>
					<h2>{text.host.end}</h2>
					<p>{text.host.endHelp}</p>
					<button type="button" class="action" onclick={() => live!.ask({ type: 'end' })}>{text.host.end}</button>
				</div>
			</div>
		{/if}
	{/if}
</div>

<style>
	.undo {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: center;
		gap: 8px 12px;
		max-width: 640px;
		margin-top: 16px;
		padding: 12px 16px;
	}

	.undo p {
		margin: 0;
	}

	.undo details {
		grid-column: 1 / -1;
	}

	.undo li {
		justify-content: space-between;
		padding: 6px 0;
	}

	.undo li > :first-child {
		flex: 1 1 10em;
		min-width: 0;
	}

	.thrones {
		display: grid;
		gap: 12px;
	}

	.how-many {
		max-width: 560px;
	}

	.code {
		max-width: 260px;
		border: 1px solid #000;
	}

	@media (min-width: 860px) {
		.thrones {
			grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
			align-items: start;
		}

		.columns {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 64px;
		}
	}
</style>
