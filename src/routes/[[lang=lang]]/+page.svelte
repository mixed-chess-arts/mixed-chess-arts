<script lang="ts">
	import FirstGame from '#lib/play/FirstGame.svelte';
	import { discordUrl, usesEngine } from '#lib/site/links.ts';
	import Head from '#lib/site/Head.svelte';
	import { lang, to, words } from '#lib/text/index.ts';
	import { firstGames } from '#lib/variants/first.ts';

	const t = $derived(words());
	const features = $derived([
		{ id: 'survival', path: '/survival', name: t.nav.survival, ...t.home.features.survival },
		{ id: 'friend', path: '/g/new', name: t.nav.friend, ...t.home.features.friend },
		{ id: 'analysis', path: '/analysis', name: t.nav.analysis, ...t.home.features.analysis }
	]);
</script>

<!-- Only some languages start with atomic. -->
<Head description={firstGames[lang()].first === 'atomic' ? t.home.description : t.share.home} image="home" />

<main id="main" tabindex="-1">
	<FirstGame>
		{#snippet title()}
			<h1>
				{#each t.home.headline as line (line)}<span>{line} </span>{/each}
			</h1>
		{/snippet}
		{#snippet extra()}
			<p class="about">{t.home.about}</p>
			<div class="actions">
				<a class="action" href={discordUrl}>{t.home.discord}</a>
			</div>
		{/snippet}
	</FirstGame>

	<section aria-labelledby="variants">
		<div>
			<h2 id="variants">{t.variantsPage.title}</h2>
			<p>{t.variantsPage.teaser}</p>
			<a class="action" href={to('/variants')}>{t.variantsPage.see}</a>
		</div>
	</section>

	<div class="band">
		<div class="features">
			{#each features as { id, path, name, teaser, go } (id)}
				<section aria-labelledby={id}>
					<h2 {id}>{name}</h2>
					<p>{teaser}</p>
					<a class="action" href={to(path)} data-sveltekit-reload={usesEngine(path) || undefined}>{go}</a>
				</section>
			{/each}
		</div>
	</div>

	<section aria-labelledby="puzzle">
		<div>
			<h2 id="puzzle">{t.puzzle.title}</h2>
			<p>{t.puzzle.teaser}</p>
			<a class="action" href={to('/puzzle')}>{t.puzzle.solveToday}</a>
		</div>
	</section>
</main>

<style>
	h1 {
		font-size: clamp(30px, 4.7vw, 64px);
		font-stretch: 118%;
		line-height: 1;
		letter-spacing: -0.02em;
	}

	h1 span {
		display: block;
	}

	p {
		max-width: 32em;
		margin: 10px 0 0;
		line-height: 1.4;
	}

	.about {
		margin: 12px 0 16px;
	}

	.actions .action {
		flex: 1 1 auto;
	}

	main > section,
	.band {
		border-top: 1px solid #000;
	}

	section div,
	.features {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 40px 16px;
	}

	.features {
		display: grid;
		gap: 40px;
	}

	h2 {
		font-size: 32px;
	}

	section .action {
		margin-top: 20px;
	}

	@media (min-width: 860px) {
		section div,
		.features {
			padding: 56px 40px;
		}

		/* The buttons line up, however long the words above them are. */
		.features {
			grid-template-columns: repeat(3, 1fr);
		}

		.features section {
			display: flex;
			flex-direction: column;
			align-items: flex-start;
		}

		.features .action {
			margin-top: auto;
		}

		.features p {
			margin-bottom: 20px;
			font-size: 17px;
		}

		p {
			margin-top: 24px;
			font-size: 20px;
			line-height: 1.5;
		}

		.about {
			font-size: 17px;
		}
	}
</style>
