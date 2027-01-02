<!--
	The badge after a game, with what to play next. It says nothing until `shown`, and makes a fuss only when
	the game filled in a new side. Keep it on the page from the start, so that screen readers notice the change.
	It brings its own words, so they load only once a game is over. Nothing shows while the feature is off.
-->
<script lang="ts">
	import { onMount } from 'svelte';
	import { isOn } from '#lib/site/switches.ts';
	import { loadFeature } from '#lib/text/features.ts';
	import { lang, number, to, words } from '#lib/text/index.ts';
	import { firstGames } from '#lib/variants/first.ts';
	import Badge from './Badge.svelte';
	import { nextVariant } from './neighbours.ts';
	import { seven } from './seven.svelte.ts';

	let { shown }: { shown: boolean } = $props();

	const t = $derived(words());
	const done = $derived(seven.badge.here.length);
	const next = $derived(nextVariant(seven.badge, firstGames[lang()].first));

	// The next page should not celebrate this game again.
	onMount(() => () => (seven.fresh = null));
</script>

{#if isOn('seven')}
	<div aria-live="polite">
		{#if shown && done}
			{#await loadFeature('seven', lang()) then text}
				<section class={{ fresh: seven.fresh }} aria-label={text.title}>
					<div class="badge"><Badge badge={seven.badge} fresh={seven.fresh} /></div>
					<div>
						{#if seven.fresh}
							<p class="cheer">{text.cheer(done)}</p>
							<p>{text.filled(t.variants[seven.fresh])}</p>
						{/if}
						<p>{next ? `${text.progress(number(done))} ${text.next(t.variants[next])}` : text.all}</p>
						<p class="links">
							<!-- A full load, because that page is sent with its own headers. See usesEngine in links.ts. -->
							{#if next}<a href={to(`/play/${next}`)} data-sveltekit-reload>{t.rules[next].play}</a>{/if}
							<a href={to('/you')}>{text.see}</a>
						</p>
					</div>
				</section>
			{/await}
		{/if}
	</div>
{/if}

<style>
	section {
		display: flex;
		align-items: center;
		gap: 16px;
		margin-top: 16px;
		padding: 12px 0;
		border-top: 1px solid #ccc;
		border-bottom: 1px solid #ccc;
	}

	.fresh {
		padding: 16px 12px;
		border: 3px solid #000;
	}

	.badge {
		flex: none;
		width: 72px;
	}

	.fresh .badge {
		width: 104px;
	}

	p {
		margin: 0;
	}

	.cheer {
		font-size: 26px;
		font-stretch: 116%;
		font-weight: 700;
		line-height: 1.15;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 20px;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		font-weight: 600;
	}
</style>
