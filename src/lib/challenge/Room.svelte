<!-- One game's page: an invitation, a seat in the game, or why there is none. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { loadRules } from '#lib/rules/index.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { forgetSecret, keepSecret, lookAt, recallSecret, takeSeat } from './line.ts';
	import Message from './Message.svelte';
	import Playing from './Playing.svelte';
	import { isGameId, randomText, times, type Look, type Time } from './protocol.ts';
	import { Seat } from './seat.svelte.ts';
	import SendLink from './SendLink.svelte';

	/** Both are fixed for the life of the component. */
	let { id, text }: { id: string; text: ChallengeText } = $props();
	const t = $derived(words());

	/** What someone without a seat sees. */
	let look: Look | undefined = $state.raw();
	let seat: Seat | undefined = $state.raw();
	const view = $derived(seat?.view);
	let failed = $state(false);
	let busy = $state(false);
	let closed = false;

	const timeName = (time: Time | null) => {
		if (!time) return ''; // only in a night or a match, which have pages of their own
		const length = times[time];
		return length ? text.time(number(length[0]), number(length[1])) : text.noClock;
	};

	onMount(() => {
		open();
		return () => {
			closed = true;
			seat?.dispose();
		};
	});

	/** Goes back to your seat if this device has one. Otherwise it only looks, which takes no seat. */
	const open = () =>
		attempt(async () => {
			if (!isGameId(id)) look = { state: 'gone' };
			else if (!(await sit(recallSecret(id)))) look = await lookAt(id);
		});

	/** They tapped Play. The secret is kept first, so a lost answer can't lock them out. */
	const play = () =>
		attempt(async () => {
			const secret = randomText(32);
			keepSecret(id, secret);
			if (!(await sit(secret))) look = await lookAt(id);
		});

	async function sit(secret: string | null): Promise<boolean> {
		if (!secret) return false;
		if (!(await takeSeat(id, secret))) {
			forgetSecret(id);
			return false;
		}
		const rules = await loadRules();
		if (!closed) seat = new Seat(t, rules, id, secret);
		return true;
	}

	async function attempt(what: () => Promise<void>) {
		if (busy) return;
		busy = true;
		failed = false;
		try {
			await what();
		} catch (error) {
			console.error(error);
			failed = true;
		} finally {
			busy = false;
		}
	}
</script>

{#snippet startOwn()}
	<a class="action main" href={to('/g/new')}>{text.startOwn}</a>
{/snippet}

{#if seat?.ended}
	<div class="page"><Message {...text[seat.ended]}>{#if seat.ended === 'gone'}{@render startOwn()}{/if}</Message></div>
{:else if seat && view}
	{#if view.waiting}
		<div class="page">
			<SendLink {text} variantName={t.variants[view.variant]} terms={`${text.invite.youPlay(view.you)} ${timeName(view.time)}.`} />
		</div>
	{:else}
		<!-- A rematch may be another variant, and a board can't change its size. -->
		{#key view.round}<Playing {text} {seat} {view} timeName={timeName(view.time)} />{/key}
	{/if}
{:else if failed}
	<div class="page">
		<Message title={text.title} text={text.failed}><button type="button" class="action main" onclick={open}>{text.retry}</button></Message>
	</div>
{:else if look?.state === 'open'}
	<div class="page invite">
		<h1><img src={symbols[look.variant]} alt="" width="100" height="100" />{text.invite.title(t.variants[look.variant])}</h1>
		<p>{t.rules[look.variant].intro}</p>
		<p><strong>{text.invite.youPlay(look.side)} {timeName(look.time)}.</strong></p>
		<div class="actions">
			<button type="button" class="action main" aria-disabled={busy} onclick={play}>{text.invite.play}</button>
			<a class="action" href={to(`/${look.variant}`)}>{text.invite.rules}</a>
		</div>
	</div>
{:else if look}
	<div class="page"><Message {...text[look.state]}>{@render startOwn()}</Message></div>
{:else}
	<div class="page"><Message title={text.title} text={seat && !seat.online ? text.offline : text.loading} /></div>
{/if}

<style>
	.page {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 32px 16px 64px;
	}

	.invite > * {
		max-width: 560px;
	}

	h1 {
		font-size: clamp(32px, 5vw, 56px);
		letter-spacing: -0.02em;
	}

	h1 img {
		display: block;
		width: 72px;
		height: 72px;
		margin-bottom: 16px;
	}

	p {
		margin: 16px 0;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.actions > * {
		flex: 1 1 auto;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (min-width: 860px) {
		.page {
			padding: 64px 40px 88px;
		}
	}
</style>
