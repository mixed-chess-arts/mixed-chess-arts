<!-- One game on the analysis board. The page makes a new one of these for each game it opens. -->
<script lang="ts">
	import { onMount, untrack, type Snippet } from 'svelte';
	import logo from '#lib/assets/favicon.svg';
	import type { BoardVariant } from '#lib/board/shapes.ts';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import { forgetEngine, isCancelled, loadEngine, type Line } from '#lib/engine/index.ts';
	import GameScreen from '#lib/play/GameScreen.svelte';
	import type { Rules, Side } from '#lib/rules/index.ts';
	import type { AnalysisText } from '#lib/text/analysis/en.ts';
	import { number, words } from '#lib/text/index.ts';
	import { pieceName } from '#lib/text/pieces.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import CleanView from './CleanView.svelte';
	import EnginePanel, { type EngineState } from './EnginePanel.svelte';
	import type { Explorer } from './explorer.svelte.ts';
	import { readLines, type Reading } from './lines.ts';
	import MoveList from './MoveList.svelte';
	import { moveNames } from './names.ts';
	import { count, writeLink } from './open.ts';
	import { drawPicture, pictureShapes, type PictureShape } from './picture.ts';
	import Steps from './Steps.svelte';
	import { findTurningPoints, type TurningPoint } from './turning.ts';
	import { forVideo } from './video.ts';

	const t = $derived(words());
	interface Props {
		text: AnalysisText;
		rules: Rules;
		explorer: Explorer;
		/** Moves that were left out when it was opened. */
		left: number;
		intro: Snippet;
		children: Snippet;
	}

	let { text, rules, explorer, left, intro, children }: Props = $props();

	// The page makes a new component for each game, so these never change.
	const { record } = untrack(() => explorer);
	const variant: BoardVariant = record.variant;
	const other = (side: Side): Side => (side === 'white' ? 'black' : 'white');

	let orientation: Side = $state('white');
	let clean = $state(false);
	let statusBox: HTMLElement | undefined = $state.raw();
	const now = $derived(explorer.now);
	const pass = $derived(now.moves.find((move) => move.kind === 'pass'));
	const first = $derived(explorer.at % 2 === 0 ? now.turn : other(now.turn));

	/** Running out of time and resigning leave no mark on the board, so say so at the end of the game. */
	const ended = $derived.by(() => {
		const { result } = record;
		if (!result || now.status.over || explorer.branch !== null || explorer.at !== explorer.moves.length) return '';
		const how = t.endReason(result.reason, result.winner, now.turn, pieceName(t, variant, 'p'), false, 3, variant);
		return text.ended(`${how} ${result.winner ? t.play.wins(result.winner) : t.play.draw}`);
	});

	/** This button goes away once pressed, so put the keyboard somewhere useful first. */
	function backToGame() {
		statusBox?.focus();
		explorer.back();
	}

	function keydown(event: KeyboardEvent) {
		// The board has its own arrow keys, and so do boxes you type in and groups of choices.
		const target = event.target as Element | null;
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
		if (target?.closest?.('textarea, input, select, [role=grid]')) return;
		const to = { ArrowLeft: explorer.at - 1, ArrowRight: explorer.at + 1, Home: 0, End: explorer.moves.length }[event.key];
		if (to === undefined) return;
		event.preventDefault();
		explorer.go(to);
	}

	// ---- The engine ----

	/** How long it thinks about one position. */
	const thinking = 8000;
	let on = $state(false);
	let hidden = $state(false);
	let asking: Extract<EngineState, 'loading' | 'working' | 'done' | 'failed'> = $state('loading');
	let lines: readonly Reading[] = $state.raw([]);
	let depth = $state(0);
	let chance = $state(0.5);
	/** Goes up to ask again after something went wrong. */
	let attempt = $state(0);
	let ready = false;
	/** How many positions the search for turning points has done, or null when there is none. */
	let progress = $state<number | null>(null);

	const engineNow: EngineState = $derived(!on ? 'off' : progress !== null ? 'paused' : now.status.over ? 'over' : asking);

	// $effect runs again when something it read changes, and calls what it returned first. So a new
	// position, another tab or leaving the page all stop the engine.
	$effect(() => {
		void [now, attempt];
		if (!on || hidden || progress !== null || now.status.over) return;
		const cancel = new AbortController();
		untrack(() => ask(cancel.signal));
		return () => {
			cancel.abort();
			lines = [];
		};
	});

	async function ask(signal: AbortSignal) {
		const history = explorer.moves.slice(0, explorer.at);
		asking = ready ? 'working' : 'loading';
		const game = rules.newGame(variant, record.start);
		for (const move of history) game.play(move);
		const show = (found: Line[]) => {
			if (signal.aborted) return;
			lines = readLines(game, found);
			depth = found[0]?.depth ?? 0;
			if (lines.length) chance = lines[0].chance;
		};
		try {
			const engine = await loadEngine();
			if (signal.aborted) return;
			ready = true;
			asking = 'working';
			show(await engine.analyse({ variant, start: record.start, history }, { milliseconds: thinking, signal, onprogress: show }));
			asking = 'done';
		} catch (error) {
			if (!signal.aborted) broke(error);
		} finally {
			game.dispose();
		}
	}

	function broke(error: unknown) {
		if (isCancelled(error)) return;
		console.error(error);
		forgetEngine();
		ready = false;
		asking = 'failed';
	}

	const arrow = $derived(lines.length ? (now.moves.find((move) => move.uci === lines[0].moves[0]) ?? null) : null);

	// ---- Turning points ----

	let points = $state.raw<readonly TurningPoint[] | null>(null);
	let searchFailed = $state(false);
	let search: AbortController | undefined;
	/** The game it looked through. An empty board's game can grow afterwards, and then the marks are old. */
	let searched: readonly string[] = $state.raw([]);
	const found = $derived(searched === explorer.game ? points : null);

	async function findPoints() {
		const { signal } = (search = new AbortController());
		const history = [...explorer.game];
		searched = explorer.game;
		points = null;
		searchFailed = false;
		progress = 0;
		try {
			const engine = await loadEngine();
			signal.throwIfAborted();
			ready = true;
			points = await findTurningPoints(engine, rules, { variant, start: record.start, history }, {
				signal,
				ready: visible,
				onprogress: (done) => !signal.aborted && (progress = done)
			});
		} catch (error) {
			if (!signal.aborted && !isCancelled(error)) {
				broke(error);
				searchFailed = true;
			}
		} finally {
			if (search?.signal === signal) progress = null;
		}
	}

	/** Waits until this tab is the one on screen. */
	const visible = () =>
		new Promise<void>((resolve) => {
			if (!document.hidden) return resolve();
			document.addEventListener('visibilitychange', () => resolve(), { once: true });
		});

	/** Such as `12… Nf6`. */
	const gameNames = $derived(moveNames(rules, variant, record.start, searched));
	function moveLabel(at: number): string {
		const { number: turn, side } = count(first, at - 1);
		return `${turn}${side === 'white' ? '.' : '…'} ${gameNames[at - 1] ?? t.play.pass}`;
	}

	function goToPoint(at: number) {
		explorer.back();
		explorer.go(at);
	}

	onMount(() => {
		hidden = document.hidden;
		return () => search?.abort();
	});

	// ---- Sharing and videos ----

	/** What the last button did. A new object is said again. */
	let news: { where: 'share' | 'video'; text: string } | null = $state.raw(null);

	async function copy(where: 'share' | 'video', what: string) {
		try {
			await navigator.clipboard.writeText(what);
			news = { where, text: text.share.copied };
		} catch {
			news = { where, text: text.share.failed };
		}
	}

	/** The moves on show. Once they leave the game, how the game ended is no longer true of them. */
	function link(): string {
		const status = statusAtEnd();
		const own = explorer.branch === null && explorer.moves.length === record.moves.length ? record.result : null;
		const result = status.over ? { winner: status.winner, reason: status.reason } : own;
		const shared = explorer.branch === null && record.moves.length ? record : { ...record, from: 'analysis' as const };
		return location.origin + location.pathname + writeLink({ ...shared, moves: [...explorer.moves], result });
	}

	/** What ffish says after the last move on show, wherever in the game we are. */
	function statusAtEnd() {
		const game = rules.newGame(variant, record.start);
		for (const move of explorer.moves) game.play(move);
		const status = game.status();
		game.dispose();
		return status;
	}

	async function savePicture(shape: PictureShape) {
		try {
			const { status } = now;
			const blob = await drawPicture(
				{ variant, fen: now.fen, orientation, characters: charactersFor(variant), lastMove: now.lastMove, blast: now.blast, arrow, check: status.check ? now.turn : null },
				shape,
				{
					title: t.variants[variant],
					caption: !status.over ? t.play.toMove(now.turn) : status.winner ? t.play.wins(status.winner) : t.play.draw,
					site: t.siteName,
					symbol: symbols[variant],
					logo
				}
			);
			const address = URL.createObjectURL(blob);
			const { width, height } = pictureShapes[shape];
			Object.assign(document.createElement('a'), { href: address, download: `${variant}-${explorer.at}-${width}x${height}.png` }).click();
			setTimeout(() => URL.revokeObjectURL(address), 10_000);
			news = { where: 'video', text: text.video.saved };
		} catch (error) {
			console.error(error);
			news = { where: 'video', text: text.video.failed };
		}
	}
