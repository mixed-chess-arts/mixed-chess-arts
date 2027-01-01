<!-- SvelteKit shows this for any address that does not exist, or if a page breaks. -->
<script lang="ts">
	import { page } from '$app/state';
	import { lang, to, words } from '#lib/text/index.ts';
	import { firstGames } from '#lib/variants/first.ts';

	const t = $derived(words());
	/** The game on the home page, which differs by language. */
	const first = $derived(firstGames[lang()].first);
	const text = $derived(page.status === 404 ? t.notFound : t.broken);
</script>

<svelte:head>
	<title>{text.title} | {t.siteName}</title>
</svelte:head>

<main id="main" tabindex="-1">
	<h1>{text.title}</h1>
	<p>{text.text}</p>
	<!-- A full load, so this still works if the page itself is what broke. -->
	<div class="actions">
		<a class="action main" href={to('/')} data-sveltekit-reload>{t.rules[first].play}</a>
		<a class="action" href={to(`/${first}`)} data-sveltekit-reload>{t.rules[first].how}</a>
	</div>
</main>

<style>
	main {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 40px 16px 64px;
	}

	h1 {
		font-size: clamp(32px, 5vw, 68px);
		font-stretch: 118%;
		line-height: 1;
		letter-spacing: -0.02em;
	}

	p {
		max-width: 32em;
		margin: 16px 0 24px;
		font-size: 20px;
	}

	@media (min-width: 860px) {
		main {
			padding: 88px 40px 120px;
		}
	}
</style>
