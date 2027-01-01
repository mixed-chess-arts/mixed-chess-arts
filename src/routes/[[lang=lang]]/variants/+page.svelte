<script lang="ts">
	import Diagram from '#lib/board/Diagram.svelte';
	import { boards, boardShape } from '#lib/board/boards.ts';
	import { charactersFor } from '#lib/board/style.svelte.ts';
	import { boardPictures } from '#lib/board/shapes.ts';
	import Head from '#lib/site/Head.svelte';
	import { to, words } from '#lib/text/index.ts';
	import { playable, rulesPages, type PlayableVariant } from '#lib/variants/index.ts';
	import { symbols } from '#lib/variants/symbols.ts';

	const t = $derived(words());
	const text = $derived(t.variantsPage);
	const pictures = (variant: PlayableVariant) =>
		Object.entries(boardPictures(variant, 'white', charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';');
</script>

<Head title={text.title} description={text.description} image="variants" />

<main id="main" tabindex="-1">
	<h1>{text.title}</h1>
	<p class="intro">{text.intro}</p>

	<ul>
		{#each playable as variant (variant)}
			<li>
				<!-- Decoration: the words below say the same thing. -->
				<div class="cover" style="{pictures(variant)};{boardShape(boards[variant])}"><Diagram {variant} {...rulesPages[variant].cover} /></div>
				<h2 class="with-symbol"><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</h2>
				<p>{t.rules[variant].summary}</p>
				<div class="actions">
					<a class="action main" href={to(`/play/${variant}`)} data-sveltekit-reload>{t.rules[variant].play}</a>
					<a class="action" href={to(`/${variant}`)}>{t.rules[variant].how}</a>
				</div>
			</li>
		{/each}
	</ul>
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

	.intro {
		max-width: 34em;
		margin: 16px 0 0;
		font-size: 20px;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
		gap: 48px 40px;
		margin: 40px 0;
		padding: 0;
		list-style: none;
	}

	li {
		display: flex;
		flex-direction: column;
	}

	/* Every cover takes up a square, so the headings line up beside a taller board. */
	.cover {
		aspect-ratio: 1;
		padding: 0 calc((1 - min(1, var(--cols) / var(--rows))) * 50%);
	}

	h2 {
		margin: 20px 0 8px;
		font-size: 26px;
	}

	li p {
		margin: 0 0 16px;
	}

	/* Buttons line up along the bottom, however long the words are. */
	li .actions {
		flex-direction: column;
		margin-top: auto;
	}

	@media (min-width: 860px) {
		main {
			padding: 64px 40px 88px;
		}
	}
</style>