</script>

<svelte:window onkeydown={keydown} />
<svelte:document onvisibilitychange={() => (hidden = document.hidden)} />

{#snippet said(where: 'share' | 'video')}
	<p class="said" aria-live="polite">{#key news}{news?.where === where ? news.text : ''}{/key}</p>
{/snippet}

<div class="analysis">
	<GameScreen {variant} {now} {orientation} {arrow} {intro} bind:statusBox onmove={(uci) => explorer.play(uci)}>
		{#snippet actions()}
			<Steps {text} at={explorer.at} last={explorer.moves.length} ongo={(at) => explorer.go(at)}>
				<button type="button" class="flip" onclick={() => (orientation = other(orientation))}>{t.play.flip}</button>
			</Steps>
			{#if variant === 'janggi' || explorer.branch !== null}
				<div class="actions more">
					{#if variant === 'janggi'}
						<button type="button" class="action" aria-disabled={!pass} onclick={() => pass && explorer.play(pass.uci)}>{t.play.pass}</button>
					{/if}
					{#if explorer.branch !== null}<button type="button" class="action main" onclick={backToGame}>{text.moves.back}</button>{/if}
				</div>
			{/if}
			{#if ended}<p>{ended}</p>{/if}
			{#if left && explorer.branch === null && explorer.at === explorer.moves.length}<p>{text.leftOut(left)}</p>{/if}
		{/snippet}

		<section>
			<MoveList {text} names={explorer.names} {first} at={explorer.at} branch={explorer.branch} marks={found?.map(({ at }) => at) ?? []} onpick={(at) => explorer.go(at)} />
			<p class="note">{text.keys}</p>
		</section>

		<section>
			<EnginePanel
				{text}
				now={engineNow}
				{lines}
				{depth}
				{chance}
				ontoggle={() => (on = !on)}
				onretry={() => attempt++}
				onfollow={(moves) => explorer.follow(moves)}
			/>
		</section>

		<section>
			<h2>{text.turning.title}</h2>
			{#if progress !== null}
				<p>{text.turning.progress(number(progress), number(searched.length + 1))}</p>
				<progress value={progress} max={searched.length + 1} aria-label={text.turning.find}></progress>
			{:else if searchFailed}
				<p>{text.engine.failed}</p>
			{:else if !found}
				<p>{text.turning.intro}</p>
			{/if}
			<div aria-live="polite">{#if found && !found.length}<p>{text.turning.none}</p>{/if}</div>
			{#if found?.length}
				<ol class="points">
					{#each found as { at, before, after } (at)}
						<li>
							<button type="button" onclick={() => goToPoint(at)}>
								<strong translate="no">{moveLabel(at)}</strong>
								{text.turning.change(number(Math.round(before * 100)), number(Math.round(after * 100)))}
							</button>
						</li>
					{/each}
				</ol>
			{/if}
			<button
				type="button"
				class="action"
				aria-disabled={!explorer.game.length}
				onclick={() => (progress !== null ? search?.abort() : explorer.game.length && findPoints())}
			>
				{progress !== null ? text.turning.cancel : text.turning.find}
			</button>
		</section>

		<div class="style"><StyleSwitch {variant} /></div>

		<section>
			<h2>{text.share.title}</h2>
			<p>{text.share.linkNote}</p>
			<div class="actions">
				<button type="button" class="action" onclick={() => copy('share', link())}>{text.share.link}</button>
				<button type="button" class="action" onclick={() => copy('share', now.fen)}>{text.share.position}</button>
			</div>
			{@render said('share')}
		</section>

		<section>
			<h2>{text.video.title}</h2>
			<div class="actions">
				<button type="button" class="action" onclick={() => savePicture('wide')}>{text.video.wide} <span class="size" translate="no">1920 × 1080</span></button>
				<button type="button" class="action" onclick={() => savePicture('tall')}>{text.video.tall} <span class="size" translate="no">1080 × 1920</span></button>
				<button type="button" class="action" onclick={() => (clean = true)}>{text.video.clean}</button>
			</div>
			<p>{text.video.copyNote}</p>
			<div class="actions">
				<button
					type="button"
					class="action"
					aria-disabled={explorer.at === explorer.moves.length}
					onclick={() => explorer.at < explorer.moves.length && copy('video', forVideo(variant, now.fen, explorer.moves.slice(explorer.at)))}
				>
					{text.video.copy}
				</button>
			</div>
			{@render said('video')}
		</section>

		{@render children()}
	</GameScreen>
</div>

{#if clean}
	<CleanView
		{text}
		{variant}
		{now}
		{orientation}
		at={explorer.at}
		last={explorer.moves.length}
		ongo={(at) => explorer.go(at)}
		onmove={(uci) => explorer.play(uci)}
		onclose={() => (clean = false)}
	/>
{/if}

<style>
	section {
		margin-top: 28px;
	}

	.style:not(:empty) {
		margin-top: 28px;
	}

	/* The panel is long, so on a wide screen the board stays in view beside it. */
	@media (min-width: 860px) {
		.analysis :global(.table > .board) {
			position: sticky;
			top: 24px;
			align-self: start;
		}
	}

	h2 {
		margin-bottom: 8px;
		font-size: 20px;
	}

	p {
		margin: 8px 0;
	}

	.note {
		font-size: 15px;
	}

	.said {
		min-height: 26px;
		margin-bottom: 0;
	}

	.more {
		margin-top: 8px;
	}

	.action,
	.flip {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.action {
		flex: 1 1 auto;
		gap: 4px 8px;
		flex-wrap: wrap;
	}

	.flip {
		flex: 2 1 88px;
		min-height: 52px;
		padding: 0 6px;
		border: 1px solid #000;
		background: #fff;
		color: #000;
		line-height: 1.2;
	}

	.size {
		font-weight: 400;
		white-space: nowrap;
	}

	button[aria-disabled='true'] {
		border-color: #999;
		color: #767676;
		cursor: default;
	}

	button:focus-visible {
		position: relative;
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	progress {
		display: block;
		box-sizing: border-box;
		width: 100%;
		height: 20px;
		margin: 8px 0;
		border: 1px solid #000;
		background: #fff;
		accent-color: #000;
		appearance: none;
	}

	progress::-webkit-progress-bar {
		background: #fff;
	}

	progress::-webkit-progress-value {
		background: #000;
	}

	progress::-moz-progress-bar {
		background: #000;
	}

	.points {
		margin: 8px 0;
		padding: 0;
		list-style: none;
	}

	.points button {
		box-sizing: border-box;
		width: 100%;
		min-height: 52px;
		margin-bottom: -1px;
		padding: 12px;
		border: 1px solid #000;
		background: #fff;
		color: #000;
		font: inherit;
		text-align: left;
		cursor: pointer;
	}
</style>
