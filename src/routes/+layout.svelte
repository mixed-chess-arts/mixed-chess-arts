<script lang="ts">
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';
	import font from '#lib/assets/fonts/archivo-latin.woff2';
	import Footer from '#lib/site/Footer.svelte';
	import Header from '#lib/site/Header.svelte';
	import type { LayoutProps } from './$types';

	// A layout wraps every page. `children` is the page itself, as in React.
	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<Header />
{@render children()}
<Footer />
