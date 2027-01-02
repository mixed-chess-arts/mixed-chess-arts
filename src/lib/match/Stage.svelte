<!-- What you do between games: ban, pick, get ready, or look at how it ended. -->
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
	import { left, otherSeat } from './match.ts';
	import type { MatchView } from './protocol.ts';
	import type { Act } from './ring.ts';
	import { clocks } from './settings.ts';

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
	const options = $derived(left(view).map((value) => ({ value, label: t.variants[value], picture: symbols[value] })));

	let choice: VariantId | '' = $state('');
	/** What you chose last time is gone, so it no longer counts. */
	const chosen = $derived(options.find(({ value }) => value === choice)?.value);
	const choose = (type: 'ban' | 'pick') => () => chosen && act({ type, variant: chosen });

	const winnerName = $derived(view.ended?.winner === you ? null : name);

	const round = $derived(view.rounds.at(-1));
	const bout = $derived(round?.bouts.at(-1));
	const mySide = $derived<Side>(bout?.white === you ? 'white' : 'black');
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
	{#if !view.bans.host.length && !view.bans.guest.length}
		<p>{text.formats[view.format].note}</p>
		<p>{text.ban.toss(view.toss === you ? null : name)}</p>
	{/if}
	{#if view.banning === you}
		<h2 tabindex="-1">{text.ban.title}</h2>
		<p>{text.ban.note}</p>
		<Choices title={text.ban.choose} name="ban" columns={2} {options} bind:value={choice} />
		<button type="button" class="action main" aria-disabled={!chosen} onclick={choose('ban')}>{chosen ? text.ban.button(t.variants[chosen]) : text.ban.choose}</button>
	{:else}
		<h2 tabindex="-1">{text.ban.waiting(name)}</h2>
	{/if}
	{@render notice?.()}
{:else if view.stage === 'pick'}
	{#if view.picking === you}
		<h2 tabindex="-1">{text.pick.title}</h2>
		<p>{!round ? text.pick.first(name) : round.winner ? text.pick.lost : text.pick.again}</p>
		<Choices title={text.ban.choose} name="pick" columns={2} {options} bind:value={choice} />
		<button type="button" class="action main" aria-disabled={!chosen} onclick={choose('pick')}>{chosen ? text.pick.button(t.variants[chosen]) : text.ban.choose}</button>
	{:else}
		<h2 tabindex="-1">{text.pick.waiting(name)}</h2>
	{/if}
	{@render notice?.()}
{:else if view.stage === 'corner' && round && bout}
	<p>{round.pickedBy ? text.round(number(view.rounds.length)) : text.tie}</p>
	<h2 class="with-symbol big" tabindex="-1"><img src={symbols[round.variant]} alt="" width="100" height="100" />{t.variants[round.variant]}</h2>
	{#if round.pickedBy && !options.length}<p>{text.corner.only}</p>{/if}
	{#if bout.kind !== 'full'}<p><strong>{bout.kind === 'replay' ? text.corner.replay : text.corner.last}</strong></p>{/if}
	<p>{clockWords}{bout.kind === 'last' ? '' : '.'}</p>

	<p><strong>{bout.tossed ? text.corner.tossed(mySide) : text.corner.youPlay(mySide)}</strong></p>

	{#if ready?.[you]}
		<p role="status">{text.corner.waiting(name)}</p>
	{:else}
		<button type="button" class="action main" onclick={() => act({ type: 'ready' })}>{text.corner.ready}</button>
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

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}
</style>
