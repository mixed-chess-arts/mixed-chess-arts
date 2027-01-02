<!-- What you do between games: ban, pick in secret, get ready, or look at how it ended. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { clockText } from '#lib/games/clock.ts';
	import type { Side, VariantId } from '#lib/rules/types.ts';
	import Choices from '#lib/site/Choices.svelte';
	import Video from '#lib/site/Video.svelte';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { lang, number, to, words } from '#lib/text/index.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { videoFor } from '#lib/variants/videos.ts';
	import { open, otherSeat, pickable } from './match.ts';
	import type { MatchView } from './protocol.ts';
	import type { Act } from './ring.ts';
	import { clocks, decider } from './settings.ts';

	interface Props {
		text: MatchText;
		shared: ChallengeText;
		reminders: Record<VariantId, string>;
		view: MatchView;
		/** The server's time now. Leave out when nothing is counting down. */
		time?: number;
		/** Whether this page may show videos. A page with the engine can't. */
		videos: boolean;
		act: (wish: Act) => void;
		/** When the other player has gone. */
		notice?: Snippet;
		/** More buttons once it is over. */
		after?: Snippet;
	}
	let { text, shared, reminders, view, time, videos, act, notice, after }: Props = $props();

	const t = $derived(words());
	const { you } = $derived(view);
	const them = $derived(otherSeat(you));
	const name = $derived(view.names[them] ?? '');
	const options = $derived((view.stage === 'ban' ? open : pickable)(view).map((value) => ({ value, label: t.variants[value], picture: symbols[value] })));

	let ban: VariantId | '' = $state('');
	let pick: VariantId | '' = $state('');
	let reserve: VariantId | '' = $state('');
	// The reserve has to be another variant, so choosing it as the pick clears it.
	$effect(() => {
		if (reserve === pick) reserve = '';
	});
	const reserves = $derived(options.filter(({ value }) => value !== pick));

	const winnerName = $derived(view.ended?.winner === you ? null : name);

	const round = $derived(view.rounds.at(-1));
	const bout = $derived(round?.bouts.at(-1));
	const mySide = $derived<Side | null>(bout?.white ? (bout.white === you ? 'white' : 'black') : null);
	const choosing = $derived(round?.chooser === you && bout?.kind === 'full');
	const ready = $derived(view.corner?.ready);
	const video = $derived(round && videoFor(round.variant, lang()));
	const clockWords = $derived.by(() => {
		if (!bout) return '';
		const { minutes, bonusSeconds } = clocks[bout.kind];
		return typeof minutes === 'number'
			? `${shared.time(number(minutes), number(bonusSeconds))}`
			: text.corner.lastTime(number(minutes.white), number(minutes.black), number(bonusSeconds));
	});
</script>

