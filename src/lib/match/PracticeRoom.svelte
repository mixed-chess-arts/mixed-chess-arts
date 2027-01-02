<!-- A full match against the computer. It is saved after every move, so closing the page changes nothing. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Message from '#lib/challenge/Message.svelte';
	import { levelsFor } from '#lib/engine/index.ts';
	import { loadRules, type VariantId } from '#lib/rules/index.ts';
	import Choices from '#lib/site/Choices.svelte';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import FormatChoice from './FormatChoice.svelte';
	import HowItGoes from './HowItGoes.svelte';
	import { Practice } from './practice.svelte.ts';
	import Ring from './Ring.svelte';
	import type { Format } from './settings.ts';

	let { text, shared, reminders }: { text: MatchText; shared: ChallengeText; reminders: Record<VariantId, string> } = $props();
	const t = $derived(words());

	let practice: Practice | undefined = $state.raw();
	let failed = $state(false);
	let level = $state('0');
	let format: Format = $state('normal');
	let closed = false;
	const view = $derived(practice?.view);
	const sitting = $derived(practice?.sitting);

	onMount(() => {
		load();
		return () => {
			closed = true;
			practice?.dispose();
		};
	});

	async function load() {
		failed = false;
		try {
			const rules = await loadRules();
			if (!closed) practice = new Practice(t, rules, { you: text.practice.you, computer: text.practice.computer });
		} catch (error) {
			console.error(error);
			failed = true;
		}
	}

	function start(event: SubmitEvent) {
		event.preventDefault();
		practice?.start(Number(level), format);
	}

	const leave = () => (view?.stage === 'over' || confirm(text.practice.confirmLeave)) && practice?.clear();
	const seen = () => practice?.seen(document.visibilityState === 'visible');
</script>

<svelte:document onvisibilitychange={seen} />
<svelte:window onpagehide={() => practice?.seen(false)} onpageshow={seen} />

{#if practice && !practice.kept}<p class="warning">{text.practice.notSaved}</p>{/if}
{#if failed}
	<div class="page"><Message title={text.practice.title} text={t.play.failed}><button type="button" class="action main" onclick={load}>{t.play.retry}</button></Message></div>
{:else if practice && view}
	<Ring
		{text}
		{shared}
		{reminders}
		{view}
		ring={practice}
		computer={{ preparing: sitting?.preparing ?? false, stuck: sitting?.stuck ?? false, retry: () => sitting?.retry() }}
	/>
	{#if !sitting}<div class="leave"><button type="button" onclick={leave}>{view.stage === 'over' ? text.startOwn : text.practice.leave}</button></div>{/if}
{:else}
	<div class="page">
		<form onsubmit={start}>
			<h1>{text.practice.title}</h1>
			<p>{text.practice.text}</p>
			<FormatChoice {text} bind:value={format} />
			<Choices title={text.practice.level} name="level" columns={5} options={levelsFor('chess').map((_, index) => ({ value: String(index), label: number(index + 1) }))} bind:value={level} />
			<p>{text.practice.levelNote}</p>
			<button type="submit" class="action main" aria-disabled={!practice}>{text.practice.start}</button>
		</form>
		<HowItGoes {text} />
		<p><a href={to('/match')}>{text.friend.title}</a></p>
	</div>
{/if}

<style>
	.page {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 32px 16px 64px;
	}

	form {
		max-width: 560px;
	}

	h1 {
		font-size: clamp(32px, 5vw, 56px);
		letter-spacing: -0.02em;
	}

	p {
		margin: 12px 0 0;
	}

	.warning {
		margin: 16px;
		padding: 12px 16px;
		border: 3px solid #000;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	form button {
		width: 100%;
		margin-top: 20px;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	.leave {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 0 16px 48px;
	}

	.leave button {
		min-height: 44px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		text-decoration: underline;
		text-underline-offset: 5px;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (min-width: 860px) {
		.page {
			padding: 64px 40px 88px;
		}

		.leave {
			padding: 0 40px 56px;
		}
	}
</style>
