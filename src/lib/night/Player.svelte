<!-- A player's page during the night: their place, their choices, and then their board. -->
<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { keepSecret } from '#lib/challenge/line.ts';
	import Playing from '#lib/challenge/Playing.svelte';
	import { Seat } from '#lib/challenge/seat.svelte.ts';
	import { loadRules } from '#lib/rules/index.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import type { NightText } from '#lib/text/night/en.ts';
	import { lang, number, words } from '#lib/text/index.ts';
	import { firstGame } from '#lib/variants/first.ts';
	import type { Live } from './live.svelte.ts';
	import { speeds } from './night.ts';
	import PickVariant from './PickVariant.svelte';
	import type { BoutView, Named, PlayerView } from './protocol.ts';
	import Rules from './Rules.svelte';
	import Thrones from './Thrones.svelte';

	interface Props {
		text: NightText;
		challenge: ChallengeText;
		live: Live<PlayerView>;
		view: PlayerView;
		secret: string;
	}
	let { text, challenge, live, view, secret }: Props = $props();
	const t = $derived(words());
	const { you } = $derived(view);

	const bout: BoutView | undefined = $derived(
		you.bout === null ? undefined : [...view.thrones.flatMap(({ bout }) => bout ?? []), ...(view.title?.bouts ?? [])].find(({ id }) => id === you.bout)
	);
	const name = (person: Named | undefined) => person?.name ?? text.guest;
	const other = $derived(bout?.players.find(({ id }) => id !== you.id));
	const champion = $derived(bout?.kind === 'throne' && bout.players[0].id === you.id);
	/** Something is waiting for them. */
	const called = $derived(!!bout && ((!champion && !bout.variant) || (champion && !!bout.variant && !bout.white)));

	/** The game on their board. It stays after it ends, until they go back to the night. */
	let seat: Seat | undefined = $state.raw();
	let playing: string | undefined;
	/** They have seen how this one ended. */
	let left: string | undefined = $state();
	let status: HTMLElement | undefined = $state();

	const game = $derived(bout?.game && bout.game !== left ? bout.game : undefined);
	$effect(() => {
		const now = game;
		untrack(() => (now ? sit(now) : calledOff()));
	});

	async function sit(now: string) {
		if (playing === now) return;
		seat?.dispose();
		seat = undefined;
		playing = now;
		// So that `Seat` counts the game once, even after the page is loaded again.
		keepSecret(now, secret);
		const rules = await loadRules();
		if (playing === now) seat = new Seat(t, rules, now, secret);
	}

	/** The host ended it by hand or called it off. A game that ended by itself says so on the board, a moment before or after. */
	function calledOff() {
		const gone = playing;
		if (gone) setTimeout(() => playing === gone && !seat?.view?.result && close(), 2000);
	}

	function close() {
		seat?.dispose();
		seat = undefined;
		left = playing;
		playing = undefined;
	}

	/** The button they pressed goes away, so the keyboard moves to what comes next. */
	function back() {
		close();
		setTimeout(() => status?.focus());
	}

	onMount(() => () => {
		playing = undefined;
		seat?.dispose();
	});

	const buzz = $derived(called ? bout?.id : undefined);
	$effect(() => {
		if (buzz) navigator.vibrate?.(300);
	});

	const timeName = $derived.by(() => {
		const [minutes, seconds] = speeds[bout?.kind === 'decider' ? '3+2' : view.details.speed];
		return text.time(number(minutes), number(seconds));
	});
</script>

<svelte:head>{#if called}<title>{text.you.tab}</title>{/if}</svelte:head>

{#if seat?.view}
	{#key seat}
		<Playing text={challenge} {seat} view={seat.view} {timeName}>
			{#snippet after()}
				<div class="actions"><button type="button" class="action main back" onclick={back}>{text.you.return}</button></div>
				<p role="status">{called ? text.you.tab : ''}</p>
			{/snippet}
		</Playing>
	{/key}
{:else}
	<div class="night">
		<h1 translate="no">{view.details.name}</h1>
		{#if !live.online}<p role="alert">{text.offline}</p>{/if}

		<div class={['box', { now: !!bout }]}>
			<div role="status" tabindex="-1" bind:this={status}>
				{#if bout && other}
					<h2>{text.you.up(name(other))}</h2>
					{#if !bout.variant}
						{#if champion}<p>{text.you.theyPick(name(other))}</p>{/if}
					{:else if !bout.white}
						<p>{champion ? text.you.picked(name(other), t.variants[bout.variant]) : text.you.theySide(name(other))}</p>
					{:else}
						<p>{t.variants[bout.variant]}. {text.you.yourSide(bout.white === you.id ? 'white' : 'black')}</p>
						<p>{bout.real ? text.you.real : text.you.soon}</p>
					{/if}
				{:else if view.title?.bye?.id === you.id}
					<p><strong>{text.you.bye}</strong></p>
				{:else if you.throne !== null}
					<p><strong>{text.you.champion}</strong> {text.defences(number(view.thrones[you.throne].defences))}.</p>
				{:else if you.out}
					<p><strong>{text.you.out}</strong></p>
				{:else if view.title}
					<p><strong>{text.you.titleWait}</strong></p>
				{:else if you.place}
					<p><strong>{you.place === 1 ? text.you.next : text.you.place(number(you.place))}</strong></p>
				{/if}
			</div>

			{#if bout && !champion && bout.kind === 'throne' && !bout.variant}
				<PickVariant {text} first={view.details.featured ?? firstGame(lang()).first} onpick={(variant) => live.ask({ type: 'pick', bout: bout.id, variant })} />
			{:else if bout && champion && bout.variant && !bout.white}
				<h3>{text.you.side}</h3>
				<p>{t.rules[bout.variant].intro}</p>
				<div class="actions">
					{#each ['white', 'black'] as const as side (side)}
						<button type="button" class="action" onclick={() => live.ask({ type: 'side', bout: bout.id, side })}>{text.sides[side]}</button>
					{/each}
				</div>
			{/if}

			{#if you.out}
				<div class="actions"><button type="button" class="action main" onclick={() => live.ask({ type: 'back', person: you.id })}>{text.you.back}</button></div>
			{:else if !bout || (!champion && bout.kind === 'throne' && !bout.white)}
				<div class="actions"><button type="button" class="action" onclick={() => live.ask({ type: 'out', person: you.id })}>{text.you.sitOut}</button></div>
			{/if}
			{#if live.refused}<p role="alert">{text.host.refused[live.refused]}</p>{/if}
		</div>

		<Thrones {text} {view} you={you.id} />
		<Rules {text} />
		<label class="tick"><input type="checkbox" checked={you.guest} onchange={(event) => live.ask({ type: 'guest', person: you.id, on: event.currentTarget.checked })} />{text.you.asGuest}</label>
	</div>
{/if}

<style>
	.box {
		margin-top: 24px;
	}

	.box h2 {
		margin: 0;
	}

	.box .actions {
		margin-top: 16px;
	}

	.box .actions > * {
		flex: 1 1 auto;
	}

	[role='status']:focus {
		outline: none;
	}

	.tick {
		margin-top: 32px;
	}

	.back {
		width: 100%;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
