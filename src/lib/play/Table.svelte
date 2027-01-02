<!-- A game with its status and buttons, for two people or against the computer. -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import AnalyseLink from '#lib/analysis/AnalyseLink.svelte';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import type { BoardVariant } from '#lib/board/shapes.ts';
	import { forgetEngine, isCancelled, levelsFor, loadEngine, pickMove } from '#lib/engine/index.ts';
	import { keep, recall } from '#lib/saving/index.ts';
	import { janggiStart, loadRules, type Game, type Side } from '#lib/rules/index.ts';
	import { otherSide } from '#lib/rules/types.ts';
	import AfterGame from '#lib/seven/AfterGame.svelte';
	import { words } from '#lib/text/index.ts';
	import GameScreen from './GameScreen.svelte';
	import { Match } from './match.svelte.ts';

	const t = $derived(words());
	interface Props {
		/** Fixed for the life of the component. Moving to another variant is a full page load. */
		variant: BoardVariant;
		/** Play the computer. It works only on pages under /play. Leave out for two people sharing the screen. */
		computer?: boolean;
		// A snippet is a piece of markup passed in by the parent, like a render prop.
		intro: Snippet;
		extra?: Snippet;
	}

	let { variant, computer, intro, extra }: Props = $props();

	/** Where someone who knows the game starts: level 3, counted from 0. Level 1 would be dull. */
	const experienced = 2;

	let match: Match | undefined = $state.raw();
	let failed = $state(false);
	let orientation: Side = $state('white');
	const levels = $derived(levelsFor(variant));
	/** Counted from 0, as in `levels`. */
	let level = $state(0);
	/** Whether they have said if they know the game. Until the page is running, we can't know. */
	let answered = $state(true);
	/** While the engine loads and works out its first reply. */
	let preparing = $state(false);
	let engineReady = false;
	let statusBox: HTMLElement | undefined = $state.raw();
	let closed = false;

	// The page is built ahead of time, but ffish only runs in the browser. onMount is browser-only.
	onMount(() => {
		recallLevel();
		load();
		return () => {
			closed = true;
			match?.dispose();
		};
	});

	const levelKey = $derived(`level-${variant}`);

	/** Someone who has chosen a level for this variant before gets it again, and is not asked. */
	function recallLevel() {
		if (!computer) return;
		const saved = recall(levelKey);
		answered = !!saved && Number(saved) in levels;
		if (answered) level = Number(saved);
	}

	function pickLevel(chosen: number) {
		level = chosen;
		answered = true;
		keep(levelKey, String(chosen));
	}

	/** The question goes away once answered, so put the keyboard somewhere useful first. */
	function answer(chosen: number) {
		statusBox?.focus();
		pickLevel(chosen);
	}

	async function load() {
		failed = false;
		try {
			const rules = await loadRules();
			if (!closed) match = new Match(t, rules, variant, computer ? { side: 'black', choose: askEngine } : undefined);
		} catch (error) {
			console.error(error);
			failed = true;
		}
	}

	/** Loads the engine the first time it is needed, so just looking at the page stays quick. */
	async function askEngine(game: Game, signal: AbortSignal): Promise<string> {
		const position = { variant: game.variant, start: game.start, history: game.history(), legal: game.legalMoves().map((move) => move.uci) };
		try {
			preparing = !engineReady;
			const move = await pickMove(await loadEngine(), position, levels[level], { signal });
			engineReady = true;
			return move;
		} catch (error) {
			if (!isCancelled(error)) {
				forgetEngine();
				engineReady = false;
			}
			throw error;
		} finally {
			preparing = false;
		}
	}

	function newGame() {
		if (match?.now.lastMove && mayRestart(match)) match.restart();
	}

	/** This button disappears once pressed, so put the keyboard somewhere useful first. */
	function retry() {
		statusBox?.focus();
		if (failed) load();
		else match?.retry();
	}

	function swapSides() {
		if (!match?.computer || !mayRestart(match)) return;
		orientation = match.computer;
		match.restart(otherSide(match.computer));
	}

	function mayRestart({ now }: Match): boolean {
		return !now.canUndo || now.status.over || confirm(t.play.confirmNewGame);
	}

	// Janggi: before you move, you may swap the horse and elephant on either side.
	const swaps = $state({ white: { a: false, i: false }, black: { a: false, i: false } });
	const choosing = $derived(variant === 'janggi' && !!match && !match.now.canUndo && !match.now.status.over);
	/** Left and right are as you see them, so they trade places when the board turns. */
	const swapButtons = $derived.by(() => {
		if (!choosing) return [];
		const sides: Side[] = computer && match?.computer ? [otherSide(match.computer)] : ['white', 'black'];
		const ends = orientation === 'white' ? (['a', 'i'] as const) : (['i', 'a'] as const);
		return sides.flatMap((side) =>
			ends.map((end, index) => ({ side, end, label: t.play.swap(computer ? null : side, index === 0 ? 'left' : 'right') }))
		);
	});

	function swap(side: Side, end: 'a' | 'i') {
		swaps[side][end] = !swaps[side][end];
		match?.restart(match.computer, janggiStart(swaps));
	}

	const pass = $derived(match?.now.moves.find((move) => move.kind === 'pass'));

	/** What only this page knows. Otherwise the screen says whose turn it is, or who won. */
	const headline = $derived.by(() => {
		if (failed) return t.play.failed;
		if (!match) return undefined;
		if (match.stuck) return t.play.stuck;
		if (!computer) return undefined;
		const { status } = match.now;
		if (!status.over) {
			if (status.turn !== match.computer) return t.play.yourMove;
			return preparing ? t.play.preparing : t.play.thinking(status.turn);
		}
		if (!status.winner) return undefined;
		return status.winner === match.computer ? t.play.youLose : t.play.youWin;
	});
	const over = $derived(match?.now.status.over ?? false);
	/** The finished game, for the analysis board. */
	const finished = $derived.by(() => {
		if (!over || !match) return null;
		const person = { kind: 'person' } as const;
		const player = (side: Side) => (match?.computer === side ? ({ kind: 'computer', level } as const) : person);
		return match.record({ players: { white: player('white'), black: player('black') }, from: computer ? 'computer' : 'friend' });
	});
