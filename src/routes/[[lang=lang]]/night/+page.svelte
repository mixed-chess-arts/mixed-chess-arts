<script lang="ts">
	import Landing from '#lib/night/Landing.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<!-- Hidden until nights are on the live site. -->
<Head title={data.words.title} description={data.words.description} image="home" hidden />
<main id="main" tabindex="-1"><Landing text={data.words} /></main>
