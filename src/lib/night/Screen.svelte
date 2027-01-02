<!-- For a TV or a stream: the thrones, the boards, the queue and the longest reign. Readable from five metres, with nothing to press. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { boards } from '#lib/board/boards.ts';
	import Diagram from '#lib/board/Diagram.svelte';
	import { boardPictures } from '#lib/board/shapes.ts';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import { clockText, newClock, timeLeft } from '#lib/games/clock.ts';
	import { loadRules, type Rules, type Side } from '#lib/rules/index.ts';
	import type { NightText } from '#lib/text/night/en.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import { Live } from './live.svelte.ts';
	import { speeds } from './night.ts';
	import type { BoardView, BoutView, Named, NightView } from './protocol.ts';
	import QrCode from './QrCode.svelte';

	/** Both are fixed for the life of the component. */
	let { id, text }: { id: string; text: NightText } = $props();
	const t = $derived(words());

	let live: Live<NightView> | undefined = $state.raw();
	let rules: Rules | undefined = $state.raw();
	const view = $derived(live?.view);
	const title = $derived(view?.title);
	let now = $state(0);
	let link = $state('');

	onMount(() => {
		const opened = new Live<NightView>(id, 'screen');
		live = opened;
		link = location.origin + to(`/night/${id}`);
		loadRules().then((loaded) => (rules = loaded), console.error);
		const ticking = setInterval(() => (now = Date.now() + opened.ahead), 250);

		// Keeps the TV awake. A browser lets go of this when the page is hidden, so ask again.
		const stay = () => {
			if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').catch(() => {});
		};
		stay();
		document.addEventListener('visibilitychange', stay);
		return () => {
			document.removeEventListener('visibilitychange', stay);
			clearInterval(ticking);
			opened.dispose();
		};
	});

	const name = (person: Named) => person.name ?? text.guest;
	/** More than this would push the QR code off a TV. */
	const mostWaiting = 5;
	const waiting = $derived(view?.queue.filter(({ out }) => !out) ?? []);

	/** What is on each throne. A game that just ended stays until the next one is called, so people can see how. */
	let shown: (BoutView | null)[] = $state.raw([]);
	$effect(() => {
		const before = untrack(() => shown);
		if (view) shown = view.thrones.map(({ bout }, index) => bout ?? before[index] ?? null);
	});

	function position(board: BoardView | undefined, variant: BoutView['variant']): string {
		const usual = boards[variant!].start;
		if (!board || !rules) return board?.start ?? usual;
		const game = rules.newGame(board.variant, board.start);
		try {
			for (const move of board.moves) game.play(move);
			return game.fen();
		} finally {
			game.dispose();
		}
	}

	function clockOf(bout: BoutView, side: Side): string {
		const [minutes, seconds] = speeds[view!.details.speed];
		const clock = live?.boards[bout.game!]?.clock ?? newClock(minutes, seconds);
		return clockText(timeLeft(clock, side, now));
	}
</script>