{#if view.stage === 'ban'}
	{#if !view.bans[view.toss!]}<p>{text.ban.toss(view.toss === you ? null : name)}</p>{/if}
	{#if view.banning === you}
		<h2 tabindex="-1">{text.ban.title}</h2>
		<p>{text.ban.note}</p>
		<Choices title={text.ban.choose} name="ban" columns={2} {options} bind:value={ban} />
		<button type="button" class="action main" aria-disabled={!ban} onclick={() => ban && act({ type: 'ban', variant: ban })}>{ban ? text.ban.button(t.variants[ban]) : text.ban.choose}</button>
	{:else}
		<h2 tabindex="-1">{text.ban.waiting(name)}</h2>
	{/if}
	{@render notice?.()}
{:else if view.stage === 'pick'}
	{#if !view.picked[you]}
		<h2 tabindex="-1">{text.pick.title}</h2>
		<p>{text.pick.note(name)}</p>
		<Choices title={text.pick.pick} name="pick" columns={2} {options} bind:value={pick} />
		<Choices title={text.pick.reserve} name="reserve" columns={2} options={reserves} bind:value={reserve} />
		<p class="small">{text.pick.reserveNote}</p>
		<button type="button" class="action main" aria-disabled={!pick || !reserve} onclick={() => pick && reserve && act({ type: 'pick', pick, reserve })}>{text.pick.lock}</button>
	{:else}
		<h2 tabindex="-1">{text.pick.locked}</h2>
	{/if}
	<p role="status">{view.picked[them] ? text.pick.has(name) : text.pick.hasNot(name)}</p>
	{@render notice?.()}
{:else if view.stage === 'corner' && round && bout}
	<p>{text.round(number(view.rounds.length))}</p>
	<h2 class="with-symbol big" tabindex="-1"><img src={symbols[round.variant]} alt="" width="100" height="100" />{t.variants[round.variant]}</h2>
	{#if !round.pickedBy && round.variant !== decider}<p>{text.corner.random(t.variants[decider])}</p>{/if}
	{#if bout.kind !== 'full'}<p><strong>{bout.kind === 'replay' ? text.corner.replay : text.corner.last}</strong></p>{/if}
	<p>{clockWords}{bout.kind === 'last' ? '' : '.'}</p>

	{#if choosing && !ready?.[you]}
		<fieldset>
			<legend>{text.corner.side}</legend>
			<div class="actions">
				{#each ['white', 'black'] as const as side (side)}
					<button type="button" class="action" aria-pressed={mySide === side} onclick={() => act({ type: 'side', side })}>{shared.sides[side]}</button>
				{/each}
			</div>
			<p class="small">{text.corner.sideNote}</p>
		</fieldset>
	{:else if mySide}
		<p><strong>{bout.tossed ? text.corner.tossed(mySide) : text.corner.youPlay(mySide)}</strong></p>
	{:else}
		<p>{text.corner.theyChoose(name)}</p>
	{/if}

	{#if ready?.[you]}
		<p role="status">{text.corner.waiting(name)}</p>
	{:else}
		<button type="button" class="action main" aria-disabled={choosing && !mySide} onclick={() => !(choosing && !mySide) && act({ type: 'ready' })}>{text.corner.ready}</button>
		{#if ready?.[them]}<p role="status">{text.corner.isReady(name)}</p>{/if}
	{/if}
	{#if time !== undefined && view.corner}<p role="timer">{text.corner.startsIn(clockText(Math.max(0, view.corner.until - time)))}</p>{/if}
	{@render notice?.()}

	<p class="reminder">{reminders[round.variant]}</p>
	{#if videos && video && t.rules[round.variant].video}
		<Video id={video.id} picture={video.picture} title={t.rules[round.variant].video!} />
	{/if}
	<p><a href={to(`/${round.variant}`)} target="_blank">{t.rules[round.variant].how}</a></p>
{:else if view.stage === 'over' && view.ended}
	<h2 class="big" tabindex="-1">{view.ended.winner ? text.over.won(winnerName) : text.over.abandoned}</h2>
	{#if view.ended.how === 'claimed'}<p>{text.over.claimed(winnerName)}</p>{/if}
	{#if view.ended.how === 'abandoned'}<p>{text.over.abandonedNote}</p>{/if}
	<p role="status">{view.offer === 'them' ? text.over.offered(name) : view.offer === 'you' ? text.over.asked(name) : ''}</p>
	<div class="actions">
		{#if view.offer !== 'you'}<button type="button" class="action main" onclick={() => act({ type: 'again' })}>{text.over.rematch}</button>{/if}
		{@render after?.()}
	</div>
{/if}

<style>
	h2 {
		font-size: 28px;
	}

	.big {
		font-size: clamp(32px, 4vw, 48px);
	}

	p {
		max-width: 36em;
		margin: 12px 0;
	}

	.small {
		font-size: 15px;
	}

	.reminder {
		margin-top: 32px;
	}

	.action.main {
		width: 100%;
		margin-top: 16px;
	}

	.actions .action {
		flex: 1 1 auto;
		width: auto;
		margin-top: 0;
	}

	fieldset {
		min-width: 0;
		margin: 20px 0 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-weight: 600;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
</style>
