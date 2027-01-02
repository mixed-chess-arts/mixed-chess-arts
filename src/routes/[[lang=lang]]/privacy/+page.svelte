<script lang="ts">
	import LegalPage from '#lib/site/LegalPage.svelte';
	import { privacyPolicy } from '#lib/site/privacy.ts';
	import { lang, words } from '#lib/text/index.ts';
	import { languages } from '#lib/text/languages.ts';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const text = $derived(words().legal.privacy);
	const legal = $derived(privacyPolicy(data.words, languages[lang()].tag));
</script>

<LegalPage title={text.title} description={text.description} {legal}>
	{#snippet note()}
		{#if lang() !== 'en'}<p>{data.words.official} <a href="/privacy" hreflang="en" data-sveltekit-reload>{data.words.links.english}</a></p>{/if}
	{/snippet}
</LegalPage>
