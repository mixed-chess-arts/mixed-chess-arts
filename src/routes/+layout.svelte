<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import font from '#lib/assets/fonts/archivo-latin.woff2';
	import Footer from '#lib/site/Footer.svelte';
	import Header from '#lib/site/Header.svelte';
	import type { LayoutProps } from './$types';

	// A layout wraps every page. `children` is the page itself, as in React.
	let { children }: LayoutProps = $props();

	// Leaving a play page needs a full load, or its headers stay behind and block YouTube.
	const reload = $derived(page.url.pathname.startsWith('/play/') ? '' : 'off');
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<div style="display: contents" data-sveltekit-reload={reload}>
	<Header />
	{@render children()}
	<Footer />
</div>
