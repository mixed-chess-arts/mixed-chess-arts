<!-- What a match is, and the two ways to start one. -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import { TooMany } from '#lib/challenge/line.ts';
	import { randomText } from '#lib/challenge/protocol.ts';
	import { cleanName } from '#lib/players/person.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { to } from '#lib/text/index.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import HowItGoes from './HowItGoes.svelte';
	import NameBox from './NameBox.svelte';
	import FormatChoice from './FormatChoice.svelte';
	import { keepMatch, makeMatch } from './online.svelte.ts';
	import type { Format } from './settings.ts';

	let { text, shared }: { text: MatchText; shared: ChallengeText } = $props();

	let name = $state('');
	let format: Format = $state('normal');
	let making = $state(false);
	let badName = $state('');
	let problem = $state('');

	async function make(event: SubmitEvent) {
		event.preventDefault();
		if (making) return;
		const clean = cleanName(name);
		badName = clean ? '' : text.friend.badName;
		problem = '';
		if (!clean) return;
		making = true;
		try {
			const secret = randomText(32);
			const id = await makeMatch(format, clean, secret);
			keepMatch(id, secret, clean);
			await goto(to(`/match/${id}`));
		} catch (error) {
			if (!(error instanceof TooMany)) console.error(error);
			problem = error instanceof TooMany ? shared.tooMany : text.failed;
			making = false;
		}
	}
</script>

<h1>{text.title}</h1>
<p class="intro">{text.intro}</p>

<div class="ways">
	<section aria-labelledby="practice">
		<h2 id="practice">{text.practice.title}</h2>
		<p>{text.practice.text}</p>
		<!-- A full load, because that page is sent with its own headers. See usesEngine in links.ts. -->
		<a class="action main" href={to('/match/practice')} data-sveltekit-reload>{text.practice.go}</a>
	</section>
	<section aria-labelledby="friend">
		<h2 id="friend">{text.friend.title}</h2>
		<p>{text.friend.text}</p>
		<form onsubmit={make}>
			<FormatChoice {text} bind:value={format} />
			<NameBox {text} problem={badName} bind:value={name} />
			<button type="submit" class="action main" aria-disabled={making}>{making ? text.friend.making : text.friend.make}</button>
			<p role="alert">{problem}</p>
		</form>
	</section>
</div>

<HowItGoes {text} />

<style>
	h1 {
		font-size: clamp(36px, 6vw, 72px);
		letter-spacing: -0.02em;
	}

	h2 {
		font-size: 26px;
	}

	p {
		margin: 12px 0 0;
	}

	.intro {
		max-width: 32em;
		font-size: 19px;
	}

	.ways {
		display: grid;
		gap: 40px;
		margin-top: 40px;
	}

	.action {
		width: 100%;
		margin-top: 20px;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (min-width: 860px) {
		.ways {
			grid-template-columns: 1fr 1fr;
			gap: 72px;
		}
	}
</style>
