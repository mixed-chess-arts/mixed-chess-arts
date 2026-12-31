<script lang="ts">
	import AtomicTable from '#lib/play/AtomicTable.svelte';
	import { discordUrl } from '#lib/site/links.ts';
	import { en } from '#lib/text/en.ts';
</script>

<svelte:head>
	<title>{en.siteName}</title>
	<meta name="description" content={en.home.description} />
</svelte:head>

<main>
	<AtomicTable computer="simple">
		{#snippet intro()}
			<h1>
				{#each en.home.headline as line (line)}<span>{line} </span>{/each}
			</h1>
			<p>{en.home.hint}</p>
		{/snippet}
		{#snippet extra()}
			<div class="actions">
				<a class="action main" href="/atomic">{en.home.howItWorks}</a>
				<a class="action" href={discordUrl}>{en.home.discord}</a>
			</div>
			<p class="about">{en.home.about}</p>
		{/snippet}
	</AtomicTable>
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
		margin-top: 24px;
	}

	.actions .action {
		flex: 1 1 auto;
	}

	@media (min-width: 860px) {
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
