<script lang="ts">
	import Table from '#lib/play/Table.svelte';
	import Head from '#lib/site/Head.svelte';
	import { to, words } from '#lib/text/index.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import type { PageProps } from './$types';

	const t = $derived(words());
	let { params }: PageProps = $props();
	// Play pages always arrive by a full load, but $derived keeps this right either way.
	const variant = $derived(params.variant);
	const text = $derived(t.rules[variant]);
</script>

<Head title={t.variants[variant]} description={text.playIntro} image={variant} />

<main id="main" tabindex="-1">
	<Table {variant} computer="engine">
		{#snippet intro()}
			<h1 class="with-symbol"><img src={symbols[variant]} alt="" width="100" height="100" />{t.variants[variant]}</h1>
			<p>{text.playIntro}</p>
		{/snippet}
		{#snippet extra()}
			<a href={to(`/${variant}`)}>{text.how}</a>
			<a href={to(`/play/${variant}/friend`)}>{t.rulesPage.playFriend}</a>
		{/snippet}
	</Table>
</main>

<style>
	h1 {
		font-size: clamp(28px, 5vw, 56px);
		letter-spacing: -0.02em;
	}

	p {
		margin: 4px 0 0;
	}

	a {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-right: 24px;
	}
</style>
