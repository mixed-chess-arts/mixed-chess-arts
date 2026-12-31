<script lang="ts">
	import symbol from '#lib/assets/symbols/atomic.svg';
	import Diagram from '#lib/board/Diagram.svelte';
	import { boardPictures } from '#lib/board/shapes.ts';
	import Video from '#lib/site/Video.svelte';
	import { en } from '#lib/text/en.ts';
	import { atomicExamples, atomicVideoId } from '#lib/variants/atomic.ts';

	const text = en.atomicRules;
	const pictures = Object.entries(boardPictures('atomic')).map(([name, value]) => `${name}:${value}`).join(';');
</script>

<svelte:head>
	<title>{en.home.howItWorks} | {en.siteName}</title>
	<meta name="description" content={text.description} />
</svelte:head>

{#snippet play()}
	<div class="actions">
		<!-- Play pages need a full load, so that they arrive with the engine's headers. -->
		<a class="action main" href="/play/atomic" data-sveltekit-reload>{text.playComputer}</a>
		<a class="action" href="/play/atomic/friend" data-sveltekit-reload>{text.playFriend}</a>
	</div>
{/snippet}

<main style={pictures}>
	<!-- The symbol is decoration: the heading already says the name. -->
	<h1><img src={symbol} alt="" width="100" height="100" />{en.variants.atomic}</h1>
	<p class="intro">{text.intro}</p>
	{@render play()}

	<div class="video"><Video id={atomicVideoId} title={text.video} /></div>

	<ol>
		{#each atomicExamples as { id, fen, marks } (id)}
			<li>
				<Diagram {fen} {marks} label={text.steps[id].picture} />
				<h2>{text.steps[id].title}</h2>
				<p>{text.steps[id].text}</p>
			</li>
		{/each}
	</ol>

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
		display: flex;
		align-items: center;
		gap: 0.25em;
		font-size: clamp(40px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1;
		letter-spacing: -0.02em;
	}

	/* Sized in em, so it grows and shrinks with the heading. */
	h1 img {
		flex: none;
		width: 1.1em;
		height: 1.1em;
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
