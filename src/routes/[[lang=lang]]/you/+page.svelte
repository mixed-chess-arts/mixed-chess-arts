<script lang="ts">
	import Head from '#lib/site/Head.svelte';
	import { fillOf, sides } from '#lib/seven/badge.ts';
	import Badge from '#lib/seven/Badge.svelte';
	import { nextVariant } from '#lib/seven/neighbours.ts';
	import { seven } from '#lib/seven/seven.svelte.ts';
	import ShareBadge from '#lib/seven/ShareBadge.svelte';
	import { lang, number, to, words } from '#lib/text/index.ts';
	import { firstGames } from '#lib/variants/first.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const text = $derived(data.words);
	const t = $derived(words());

	// The layout reads the badge once the page is running. Until then it is empty.
	const { badge } = $derived(seven);
	const next = $derived(nextVariant(badge, firstGames[lang()].first));
	const progress = $derived(text.progress(number(badge.here.length)));
	let news = $state('');

	function clear() {
		if (!confirm(text.confirmClear)) return;
		seven.clear();
		news = text.cleared;
	}
</script>

<Head title={text.title} description={text.description} image="home" hidden />

<main id="main" tabindex="-1">
	<div class="top">
		<div class="badge"><Badge {badge} named /></div>
		<div>
			<h1>{text.title}</h1>
			<p>{text.intro}</p>
			<p class="progress">{next ? `${progress} ${text.next(t.variants[next])}` : text.all}</p>
			<div class="actions">
				<!-- A full load, because that page is sent with its own headers. See usesEngine in links.ts. -->
				{#if next}<a class="action main" href={to(`/play/${next}`)} data-sveltekit-reload>{t.rules[next].play}</a>{/if}
				<ShareBadge {text} {badge} title={progress} path="/you" />
			</div>
		</div>
	</div>

	<h2>{text.sides}</h2>
	<ul>
		{#each sides as variant (variant)}
			{const fill = $derived(fillOf(badge, variant))}
			<li>
				<a href={to(`/play/${variant}`)} data-sveltekit-reload>
					<img src={symbols[variant]} alt="" width="100" height="100" />
					<strong>{t.variants[variant]}</strong>
					<span class={fill}>{text.states[fill]}</span>
				</a>
			</li>
		{/each}
	</ul>

	<p>{text.passport.intro} <a href={to('/passport')}>{text.passport.title}</a></p>
	<p>{text.kept}</p>
	{#if badge.here.length || badge.elsewhere.length}
		<button type="button" class="action" onclick={clear}>{text.clear}</button>
	{/if}
	<p aria-live="polite">{news}</p>
</main>

<style>
	main {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 24px 16px 48px;
	}

	.top {
		display: grid;
		gap: 24px;
	}

	.badge {
		width: 100%;
		max-width: 320px;
	}

	h1 {
		font-size: clamp(36px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}

	h2 {
		margin-top: 40px;
		font-size: clamp(24px, 2.4vw, 32px);
	}

	p {
		max-width: 38em;
		margin: 16px 0 0;
	}

	.progress {
		font-size: 22px;
		font-weight: 700;
	}

	.actions {
		margin-top: 20px;
	}

	ul {
		max-width: 640px;
		margin: 12px 0 0;
		padding: 0;
		border-top: 2px solid #000;
		list-style: none;
	}

	li {
		border-bottom: 1px solid #ccc;
	}

	li a {
		display: grid;
		grid-template-columns: 32px 1fr auto;
		align-items: center;
		gap: 12px;
		min-height: 52px;
		text-decoration: none;
	}

	li a:hover strong {
		text-decoration: underline;
	}

	li img {
		width: 28px;
		height: 28px;
	}

	li span {
		text-align: right;
	}

	.solid {
		font-weight: 700;
	}

	.empty {
		color: #595959;
	}

	button {
		margin-top: 16px;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	@media (forced-colors: active) {
		li img {
			forced-color-adjust: none;
			background: #fff;
		}
	}

	@media (min-width: 860px) {
		main {
			padding: 64px 40px 88px;
		}

		.top {
			grid-template-columns: 320px 1fr;
			align-items: center;
			gap: 56px;
		}
	}
</style>
