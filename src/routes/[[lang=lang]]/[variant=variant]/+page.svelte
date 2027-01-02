<script lang="ts">
	import Diagram from '#lib/board/Diagram.svelte';
	import StyleSwitch from '#lib/board/StyleSwitch.svelte';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import { boardPictures } from '#lib/board/shapes.ts';
	import Video from '#lib/site/Video.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { VariantText } from '#lib/text/en.ts';
	import { lang, to, words } from '#lib/text/index.ts';
	import { rulesPages } from '#lib/variants/index.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { videoFor } from '#lib/variants/videos.ts';
	import type { PageProps } from './$types';

	const t = $derived(words());
	// `params` holds the variable parts of the address. This one page serves every variant, and
	// moving between two of them reuses it, so everything here is $derived to stay up to date.
	let { params }: PageProps = $props();

	const variant = $derived(params.variant);
	const text: VariantText = $derived(t.rules[variant]);
	const { groups } = $derived(rulesPages[variant]);
	const video = $derived(videoFor(variant, lang()));
	const pictures = $derived(Object.entries(boardPictures(variant, 'white', charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';'));
</script>

<Head title={text.how} description={text.description} image={variant} />

{#snippet play()}
	<div class="actions">
		<!-- Play pages need a full load, so that they arrive with the engine's headers. -->
		<a class="action main" href={to(`/play/${variant}`)} data-sveltekit-reload>{t.rulesPage.playComputer}</a>
		<a class="action" href={to(`/play/${variant}/friend`)} data-sveltekit-reload>{t.rulesPage.playFriend}</a>
		<a class="action" href="{to('/g/new')}?variant={variant}">{t.nav.friend}</a>
	</div>
{/snippet}

<main id="main" tabindex="-1" style={pictures}>
	<!-- The symbol is decoration: the heading already says the name. -->
	<h1 class="with-symbol"><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</h1>
	<p class="intro">{text.intro}</p>
	{@render play()}

	{#if text.video}
		<!-- Moving to another variant starts its own video from the picture again. -->
		<div class="video">{#key video.id}<Video {...video} title={text.video} />{/key}</div>
	{/if}

	<div class="style"><StyleSwitch {variant} /></div>

	{#each groups as { title, examples }, index (index)}
		{#if title}<h2>{t.rulesPage.groups[title]}</h2>{/if}
		<ol>
			{#each examples as { id, fen, marks } (id)}
				<li>
					<Diagram {variant} {fen} {marks} label={text.steps[id].picture} />
					<svelte:element this={title ? 'h3' : 'h2'} class="step">{text.steps[id].title}</svelte:element>
					<p>{text.steps[id].text}</p>
				</li>
			{/each}
		</ol>
	{/each}

	{@render play()}
</main>

<style>
	main {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 24px 16px 48px;
		overflow-x: clip;
	}

	h1 {
		font-size: clamp(40px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1;
		letter-spacing: -0.02em;
	}

	.style:not(:empty) {
		margin-top: 40px;
	}

	.intro {
		max-width: 34em;
		margin: 16px 0 24px;
		font-size: 20px;
	}

	.video {
		margin-top: 40px;
	}

	ol {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
		gap: 40px;
		margin: 48px 0;
		padding: 0;
		list-style: none;
	}

	h2 {
		margin-top: 64px;
		font-size: clamp(28px, 3vw, 40px);
	}

	h2 + ol {
		margin-top: 24px;
	}

	.step {
		margin: 16px 0 6px;
		font-size: 22px;
	}

	li p {
		margin: 0;
	}

	@media (min-width: 860px) {
		main {
			padding: 64px 40px 88px;
		}
	}
</style>
