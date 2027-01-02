<script lang="ts">
	import HostStart from '#lib/night/HostStart.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Head title={data.words.host.title} description={data.words.description} image="home" hidden />
<main id="main" tabindex="-1"><HostStart text={data.words} /></main>
