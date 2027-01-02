<script lang="ts">
	import LegalPage from '#lib/site/LegalPage.svelte';
	import { words } from '#lib/text/index.ts';
	import { terms } from '#lib/text/legal.ts';

	const text = $derived(words().legal.terms);
</script>

<LegalPage title={text.title} description={text.description} legal={terms} englishOnly />