{#snippet player(bout: BoutView, person: Named)}
	{const side = $derived(bout.white ? (bout.white === person.id ? 'white' : 'black') : null)}
	<p class="player">
		{#if side}<i class={side}></i><span class="sr-only">{text.sides[side]}</span>{/if}
		<strong>{name(person)}</strong>
		{#if bout.game && side}<span class="clock">{clockOf(bout, side)}</span>{/if}
	</p>
{/snippet}

<div class="screen">
	{#if !view || !live || live.ended}
		<h1>{text.screen.title}</h1>
		<p role="status">{live?.ended ? text[live.ended].title : live && !live.online ? text.offline : text.loading}</p>
	{:else}
		<header>
			<h1 translate="no">{view.details.name}</h1>
			{#if !live.online}<p>{text.offline}</p>{/if}
			{#if view.best}<p>{text.longest}: <strong>{text.reign(name(view.best), number(view.best.defences))}</strong></p>{/if}
		</header>

		<div class="main">
			{#if view.ended}
				<p class="big">{text.host.over}</p>
			{:else if title}
				<section class="title">
					<h2>{text.titles.name(t.variants[title.variant])}</h2>
					{#if title.round}<p>{text.titles.round(number(title.round), number(title.rounds))}</p>{/if}
					<div class="halves">
						<ul>
							{#each title.bouts as { id, players } (id)}<li>{text.versus(name(players[0]), name(players[1]))}</li>{/each}
							{#if title.bye}<li>{text.titles.bye(name(title.bye))}</li>{/if}
						</ul>
						<ol>{#each title.table.slice(0, 12) as row (row.id)}<li><strong>{number(row.points / 2)}</strong> {name(row)}</li>{/each}</ol>
					</div>
				</section>
			{:else}
				<div class={['thrones', { one: view.thrones.length === 1 }]} style="--thrones:{view.thrones.length}">
					{#each view.thrones as { champion, defences, bout }, index (index)}
						{const board = $derived(bout ?? shown[index])}
						<section>
							<h2>{view.thrones.length > 1 ? text.throne(number(index + 1)) : text.rules.title}</h2>
							{#if !champion}
								<p class="big">{text.empty}</p>
							{:else if !bout}
								<p class="big">{name(champion)}</p>
								<p>{text.waiting}. {text.defences(number(defences))}.</p>
							{:else}
								{@render player(bout, bout.players[0])}
								{@render player(bout, bout.players[1])}
								<p>{bout.variant ? t.variants[bout.variant] : text.picking}. {text.defences(number(defences))}.</p>
							{/if}
							{#if board?.variant && board.game}
								{const pictures = $derived(Object.entries(boardPictures(board.variant, 'white', charactersFor(board.variant))).map(([key, value]) => `${key}:${value}`).join(';'))}
								{const size = $derived(boards[board.variant])}
								<div class="board" style="{pictures};--shape:{size.width / size.height}">
									<Diagram variant={board.variant} fen={position(live.boards[board.game], board.variant)} label={t.board.label(t.variants[board.variant])} />
								</div>
							{/if}
						</section>
					{/each}
				</div>
			{/if}

			<aside>
				<h2>{text.queue}</h2>
				{#if waiting.length}
					<ol>{#each waiting.slice(0, mostWaiting) as person, index (person.id)}<li><strong>{number(index + 1)}</strong> {name(person)}</li>{/each}</ol>
					{#if waiting.length > mostWaiting}<p>{text.screen.more(number(waiting.length - mostWaiting))}</p>{/if}
				{:else}
					<p>{text.nobody}</p>
				{/if}
				{#if !view.ended && link}
					<div class="join"><QrCode {link} label={text.host.qr} /><p>{text.screen.join}</p></div>
				{/if}
			</aside>
		</div>
	{/if}
</div>

<style>
	/* Sizes follow the screen, because a TV and a laptop are read from different distances. */
	.screen {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 2.5vmin;
		min-height: 100vh;
		padding: 3vmin 3.5vmin;
		font-size: max(18px, 2.9vmin);
		line-height: 1.25;
	}

	p,
	ol,
	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		overflow-wrap: anywhere;
	}

	header {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		justify-content: space-between;
		gap: 1vmin 4vmin;
		padding-bottom: 2vmin;
		border-bottom: 0.5vmin solid #000;
	}

	h1 {
		font-size: 1.9em;
		letter-spacing: -0.02em;
		overflow-wrap: anywhere;
	}

	h2 {
		margin-bottom: 0.5em;
		font-size: 1em;
	}

	.main {
		display: grid;
		flex: 1;
		gap: 4vmin;
	}

	.thrones {
		display: grid;
		gap: 3.5vmin;
	}

	.big,
	.player strong {
		font-size: 1.6em;
		font-stretch: 116%;
		font-weight: 700;
		line-height: 1.15;
	}

	.player {
		display: flex;
		align-items: center;
		gap: 0.5em;
		margin-bottom: 0.3em;
	}

	.player strong {
		flex: 1;
		min-width: 0;
	}

	/* The colour they play. Said in words for screen readers. */
	i {
		flex: none;
		width: 1em;
		height: 1em;
		border: 0.16em solid #000;
		border-radius: 50%;
		forced-color-adjust: none;
	}

	i.white {
		background: #fff;
	}

	i.black {
		background: #000;
	}

	.clock {
		font-size: 1.4em;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
	}

	.board {
		width: min(100%, 58vh * var(--shape));
		margin-top: 2vmin;
	}

	li {
		padding: 0.25em 0;
		font-weight: 600;
	}

	li strong {
		display: inline-block;
		min-width: 1.6em;
	}

	.halves {
		display: grid;
		gap: 4vmin;
	}

	.title p {
		margin-bottom: 1em;
	}

	.join {
		max-width: 36vmin;
		margin-top: 3vmin;
		text-align: center;
		font-weight: 700;
	}

	@media (min-width: 860px) {
		.main {
			grid-template-columns: minmax(0, 1fr) minmax(0, 24vw);
		}

		.thrones {
			grid-template-columns: repeat(var(--thrones), minmax(0, 1fr));
		}

		/* One throne has room for its board beside the names. */
		.one section {
			display: grid;
			grid-template-columns: auto minmax(0, 1fr);
			grid-template-rows: repeat(4, auto) 1fr;
			column-gap: 4vmin;
		}

		.one section > :not(.board) {
			grid-column: 2;
		}

		.one .board {
			grid-column: 1;
			grid-row: 1 / -1;
			width: min(44vw, 78vh * var(--shape));
			margin-top: 0;
		}

		.halves {
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
		}

		aside {
			padding-left: 3vmin;
			border-left: 1px solid #000;
		}
	}
</style>
