<script lang="ts">
	import Host from '#lib/night/Host.svelte';
	import HostKey from '#lib/night/HostKey.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data, params }: PageProps = $props();
</script>

<Head title={data.words.host.title} description={data.words.description} image="home" hidden />
<main id="main" tabindex="-1">
	<HostKey text={data.words}>
		<!-- The id is only right once the page runs, and the key is only there then. -->
		{#snippet children(key)}{#key params.id}<Host id={params.id} hostKey={key} text={data.words} />{/key}{/snippet}
	</HostKey>
</main>
