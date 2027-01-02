<script lang="ts">
	import { onMount } from 'svelte';
	import '../app.css';
	import { page } from '$app/state';
	import favicon from '#lib/assets/favicon.svg';
	import font from '#lib/assets/fonts/archivo-latin.woff2';
	import { recallStyles } from '#lib/board/style.svelte.ts';
	import { catchUpLang } from '#lib/text/choose.ts';
	import { languages, langOf, withoutLang } from '#lib/text/languages.ts';
	import { words } from '#lib/text/index.ts';
	import { watchGames } from '#lib/seven/seven.svelte.ts';
	import { usesEngine } from '#lib/site/links.ts';
	import { isOn } from '#lib/site/switches.ts';
	import Footer from '#lib/site/Footer.svelte';
	import Header from '#lib/site/Header.svelte';
	import type { LayoutProps } from './$types';

	const t = $derived(words());
	// A layout wraps every page. `children` is the page itself, as in React.
	let { children }: LayoutProps = $props();

	// Leaving a page that uses the engine needs a full load, or its headers stay behind and block YouTube.
	const reload = $derived(usesEngine(withoutLang(page.url.pathname)) ? '' : 'off');

	onMount(recallStyles);
	onMount(catchUpLang);
	onMount(() => (isOn('seven') ? watchGames() : undefined));

	// Each page is built with the right language. This is for 404.html, which serves every language.
	$effect(() => {
		document.documentElement.lang = languages[langOf(page.url.pathname)].tag;
	});
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<link rel="preload" href={font} as="font" type="font/woff2" crossorigin="anonymous" />
</svelte:head>

<div style="display: contents" data-sveltekit-reload={reload}>
	<!-- Seen only when the Tab key reaches it. It jumps past the menu. -->
	<a class="skip" href="#main">{t.nav.skip}</a>
	<Header />
	{@render children()}
	<Footer />
</div>
