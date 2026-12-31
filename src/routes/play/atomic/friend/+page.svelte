<script lang="ts">
	import symbol from '#lib/assets/symbols/atomic.svg';
	import AtomicTable from '#lib/play/AtomicTable.svelte';
	import { en } from '#lib/text/en.ts';
</script>

<svelte:head>
	<title>{en.play.friendTitle} | {en.siteName}</title>
	<meta name="description" content={en.play.friendIntro} />
</svelte:head>

<main>
	<AtomicTable>
		{#snippet intro()}
			<h1 class="with-symbol"><img src={symbol} alt="" width="100" height="100" />{en.play.friendTitle}</h1>
			<p>{en.play.friendIntro}</p>
		{/snippet}
		{#snippet extra()}
			<a href="/atomic">{en.home.howItWorks}</a>
			<a href="/play/atomic">{en.atomicRules.playComputer}</a>
		{/snippet}
	</AtomicTable>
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
