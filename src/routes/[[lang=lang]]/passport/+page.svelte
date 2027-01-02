<script lang="ts">
	import { onMount } from 'svelte';
	import Head from '#lib/site/Head.svelte';
	import { tried, withElsewhere } from '#lib/seven/badge.ts';
	import Badge from '#lib/seven/Badge.svelte';
	import { askLichess, readUsername, type Answer } from '#lib/seven/lichess.ts';
	import { nextVariant } from '#lib/seven/neighbours.ts';
	import { seven } from '#lib/seven/seven.svelte.ts';
	import ShareBadge from '#lib/seven/ShareBadge.svelte';
	import { lang, number, to, words } from '#lib/text/index.ts';
	import { languages } from '#lib/text/languages.ts';
	import { firstGames } from '#lib/variants/first.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const text = $derived(data.words.passport);
	const t = $derived(words());

	let typed = $state('');
	/** The button does nothing until the page is running. */
	let ready = $state(false);
	let busy = $state(false);
	/** Lichess asked us to wait, so the button does nothing until then. */
	let waiting = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;
	let problem = $state('');
	let found: Extract<Answer, { kind: 'found' }> | undefined = $state.raw();
	let saved = $state(false);

	async function look(event: SubmitEvent) {
		event.preventDefault();
		if (busy || waiting) return;
		found = undefined;
		saved = false;
		const name = readUsername(typed);
		problem = name ? '' : text.badName;
		if (!name) return;
		busy = true;
		const answer = await askLichess(name);
		busy = false;
		if (answer.kind === 'found') return void (found = answer);
		problem = text[answer.kind];
		if (answer.kind !== 'wait') return;
		waiting = true;
		timer = setTimeout(() => ((waiting = false), (problem = '')), answer.until - Date.now());
	}
	onMount(() => {
		ready = true;
		return () => clearTimeout(timer);
	});

	const played = $derived(found?.played ?? []);
	/** With the outlines this name would add. Nothing is kept until they ask. */
	const badge = $derived(withElsewhere(seven.badge, played.map(({ variant }) => variant)));
	const next = $derived(nextVariant(badge, firstGames[lang()].first));
	const count = $derived(number(tried(badge)));
	const sentence = $derived.by(() => {
		const parts = played.map(({ variant, games }, index) => text.part(number(games), t.variants[variant], games, index === 0));
		return text.played(new Intl.ListFormat(languages[lang()].tag).format(parts), 7 - played.length);
	});

	function save() {
		seven.addElsewhere(played.map(({ variant }) => variant));
		saved = true;
	}
</script>

<Head title={text.title} description={text.description} image="home" hidden />

<main id="main" tabindex="-1">
	<h1>{text.title}</h1>
	<p>{text.intro}</p>

	<form onsubmit={look}>
		<label for="name">{text.name}</label>
		<div class="row">
			<input id="name" bind:value={typed} autocomplete="off" autocapitalize="none" spellcheck="false" maxlength="100" aria-describedby="privacy" />
			<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
			<button type="submit" class="action main" aria-disabled={!ready || busy || waiting}>{text.look}</button>
		</div>
		<p class="small" id="privacy">{text.privacy}</p>
	</form>

	<div aria-live="polite">
		{#if busy}<p>{text.looking}</p>{/if}
		{#if problem}<p class="problem">{problem}</p>{/if}
		{#if found}
			<section>
				<div class="badge"><Badge {badge} named /></div>
				<div>
					<h2 translate="no">{found.name}</h2>
					{#if played.length}
						<p>{sentence}</p>
						<p class="total">{text.total(count)}</p>
						{#if tried(badge) > played.length}<p>{text.withHere}</p>{/if}
						{#each played as { variant, level } (variant)}
							{#if level !== undefined}<p>{text.level(t.variants[variant], number(level + 1))}</p>{/if}
						{/each}
					{:else}
						<p>{text.none}</p>
					{/if}
					<p class="small">{text.only}</p>
				</div>
			</section>
		{/if}
	</div>

	{#if found}
		<div class="actions">
			<!-- A full load, because that page is sent with its own headers. See usesEngine in links.ts. -->
			{#if next}<a class="action main" href={to(`/play/${next}`)} data-sveltekit-reload>{t.rules[next].play}</a>{/if}
			{#if played.length}
				<button type="button" class="action" aria-disabled={saved} onclick={() => saved || save()}>{text.save}</button>
				<ShareBadge text={data.words} {badge} title={data.words.progress(count)} path="/passport" />
			{/if}
		</div>
		<p aria-live="polite">{#if saved}{text.savedToBadge} <a href={to('/you')}>{data.words.see}</a>{/if}</p>
	{/if}

	<p class="small">{text.anyone}</p>
	<p class="small">{text.nothingKept}</p>
</main>

<style>
	main {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 24px 16px 48px;
	}

	h1 {
		font-size: clamp(36px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	h2 {
		font-size: clamp(24px, 2.4vw, 32px);
		overflow-wrap: anywhere;
	}

	p {
		max-width: 38em;
		margin: 16px 0 0;
	}

	.small {
		font-size: 15px;
	}

	form {
		max-width: 560px;
		margin-top: 24px;
	}

	label {
		display: block;
		margin-bottom: 8px;
		font-weight: 600;
	}

	.row {
		display: flex;
		gap: 8px;
	}

	input {
		box-sizing: border-box;
		flex: 1;
		min-width: 0;
		min-height: 52px;
		padding: 0 12px;
		border: 1px solid #000;
		border-radius: 0;
		background: #fff;
		color: #000;
		font: inherit;
	}

	.problem {
		padding: 12px 16px;
		border: 3px solid #000;
	}

	section {
		display: grid;
		gap: 16px;
		margin-top: 32px;
	}

	.badge {
		width: 100%;
		max-width: 260px;
	}

	.total {
		font-size: 22px;
		font-weight: 700;
	}

	.actions {
		margin-top: 20px;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button[aria-disabled='true'] {
		border-color: #999;
		background: #fff;
		color: #767676;
		cursor: default;
	}

	:is(button, input):focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (min-width: 860px) {
		main {
			padding: 64px 40px 88px;
		}

		section {
			grid-template-columns: 260px 1fr;
			align-items: center;
			gap: 40px;
		}
	}
</style>
