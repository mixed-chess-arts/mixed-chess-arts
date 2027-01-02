<!-- Both names, the score, each round, and what happened to the seven variants. From FightCard and Match in design/. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import AnalyseLink from '#lib/analysis/AnalyseLink.svelte';
	import type { Seat } from '#lib/challenge/protocol.ts';
	import type { VariantId } from '#lib/rules/types.ts';
	import { number, words } from '#lib/text/index.ts';
	import type { MatchText } from '#lib/text/match/en.ts';
	import { playable } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import type { MatchView, RoundView } from './protocol.ts';
	import { decider } from './settings.ts';

	interface Props {
		text: MatchText;
		view: MatchView;
		/** A name, or null for "you". */
		who: (seat: Seat) => string | null;
		/** What to do now, between the names and the rounds. */
		children?: Snippet;
	}
	let { text, view, who, children }: Props = $props();

	const t = $derived(words());
	const guest = $derived(view.names.guest ?? '');
	const score = $derived({ host: number(view.score.host), guest: number(view.score.guest) });
	const picksOf = (seat: Seat) => view.picks && text.card.picks(t.variants[view.picks[seat].pick], t.variants[view.picks[seat].reserve]);

	const whose = ({ pickedBy, reserve }: RoundView) => {
		if (!pickedBy) return text.card.decider;
		if (pickedBy === 'both') return text.card.both;
		return reserve ? text.card.reserve(who(pickedBy)) : text.card.pick(who(pickedBy));
	};
	const outcome = ({ winner }: RoundView) => (winner ? text.card.won(who(winner)) : view.stage === 'playing' ? text.card.playing : text.card.next);
	const how = ({ winner, bouts }: RoundView) => {
		const { kind } = bouts.at(-1)!;
		return !winner || kind === 'full' ? '' : kind === 'replay' ? text.card.byReplay : text.card.byLast;
	};
	/** An unfinished round of a match that is over is not up next. */
	const shown = $derived(view.rounds.filter(({ winner, bouts }) => winner || !view.ended || bouts.some(({ result }) => result)));

	/** What became of each variant. */
	const fate = (variant: VariantId): string => {
		for (const seat of ['host', 'guest'] as const) if (view.bans[seat] === variant) return text.card.banned(who(seat));
		if (variant === decider || view.rounds.some((round) => !round.pickedBy && round.variant === variant)) return text.card.decider;
		const { picks } = view;
		if (!picks) return text.card.open;
		if (picks.host.pick === variant && picks.guest.pick === variant) return text.card.both;
		for (const seat of ['host', 'guest'] as const) if (picks[seat].pick === variant) return text.card.pick(who(seat));
		for (const seat of ['host', 'guest'] as const) if (picks[seat].reserve === variant) return text.card.reserve(who(seat));
		return text.card.open;
	};
	const isBanned = (variant: VariantId) => view.bans.host === variant || view.bans.guest === variant;
</script>

{#snippet corner(seat: Seat, name: string)}
	<div class={['half', seat]}>
		<div class="who">
			<p class="name" translate="no">{name}</p>
			{#if picksOf(seat)}<p class="picks">{picksOf(seat)}</p>{/if}
		</div>
		<p class="score" aria-hidden="true">{score[seat]}</p>
	</div>
{/snippet}

<h1 class="sr-only">{text.card.against(view.names.host, guest)}</h1>
<p class="sr-only">{text.card.score(view.names.host, score.host, guest, score.guest)}</p>
<div class="names">
	{@render corner('host', view.names.host)}
	{@render corner('guest', guest)}
</div>

<div class="below">
	<div class="now">{@render children?.()}</div>
	<div class="facts">
		{#if shown.length}
			<h2>{text.card.firstTo(number(view.needed))}</h2>
			<ol>
				{#each shown as round, index (index)}
					<li class={{ live: !round.winner && !view.ended }}>
						<div class="round">
							<h3 class="with-symbol"><img src={symbols[round.variant]} alt="" width="100" height="100" />{t.variants[round.variant]}</h3>
							<p>{whose(round)}</p>
						</div>
						<p class="outcome"><strong>{outcome(round)}</strong>{#if how(round)}<br />{how(round)}{/if}</p>
						{#if round.bouts.some(({ record }) => record)}
							<div class="looks">
								{#each round.bouts as { record }, game (game)}
									{#if record}<AnalyseLink {record} label={round.bouts.length > 1 ? text.card.lookAt(number(game + 1)) : text.card.look} />{/if}
								{/each}
							</div>
						{/if}
					</li>
				{/each}
			</ol>
		{/if}
		<h2>{text.card.seven}</h2>
		<ul>
			{#each playable as variant (variant)}
				<li class={{ banned: isBanned(variant) }}>
					<span class="variant">{#if isBanned(variant)}<s>{t.variants[variant]}</s>{:else}{t.variants[variant]}{/if}</span>
					<span>{fate(variant)}</span>
				</li>
			{/each}
		</ul>
	</div>
</div>

<style>
	p {
		margin: 0;
	}

	.names {
		display: grid;
		grid-template-columns: 1fr 1fr;
		border-bottom: 1px solid #000;
	}

	.half {
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 12px;
		min-width: 0;
		padding: 20px 16px;
	}

	/* Forced colours would make both halves the same, and they are only a picture of the names. */
	.host {
		background: #000;
		color: #fff;
		text-align: right;
		forced-color-adjust: none;
	}

	.guest {
		background: #fff;
		color: #000;
		forced-color-adjust: none;
	}

	.name {
		font-size: clamp(24px, 5vw, 68px);
		font-stretch: 116%;
		font-weight: 700;
		letter-spacing: -0.02em;
		line-height: 1.1;
		overflow-wrap: anywhere;
	}

	.picks {
		margin-top: 8px;
		font-size: 15px;
		line-height: 1.35;
	}

	.score {
		font-size: clamp(56px, 9vw, 124px);
		font-stretch: 116%;
		font-weight: 700;
		line-height: 0.9;
		font-variant-numeric: tabular-nums;
	}

	.below {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 24px 16px 48px;
	}

	.facts {
		margin-top: 40px;
	}

	h2 {
		margin: 0 0 12px;
		font-size: 24px;
	}

	ol,
	ul {
		margin: 0 0 32px;
		padding: 0;
		border-top: 2px solid #000;
		list-style: none;
	}

	li {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 4px 16px;
		padding: 12px;
		border-bottom: 1px solid #000;
	}

	.live {
		background: #000;
		color: #fff;
	}

	.live img {
		background: #fff;
	}

	.round {
		min-width: 0;
	}

	h3 {
		font-size: 20px;
		overflow-wrap: anywhere;
	}

	.round p {
		margin-top: 4px;
	}

	.outcome {
		text-align: right;
		overflow-wrap: anywhere;
	}

	.looks {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		width: 100%;
		margin-top: 8px;
	}

	ul li {
		padding: 10px 12px;
		border-color: #b5b5b5;
	}

	.variant {
		font-weight: 600;
	}

	/* Crossed out as well as grey, so it does not depend on the shade. */
	.banned {
		color: #666;
	}

	@media (min-width: 860px) {
		.half {
			flex-direction: row;
			align-items: center;
			justify-content: flex-start;
			gap: 36px;
			padding: 56px 40px;
		}

		.host {
			justify-content: flex-end;
		}

		/* The scores meet in the middle. */
		.guest .score {
			order: -1;
		}

		.picks {
			font-size: 17px;
		}

		.below {
			display: grid;
			grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
			gap: 72px;
			padding: 56px 40px 88px;
		}

		.facts {
			margin-top: 0;
		}
	}
</style>
