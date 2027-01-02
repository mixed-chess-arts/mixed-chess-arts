<script lang="ts">
	import { page } from '$app/state';
	import logo from '#lib/assets/favicon.svg';
	import { saveLang } from '#lib/text/choose.ts';
	import { languages, withoutLang } from '#lib/text/languages.ts';
	import { lang, to, words } from '#lib/text/index.ts';
	import { playable } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { discordUrl, usesEngine } from './links.ts';

	const t = $derived(words());
	const path = $derived(withoutLang(page.url.pathname));
	/** The list under Variants. Only a mouse opens it: a tap goes straight to the Variants page. */
	let open = $state(false);
	const close = () => (open = false);
	/** Whether the pointer is over Variants or its list, even if the list has been closed. */
	let inside = $state(false);

	function enter(event: PointerEvent) {
		inside = true;
		open = event.pointerType !== 'touch';
	}

	function leave() {
		inside = false;
		open = false;
	}

	/** The links that a small screen has no room for. A wide one always shows them, and has no button. */
	let more = $state(false);
	let moreBox: HTMLElement;
	let moreButton: HTMLElement;
	const others = $derived([
		{ path: '/survival', name: t.nav.survival },
		{ path: '/g/new', name: t.nav.friend },
		{ path: '/analysis', name: t.nav.analysis }
	]);

	/** Closes the list once a tap or the Tab key goes somewhere else. */
	function elsewhere(target: EventTarget | null) {
		if (target instanceof Node && !moreBox.contains(target)) more = false;
	}

	function escape(event: KeyboardEvent) {
		if (event.key !== 'Escape') return;
		close();
		if (more) moreButton.focus();
		more = false;
	}

	/** `page` on the Variants page itself, and `true` on the pages inside it. Both are underlined. */
	const variantsState = $derived(path === '/variants' ? 'page' : page.params.variant ? 'true' : undefined);
</script>

<header>
	<div>
		<a class="home" href={to('/')}>
			<img src={logo} alt="" width="36" height="36" />
			<span translate="no">{t.siteName}</span>
		</a>
		<nav aria-label={t.nav.label}>
			<!-- The role says this box means nothing by itself. Keyboards and screen readers use the link inside. -->
			<div class={['menu', { inside }]} role="presentation" onpointerenter={enter} onpointerleave={leave}>
				<a href={to('/variants')} aria-current={variantsState} onclick={close}>{t.nav.variants}</a>
				{#if open}
					<ul>
						{#each playable as variant (variant)}
							<li>
								<a href={to(`/${variant}`)} aria-current={path === `/${variant}` ? 'page' : undefined} onclick={close}>
									<img src={symbols[variant]} alt="" />{t.variants[variant]}
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
			<a href={to('/puzzle')} aria-current={path === '/puzzle' ? 'page' : undefined}>{t.nav.puzzle}</a>
			<div class="more" bind:this={moreBox} onfocusout={(event) => elsewhere(event.relatedTarget)}>
				<button
					type="button"
					class={{ current: others.some((other) => other.path === path) }}
					aria-expanded={more}
					aria-controls="more"
					bind:this={moreButton}
					onclick={() => (more = !more)}
				>
					{t.nav.more}
				</button>
				<div id="more" class={{ open: more }}>
					{#each others as other (other.path)}
						<!-- Pages with the engine need a full load. See usesEngine in links.ts. -->
						<a
							href={to(other.path)}
							aria-current={path === other.path ? 'page' : undefined}
							data-sveltekit-reload={usesEngine(other.path) || undefined}
							onclick={() => (more = false)}>{other.name}</a
						>
					{/each}
					<a href={discordUrl}>{t.nav.discord}</a>
				</div>
			</div>
			{#if lang() !== 'en'}
				<!-- For someone whose browser asked for a language they can't read. -->
				<a href={path} lang="en" hreflang="en" data-sveltekit-reload onclick={() => saveLang('en')}>{languages.en.name}</a>
			{/if}
		</nav>
	</div>
</header>

<svelte:window onkeydown={escape} onpointerdown={(event) => elsewhere(event.target)} />

<style>
	header {
		border-bottom: 1px solid #000;
	}

	header > div {
		box-sizing: border-box;
		max-width: 1360px;
		margin: 0 auto;
		padding: 4px 16px;
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
	}

	a {
		display: flex;
		align-items: center;
		min-height: 48px;
		text-decoration: none;
		white-space: nowrap;
	}

	.home {
		gap: 8px;
		font-size: 15px;
		font-weight: 700;
		font-stretch: 105%;
	}

	img {
		width: 28px;
		height: 28px;
	}

	/* Goes onto a second line if a language's words are too long for a small phone. */
	nav {
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0 16px;
	}

	nav a,
	.more button {
		font-size: 15px;
		font-weight: 500;
		text-underline-offset: 8px;
		text-decoration-thickness: 2px;
	}

	nav a:hover,
	nav a[aria-current],
	.more button:hover,
	.more button.current {
		text-decoration-line: underline;
	}

	.menu {
		position: relative;
	}

	/* Touches the link above, so the mouse never leaves the menu on the way down. */
	.menu ul {
		position: absolute;
		z-index: 100; /* over the board */
		top: 100%;
		left: -16px;
		margin: 0;
		padding: 8px 0;
		border: 1px solid #000;
		background: #fff;
		list-style: none;
	}

	/* A video keeps mouse movements to itself, so after a quick flick onto one, the menu would never
	   know that the mouse had left. */
	:global(body:has(.menu.inside) iframe) {
		pointer-events: none;
	}

	.menu li a {
		gap: 10px;
		padding: 0 24px 0 16px;
	}

	.menu li img {
		width: 22px;
		height: 22px;
	}

	.more {
		position: relative;
	}

	.more button {
		min-width: 44px;
		min-height: 48px;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		font-family: inherit;
		cursor: pointer;
	}

	.more button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	#more {
		display: none;
		position: absolute;
		z-index: 100; /* over the board */
		top: 100%;
		right: 0;
		padding: 8px 0;
		border: 1px solid #000;
		background: #fff;
	}

	#more.open {
		display: block;
	}

	#more a {
		padding: 0 20px;
	}

	/* From the edge of the page, not the button, so that long words have room. */
	@media (max-width: 599px) {
		header > div {
			position: relative;
		}

		.more {
			position: static;
		}

		#more {
			right: 16px;
		}
	}

	/* No room for the name on the smallest phones. Screen readers still get it. */
	@media (max-width: 389px) {
		/* Makes the link 44 px wide, with the logo still in the same place. */
		.home {
			margin-left: -8px;
			padding: 0 8px;
		}

		.home span {
			position: absolute;
			width: 1px;
			height: 1px;
			overflow: hidden;
			clip-path: inset(50%);
		}
	}

	@media (min-width: 600px) {
		header > div {
			padding: 16px 40px;
		}

		.home {
			gap: 12px;
			font-size: 17px;
			font-stretch: 115%;
		}

		img {
			width: 36px;
			height: 36px;
		}

		nav {
			gap: 0 28px;
		}
	}

	/* Room for every link, so they join the row and the button goes. */
	@media (min-width: 1000px) {
		.more button {
			display: none;
		}

		.more,
		#more,
		#more.open {
			display: contents;
		}

		#more a {
			padding: 0;
		}
	}
</style>
