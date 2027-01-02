<!-- /night/ with an id: join, then play, and once it is over, the results. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { TooMany } from '#lib/challenge/line.ts';
	import { isGameId, randomText } from '#lib/challenge/protocol.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import type { NightText } from '#lib/text/night/en.ts';
	import { lang, number, to, words } from '#lib/text/index.ts';
	import { languages } from '#lib/text/languages.ts';
	import { Live } from './live.svelte.ts';
	import './night.css';
	import Player from './Player.svelte';
	import type { Joined, NightLook, PlayerView } from './protocol.ts';
	import Results from './Results.svelte';
	import Rules from './Rules.svelte';
	import { forgetSeat, joinNight, keepSeat, lookAtNight, recallSeat } from './calls.ts';

	/** All three are fixed for the life of the component. */
	let { id, text, challenge }: { id: string; text: NightText; challenge: ChallengeText } = $props();
	const t = $derived(words());

	let look: NightLook | undefined = $state.raw();
	let live: Live<PlayerView> | undefined = $state.raw();
	let secret = $state('');
	let name = $state('');
	let problem = $state('');
	let failed = $state(false);
	let busy = $state(false);
	let removed = $state(false);
	let closed = false;

	onMount(() => {
		open();
		return () => {
			closed = true;
			live?.dispose();
		};
	});

	/** Goes back to your place if this device has one. */
	const open = () =>
		attempt(async () => {
			if (!isGameId(id)) {
				look = { state: 'gone' };
				return;
			}
			const kept = recallSeat(id);
			const now = await lookAtNight(id);
			if (now.state === 'open' && kept) {
				const answer = await joinNight(id, '', kept);
				if (answer.joined) return sit(kept);
				if (answer.refused === 'removed') removed = true;
				else forgetSeat(id);
			}
			look = now;
		});

	const join = (event: SubmitEvent) => {
		event.preventDefault();
		return attempt(async () => {
			// Kept first, so a lost answer can't lock them out. The same one is used if they try another name.
			const mine = recallSeat(id) ?? randomText(32);
			keepSeat(id, mine);
			const answer: Joined = await joinNight(id, name, mine);
			if (answer.joined) return sit(mine);
			problem = text.join[answer.refused === 'name' ? 'badName' : answer.refused];
		});
	};

	function sit(mine: string) {
		secret = mine;
		if (!closed) live = new Live<PlayerView>(id, 'play', mine);
	}

	async function attempt(what: () => Promise<void>) {
		if (busy) return;
		busy = true;
		failed = false;
		problem = '';
		try {
			await what();
		} catch (error) {
			if (error instanceof TooMany) problem = text.tooMany;
			else {
				console.error(error);
				failed = true;
			}
		} finally {
			busy = false;
		}
	}

	// The night ended while they were in it, so fetch the results.
	const over = $derived(!!live?.view?.ended);
	$effect(() => {
		if (over) lookAtNight(id).then((now) => (look = now), () => (failed = true));
	});

	const when = $derived(look?.state === 'open' ? new Intl.DateTimeFormat(languages[lang()].tag, { dateStyle: 'full', timeStyle: 'short' }).format(look.when) : '');
</script>

{#snippet message(title: string, words: string)}
	<div class="night">
		<h1>{title}</h1>
		<p role="status">{words}</p>
		<div class="actions"><a class="action main" href={to('/night')}>{text.allNights}</a></div>
	</div>
{/snippet}

{#if look?.state === 'ended'}
	<Results {text} results={look.results} onchange={() => void lookAtNight(id).then((now) => (look = now))} />
{:else if live?.ended}
	{@render message(text[live.ended].title, text[live.ended].text)}
{:else if removed}
	{@render message(text.removed.title, text.removed.text)}
{:else if live?.view}
	<Player {text} {challenge} {live} view={live.view} {secret} />
{:else if look?.state === 'open'}
	<div class="night">
		<h1 translate="no">{look.name}</h1>
		<p><span translate="no">{when}</span>{#if look.place}. <span translate="no">{look.place}</span>{/if}</p>
		{#if look.featured}<p><strong>{text.join.featured(t.variants[look.featured])}</strong></p>{/if}
		<form onsubmit={join}>
			<label class="field">{text.join.name}<input type="text" bind:value={name} autocomplete="nickname" maxlength="40" required aria-describedby="name-help" /></label>
			<p class="note" id="name-help">{text.join.help}</p>
			<button type="submit" class="action main" aria-disabled={busy}>{text.join.go}</button>
			<p role="alert">{problem || (failed ? text.failed : '')}</p>
		</form>
		<p>{text.join.here(number(look.people))}</p>
		<Rules {text} />
	</div>
{:else if look}
	{@render message(text.gone.title, text.gone.text)}
{:else}
	<div class="night">
		<h1>{text.title}</h1>
		<p role="status">{failed ? text.failed : problem || (live && !live.online ? text.offline : text.loading)}</p>
		{#if failed || problem}<button type="button" class="action main" onclick={open}>{text.retry}</button>{/if}
	</div>
{/if}

<style>
	form {
		max-width: 560px;
	}

	form button {
		width: 100%;
	}
</style>
