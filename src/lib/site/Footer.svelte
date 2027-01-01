<script lang="ts">
	import { page } from '$app/state';
	import qr from '#lib/assets/discord-qr.png';
	import { saveLang } from '#lib/text/choose.ts';
	import { inLang, languages, published, withoutLang } from '#lib/text/languages.ts';
	import { lang, to, words } from '#lib/text/index.ts';
	import { discordUrl, sourceUrl } from './links.ts';

	const t = $derived(words());
	const path = $derived(withoutLang(page.url.pathname));
</script>

<footer>
	<div>
		<section aria-labelledby="discord">
			<h2 id="discord">{t.footer.title}</h2>
			<p>{t.footer.text}</p>
			<a class="action" href={discordUrl}>{t.footer.join}</a>
			<span class="links">
				<a class="source" href={sourceUrl}>{t.footer.source}</a>
				<a class="source" href={to('/licences')}>{t.licences.title}</a>
				<a class="source" href={to('/privacy')}>{t.legal.privacy.title}</a>
				<a class="source" href={to('/terms')}>{t.legal.terms.title}</a>
			</span>
		</section>
		<!-- For someone at a computer who wants Discord on their phone. -->
		<figure>
			<img src={qr} alt={t.footer.qrAlt} width="160" height="160" loading="lazy" />
			<figcaption>{t.footer.qrCaption}</figcaption>
		</figure>
	</div>
	{#if published.length > 1}
		<!-- A full load, because a game in progress keeps the words it started with. -->
		<nav aria-label={t.footer.languages} data-sveltekit-reload>
			{#each published as each (each)}
				<a
					href={inLang(each, path)}
					lang={languages[each].tag}
					hreflang={languages[each].tag}
					aria-current={each === lang() ? 'true' : undefined}
					onclick={() => saveLang(each)}
				>
					{languages[each].name}
				</a>
			{/each}
		</nav>
	{/if}
	{#if lang() !== 'en' && !languages[lang()].reviewedBy}
		<p class="new">{t.footer.unreviewed} <a href={discordUrl}>{t.footer.tellUs}</a></p>
	{/if}
</footer>

<style>
	footer {
		background: #000;
		color: #fff;
	}

	div,
	nav {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 40px 16px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 40px;
	}

	nav {
		flex-wrap: wrap;
		justify-content: flex-start;
		gap: 0 24px;
		padding-block: 12px;
		border-top: 1px solid #fff;
	}

	nav a {
		display: flex;
		align-items: center;
		min-height: 44px;
		min-width: 44px;
		font-size: 15px;
	}

	/* Our Vietnamese letters are a 34 KB file, too much for two letters in one link. */
	:global(html:not(:lang(vi))) nav a:lang(vi) {
		font-family: system-ui, sans-serif;
	}

	nav a[aria-current] {
		font-weight: 700;
		text-decoration: none;
	}

	.new {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 0 16px 24px;
		font-size: 15px;
	}

	.new a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
	}

	h2 {
		font-size: 32px;
	}

	p {
		margin: 12px 0 20px;
	}

	.links {
		display: flex;
		flex-wrap: wrap;
		gap: 0 24px;
		margin-top: 16px;
	}

	.source {
		display: flex;
		align-items: center;
		width: fit-content;
		min-height: 44px;
		font-size: 15px;
	}

	figure {
		display: none;
		margin: 0;
		text-align: center;
		font-size: 15px;
	}

	img {
		display: block;
		margin-bottom: 8px;
	}

	@media (min-width: 860px) {
		div {
			padding: 56px 40px;
		}

		nav {
			padding: 12px 40px;
		}

		.new {
			padding: 0 40px 24px;
		}

		figure {
			display: block;
		}
	}
</style>
