<!-- One match by link: an invitation, a seat in the match, or why there is none. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import { isGameId, randomText } from '#lib/challenge/protocol.ts';
	import Message from '#lib/challenge/Message.svelte';
	import SendLink from '#lib/challenge/SendLink.svelte';
	import logo from '#lib/assets/favicon.svg';
	import { cleanName } from '#lib/players/person.ts';
	import { loadRules, type VariantId } from '#lib/rules/index.ts';
	import { otherSide } from '#lib/rules/types.ts';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';
	import { number, to, words } from '#lib/text/index.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import Away from './Away.svelte';
	import HowItGoes from './HowItGoes.svelte';
	import { otherSeat } from './match.ts';
	import NameBox from './NameBox.svelte';
	import { forgetMatch, joinMatch, keepMatch, lookAtMatch, Online, recallMatch } from './online.svelte.ts';
	import { drawCard } from './picture.ts';
	import type { MatchLook } from './protocol.ts';
	import Ring from './Ring.svelte';

	/** `id` is fixed for the life of the component. */
	let { id, text, shared, reminders }: { id: string; text: MatchText; shared: ChallengeText; reminders: Record<VariantId, string> } = $props();
	const t = $derived(words());

	/** What someone without a seat sees. */
	let look: MatchLook | undefined = $state.raw();
	let online: Online | undefined = $state.raw();
	const view = $derived(online?.view);
	let failed = $state(false);
	let busy = $state(false);
	let closed = false;
	let name = $state('');
	let problem = $state('');
	let noPicture = $state(false);

	onMount(() => {
		open();
		return () => {
			closed = true;
			online?.dispose();
		};
	});

	/** Goes back to your seat if this device has one. Otherwise it only looks, which takes no seat. */
	const open = () =>
		attempt(async () => {
			if (!isGameId(id)) look = { state: 'gone' };
			else if (!(await sit(recallMatch(id)))) look = await lookAtMatch(id);
		});

	/** They tapped Play. The secret is kept first, so a lost answer can't lock them out. */
	function play(event: SubmitEvent) {
		event.preventDefault();
		problem = '';
		const clean = cleanName(name);
		if (!clean) {
			problem = text.friend.badName;
			return;
		}
		attempt(async () => {
			const mine = { secret: randomText(32), name: clean };
			keepMatch(id, mine.secret, mine.name);
			if (!(await sit(mine))) look = await lookAtMatch(id);
		});
	}

	async function sit(mine: { secret: string; name: string } | null): Promise<boolean> {
		if (!mine) return false;
		if (!(await joinMatch(id, mine.name, mine.secret))) {
			forgetMatch(id);
			return false;
		}
		const rules = await loadRules();
		if (!closed) online = new Online(t, rules, id, mine.secret);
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

	const sendWords = $derived({ ...shared, link: { ...shared.link, title: text.link.title, label: text.link.label, message: () => text.link.message, waiting: text.link.waiting } });

	const them = $derived(view && otherSeat(view.you));
	/** Whether the match waits for the other player with no clock going down. The server checks it again. */
	const waiting = $derived.by(() => {
		if (!view || !them) return false;
		if (view.stage === 'ban') return view.banning === them;
		if (view.stage === 'pick') return view.picking === them;
		const game = online?.sitting?.view;
		if (view.stage !== 'playing' || !game || game.result || game.clock?.running) return false;
		return (game.choosing ?? online?.sitting?.now?.turn) === otherSide(game.you);
	});

	async function savePicture() {
		if (!view) return;
		noPicture = false;
		const side = (seat: 'host' | 'guest') => ({
			name: view.names[seat] ?? '',
			score: number(view.score[seat]),
			bans: text.card.bans(t.variants[view.bans[seat][0]], t.variants[view.bans[seat][1]])
		});
		try {
			const rounds = view.rounds.filter(({ bouts }) => bouts.at(-1)!.result).map(({ variant, pickedBy, winner }) => `${pickedBy ? t.variants[variant] : text.tie}: ${winner ? text.card.won(view.names[winner]) : text.card.drawn}`);
			const picture = await drawCard({ host: side('host'), guest: side('guest'), rounds, title: text.title, site: t.siteName, logo });
			const link = document.createElement('a');
			link.href = URL.createObjectURL(picture);
			link.download = 'mca-match.png';
			link.click();
			setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
		} catch (error) {
			console.error(error);
			noPicture = true;
		}
	}
</script>

{#snippet startOwn()}
	<a class="action main" href={to('/match')}>{text.startOwn}</a>
{/snippet}

{#snippet notice()}
	{#if view && them && online}
		<Away
			{text}
			{waiting}
			name={view.names[them] ?? ''}
			since={view.connected ? null : view.awaySince}
			time={online.time}
			clock={!!online.sitting?.view?.clock?.running}
			onclaim={() => online?.act({ type: 'claim' })}
		/>
	{/if}
{/snippet}

{#snippet after()}
	<button type="button" class="action" onclick={savePicture}>{text.over.picture}</button>
	{#if noPicture}<p role="alert">{text.over.noPicture}</p>{/if}
{/snippet}

{#if online?.ended}
	<div class="page"><Message {...text[online.ended]}>{#if online.ended === 'gone'}{@render startOwn()}{/if}</Message></div>
{:else if online && view}
	{#if view.stage === 'waiting'}
		<div class="page"><SendLink text={sendWords} variantName={text.title} terms={text.formats[view.format].note} /></div>
	{:else}
		{#if !online.online}<p class="offline" role="status">{shared.offline}</p>{/if}
		<Ring {text} {shared} {reminders} {view} {notice} {after} ring={online} />
	{/if}
{:else if failed}
	<div class="page">
		<Message title={text.title} text={text.failed}><button type="button" class="action main" onclick={open}>{shared.retry}</button></Message>
	</div>
{:else if look?.state === 'open'}
	<div class="page">
		<form class="invite" onsubmit={play}>
			<h1>{text.invite.title(look.host)}</h1>
			<p>{text.formats[look.format].note}</p>
			<NameBox {text} {problem} bind:value={name} />
			<button type="submit" class="action main" aria-disabled={busy}>{text.invite.play}</button>
		</form>
		<HowItGoes {text} />
	</div>
{:else if look}
	<div class="page"><Message {...text[look.state]}>{@render startOwn()}</Message></div>
{:else}
	<div class="page"><Message title={text.title} text={online && !online.online ? shared.offline : text.loading} /></div>
{/if}

<style>
	.page {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 32px 16px 64px;
	}

	.invite {
		max-width: 560px;
	}

	h1 {
		font-size: clamp(32px, 5vw, 56px);
		letter-spacing: -0.02em;
		overflow-wrap: anywhere;
	}

	p {
		margin: 16px 0;
	}

	.offline {
		margin: 0;
		padding: 12px 16px;
		border-bottom: 3px solid #000;
		font-weight: 600;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	.invite button {
		width: 100%;
		margin-top: 16px;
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
