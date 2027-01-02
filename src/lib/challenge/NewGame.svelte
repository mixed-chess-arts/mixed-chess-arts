<!-- Picks a variant, a side and a time, and makes the link. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { goto } from '$app/navigation';
	import Choices from '#lib/site/Choices.svelte';
	import { firstGame } from '#lib/variants/first.ts';
	import { isPlayable, playable, type PlayableVariant } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { lang, number, to, words } from '#lib/text/index.ts';
	import { keepSecret, makeGame, TooMany } from './line.ts';
	import { randomText, timeIds, times, type Time } from './protocol.ts';

	let { text }: { text: ChallengeText } = $props();
	const t = $derived(words());

	let variant: PlayableVariant = $state(firstGame(lang()).first);
	let side: 'white' | 'black' | 'random' = $state('random');
	let time: Time = $state('10+5');
	let making = $state(false);
	let problem = $state('');

	// A link such as /g/new?variant=janggi starts on that variant.
	onMount(() => {
		const wanted = new URLSearchParams(location.search).get('variant');
		if (wanted && isPlayable(wanted)) variant = wanted;
	});

	const timeName = (id: Time) => {
		const length = times[id];
		return length ? text.time(number(length[0]), number(length[1])) : text.noClock;
	};

	async function make(event: SubmitEvent) {
		event.preventDefault();
		if (making) return;
		making = true;
		problem = '';
		try {
			const secret = randomText(32);
			const mine = side === 'random' ? (crypto.getRandomValues(new Uint8Array(1))[0] % 2 ? 'white' : 'black') : side;
			const id = await makeGame({ variant, time, side: mine, secret });
			keepSecret(id, secret);
			await goto(to(`/g/${id}`));
		} catch (error) {
			if (!(error instanceof TooMany)) console.error(error);
			problem = error instanceof TooMany ? text.tooMany : text.failed;
			making = false;
		}
	}
</script>

<form onsubmit={make}>
	<h1>{text.title}</h1>
	<p>{text.make.intro}</p>

	<Choices
		title={text.make.variant}
		name="variant"
		columns={2}
		options={playable.map((value) => ({ value, label: t.variants[value], picture: symbols[value] }))}
		bind:value={variant}
	/>
	<Choices
		title={text.make.side}
		name="side"
		columns={3}
		options={(['random', 'white', 'black'] as const).map((value) => ({ value, label: value === 'random' ? text.make.random : text.sides[value] }))}
		bind:value={side}
	/>
	<Choices title={text.make.time} name="time" columns={3} options={timeIds.map((value) => ({ value, label: timeName(value) }))} bind:value={time} />
	<p class="note">{text.make.timeNote}</p>

	<button type="submit" class="action main" aria-disabled={making}>{making ? text.make.making : text.make.getLink}</button>
	<p role="alert">{problem}</p>
</form>

<style>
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

	.note {
		font-size: 15px;
	}

	button {
		width: 100%;
		margin-top: 28px;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
