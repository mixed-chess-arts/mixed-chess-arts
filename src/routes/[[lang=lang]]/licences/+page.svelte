<script lang="ts">
	import Head from '#lib/site/Head.svelte';
	import { works } from '#lib/site/licences.ts';
	import { sourceUrl } from '#lib/site/links.ts';
	import { words } from '#lib/text/index.ts';

	const t = $derived(words());
	const text = $derived(t.licences);
</script>

<Head title={text.title} description={text.description} image="home" />

<main id="main" tabindex="-1">
	<h1>{text.title}</h1>
	<p>{text.ours}</p>
	<p>{text.name}</p>
	<div class="actions">
		<a class="action main" href={sourceUrl}>{t.footer.source}</a>
		<a class="action" href="{sourceUrl}/blob/main/LICENSE">{text.read}</a>
	</div>

	<h2>{text.others}</h2>
	<ul>
		{#each works as { id, name, url, licence, licenceUrl } (id)}
			<li>
				<h3 translate="no"><a href={url}>{name}</a></h3>
				<p>{text.uses[id]}</p>
				<a class="licence" href={licenceUrl}>{text.under(licence)}</a>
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
	}

	h1 {
		font-size: clamp(40px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1;
		letter-spacing: -0.02em;
	}

	h2 {
		margin-top: 56px;
		font-size: clamp(28px, 3vw, 40px);
	}

	h3 {
		font-size: 22px;
	}

	h3 a,
	.licence {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	p {
		max-width: 34em;
		margin: 16px 0 0;
	}

	.actions {
		margin-top: 24px;
	}

	ul {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
		gap: 24px 40px;
		margin: 16px 0 0;
		padding: 0;
		list-style: none;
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