</script>

<GameScreen {variant} now={match?.now} {orientation} {headline} {intro} quiet={preparing} bind:statusBox onmove={(uci) => match?.play(uci)}>
	{#snippet actions()}
		{#if !answered && !match?.now.canUndo}
			<fieldset class="ask">
				<legend>{t.play.experience.ask}</legend>
				<div class="buttons">
					<button type="button" onclick={() => answer(0)}>{t.play.experience.new}</button>
					<button type="button" onclick={() => answer(experienced)}>{t.play.experience.played}</button>
				</div>
			</fieldset>
		{/if}
		<div class="buttons">
			{#if failed}
				<button type="button" class="main" onclick={retry}>{t.play.retry}</button>
			{:else}
				{#if match?.stuck}
					<button type="button" class="main" onclick={retry}>{t.play.retry}</button>
				{/if}
				<!-- aria-disabled, not disabled: a disabled button drops the keyboard's place on the page. -->
				<button type="button" aria-disabled={!match?.now.canUndo} onclick={() => match?.undo()}>{t.play.undo}</button>
				{#if variant === 'janggi'}
					<button type="button" aria-disabled={!pass} onclick={() => pass && match?.play(pass.uci)}>{t.play.pass}</button>
				{/if}
				{#if !computer}
					<button type="button" disabled={!match} onclick={() => (orientation = otherSide(orientation))}>
						{t.play.flip}
					</button>
				{/if}
				<button type="button" class={{ main: over }} aria-disabled={!match?.now.lastMove} onclick={newGame}>
					{t.play.newGame}
				</button>
				{#if computer}
					<button type="button" disabled={!match} onclick={swapSides}>{t.play.playAs(match?.computer ?? 'black')}</button>
				{/if}
			{/if}
		</div>
		{#if finished}<p><AnalyseLink record={finished} /></p>{/if}
		<AfterGame shown={!!finished} />
	{/snippet}

	{#if choosing}
		<fieldset>
			<legend>{t.play.setup}</legend>
			<div class="buttons">
				{#each swapButtons as { side, end, label } (side + end)}
					<button type="button" aria-pressed={swaps[side][end]} onclick={() => swap(side, end)}>{label}</button>
				{/each}
			</div>
		</fieldset>
	{/if}
	{#if computer}
		<!-- A new level counts from the computer's next move, so there is no need to start again. -->
		<fieldset>
			<legend>{t.play.level}</legend>
			<div class="levels">
				{#each levels as _, index (index)}
					<label><input type="radio" name="level" value={index} checked={level === index} onchange={() => pickLevel(index)} /><span>{index + 1}</span></label>
				{/each}
			</div>
			<p aria-live="polite">{t.play.levels[levels[level].text]}</p>
		</fieldset>
	{/if}
	<div class="style"><StyleSwitch {variant} /></div>
	{#if extra}
		<div class="extra">{@render extra()}</div>
	{/if}
</GameScreen>

<style>
	.style:not(:empty) {
		margin-top: 20px;
	}

	.extra {
		margin-top: 28px;
	}

	.buttons {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
	}

	button {
		flex: 1 1 auto;
		min-height: 52px;
		padding: 0 14px;
		border: 1px solid #000;
		background: #fff;
		color: #000;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button.main {
		background: #000;
		color: #fff;
	}

	button:disabled,
	button[aria-disabled='true'] {
		border-color: #999;
		color: #767676;
		cursor: default;
	}

	button[aria-pressed='true'] {
		background: #000;
		color: #fff;
	}

	fieldset {
		margin: 24px 0 0;
		padding: 0;
		border: 0;
	}

	.ask {
		margin: 0 0 20px;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-weight: 600;
	}

	fieldset p {
		margin: 8px 0 0;
	}

	.levels {
		display: grid;
		grid-template-columns: repeat(5, 1fr);
		gap: 8px;
	}

	label {
		position: relative;
		cursor: pointer;
	}

	/* The real radio button covers the box unseen, so taps, keys and screen readers all work. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	label span {
		box-sizing: border-box;
		display: grid;
		place-items: center;
		height: 48px;
		border: 1px solid #000;
		font-weight: 600;
	}

	input:checked + span {
		background: #000;
		color: #fff;
	}

	input:focus-visible + span {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	/* High contrast mode drops backgrounds, which would hide what is chosen. */
	@media (forced-colors: active) {
		input:checked + span,
		button[aria-pressed='true'] {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
