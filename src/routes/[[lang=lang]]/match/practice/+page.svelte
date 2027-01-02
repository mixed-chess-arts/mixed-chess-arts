<script lang="ts">
	import PracticeRoom from '#lib/match/PracticeRoom.svelte';
	import Head from '#lib/site/Head.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<Head title={data.words.practice.title} description={data.words.practice.text} image="home" hidden />

<main id="main" tabindex="-1"><PracticeRoom text={data.words} shared={data.shared} reminders={data.reminders} /></main>
