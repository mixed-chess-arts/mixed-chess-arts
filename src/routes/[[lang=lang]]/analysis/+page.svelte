<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { replaceState } from '$app/navigation';
	import Analysis from '#lib/analysis/Analysis.svelte';
	import { Explorer } from '#lib/analysis/explorer.svelte.ts';
	import { emptyGame, OpenError, readLink, readPasted, writeLink, type Problem } from '#lib/analysis/open.ts';
	import OpenGame from '#lib/analysis/OpenGame.svelte';
	import type { GameRecord } from '#lib/games/record.ts';
	import GameScreen from '#lib/play/GameScreen.svelte';
	import { loadRules, type Rules, type VariantId } from '#lib/rules/index.ts';
	import Head from '#lib/site/Head.svelte';
	import { lang, number, words } from '#lib/text/index.ts';
	import { firstGames } from '#lib/variants/first.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const t = $derived(words());
	const text = $derived(data.words);

	let rules: Rules | undefined = $state.raw();
	let game: { explorer: Explorer; left: number } | undefined = $state.raw();
	let failed = $state(false);
	/** Why a link or something pasted could not be opened, shown where the visitor is looking. */
	let problem: { from: 'link' | 'paste'; text: string } | null = $state.raw(null);
	const usual = $derived(firstGames[lang()].first);

	onMount(() => {
		load();
		return () => game?.explorer.dispose();
	});

	async function load() {
		failed = false;
		try {
			rules = await loadRules();
		} catch (error) {
			console.error(error);
			failed = true;
			return;
		}
		if (!openAddress()) open(emptyGame(usual));
	}

	/** The skip link changes the address too, to `#main`. A game is always much longer. */
	const holdsGame = () => location.hash.length > 30;

	/** Opens the game in the address. Returns false if there is none, or it can't be opened. */
	function openAddress(): boolean {
		return holdsGame() && attempt('link', () => open(readLink(location.hash)));
	}

	/** Shows a game. If it can't be opened, this throws and the last one stays. */
	function open(record: GameRecord, left = 0) {
		const explorer = new Explorer(t, rules!, record);
		game?.explorer.dispose();
		game = { explorer, left };
	}

	function attempt(from: 'link' | 'paste', run: () => void): boolean {
		problem = null;
		try {
			run();
			return true;
		} catch (error) {
			if (!(error instanceof OpenError)) throw error;
			problem = { from, text: explain(error.problem) };
			return false;
		}
	}

	function explain(why: Problem): string {
		if (why.kind === 'variant') return text.problem.variant(why.name);
		if (why.kind === 'position') return text.problem.position(t.variants[why.variant]);
		if (why.kind === 'move') return text.problem.move(number(why.number), why.side, why.text);
		return text.problem[why.kind];
	}

	/** Keeps the game in the address, so loading the page again brings it back. */
	const remember = (hash: string) => replaceState(location.pathname + hash, {});

	async function show() {
		await tick();
		document.querySelector('main')?.scrollIntoView();
		document.querySelector<HTMLElement>('main')?.focus({ preventScroll: true });
	}

	function openEmpty(variant: VariantId) {
		if (game?.explorer.game.length && !confirm(text.open.confirm)) return;
		problem = null;
		open(emptyGame(variant));
		remember('');
		show();
	}

	function openPasted(pasted: string): boolean {
		return attempt('paste', () => {
			const { record, left } = readPasted(rules!, pasted, game!.explorer.record.variant);
			open(record, left);
			remember(writeLink(record));
			show();
		});
	}
</script>

<svelte:window onhashchange={openAddress} />

<!-- Not in the menu or the sitemap until it is ready. Then take out `hidden` too. -->
<Head title={text.title} description={text.description} image="home" hidden />

{#snippet intro()}
	<h1>{text.title}</h1>
	<p>{text.description}</p>
	{#if problem?.from === 'link'}<p class="problem" role="alert">{problem.text}</p>{/if}
{/snippet}

<main id="main" tabindex="-1">
	{#if rules && game}
		<!-- A new game gets a new component, so nothing is left over from the last one. -->
		{#key game}
			<Analysis {text} {rules} explorer={game.explorer} left={game.left} {intro}>
				<OpenGame
					{text}
					variant={game.explorer.record.variant}
					problem={problem?.from === 'paste' ? problem.text : ''}
					onempty={openEmpty}
					onpaste={openPasted}
				/>
			</Analysis>
		{/key}
	{:else}
		<GameScreen variant={usual} headline={failed ? text.problem.failed : undefined} {intro} onmove={() => {}}>
			{#snippet actions()}
				{#if failed}<button type="button" class="action main" onclick={load}>{t.play.retry}</button>{/if}
			{/snippet}
		</GameScreen>
	{/if}
</main>

<style>
	h1 {
		font-size: clamp(28px, 5vw, 56px);
		letter-spacing: -0.02em;
	}

	p {
		margin: 4px 0 0;
	}

	.problem {
		margin-top: 12px;
		padding: 10px 14px;
		border: 3px solid #000;
		overflow-wrap: anywhere;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
