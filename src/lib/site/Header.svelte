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
	/** The list under Variants. Only a mouse on a wide screen opens it. Anything else goes straight to the Variants page. */
	let open = $state(false);
	/** Every link. A small screen folds them behind a button. */
	let menu: HTMLElement;
	function close() {
		open = false;
		// The oldest browsers have no popovers. They show the links in rows: see the styles.
		menu.hidePopover?.();
	}

	/** Whether the pointer is over Variants or its list, even if the list has been closed. */
	let inside = $state(false);

	function enter(event: PointerEvent) {
		inside = true;
		open = event.pointerType !== 'touch' && isWide();
	}

	function leave() {
		inside = false;
		open = false;
	}

	/** The same width as in the styles below. */
	const isWide = () => matchMedia('(min-width: 1000px)').matches;

	const others = $derived([
		{ path: '/puzzle', name: t.nav.puzzle },
		{ path: '/survival', name: t.nav.survival },
		{ path: '/g/new', name: t.nav.friend },
		{ path: '/analysis', name: t.nav.analysis }
	]);

	/**
	 * Closes the menu when the Tab key goes past its end, or on a press anywhere else. The browser does the
	 * second itself, but not on a board, which keeps touches to itself.
	 */
	function elsewhere(target: EventTarget | null) {
		if (target instanceof Node && !menu.parentElement!.contains(target)) close();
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
			<!-- The browser itself opens and closes a popover, so this works before our code has loaded. -->
			<button type="button" popovertarget="menu" aria-label={t.nav.menu}>
				<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18" /></svg>
			</button>
			<div id="menu" popover bind:this={menu} onfocusout={(event) => elsewhere(event.relatedTarget)}>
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
				{#each others as other (other.path)}
					<!-- Pages with the engine need a full load. See usesEngine in links.ts. -->
					<a
						href={to(other.path)}
						aria-current={path === other.path ? 'page' : undefined}
						data-sveltekit-reload={usesEngine(other.path) || undefined}
						onclick={close}>{other.name}</a
					>
				{/each}
				<a href={discordUrl}>{t.nav.discord}</a>
				{#if lang() !== 'en'}
					<!-- For someone whose browser asked for a language they can't read. -->
					<a href={path} lang="en" hreflang="en" data-sveltekit-reload onclick={() => saveLang('en')}>{languages.en.name}</a>
				{/if}
			</div>
		</nav>
	</div>
</header>

<svelte:window
	onkeydown={(event) => event.key === 'Escape' && (open = false)}
	onpointerdown={(event) => elsewhere(event.target)}
	onresize={() => isWide() && menu.hidePopover?.()}
/>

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

	/* One row. Browsers give a popover a box of its own, so most of this takes that away. */
	#menu {
		position: static;
		display: flex;
		flex-wrap: wrap;
		justify-content: flex-end;
		gap: 0 28px;
		margin: 0;
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		overflow: visible;
	}

	button {
		display: none;
		align-items: center;
		justify-content: center;
		width: 48px;
		height: 48px;
		margin-right: -10px; /* puts the lines, not the button, at the edge */
		padding: 0;
		border: 0;
		background: none;
		color: inherit;
		cursor: pointer;
	}

	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: -3px;
	}

	svg {
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
	}

	nav a {
		font-size: 15px;
		font-weight: 500;
		text-underline-offset: 8px;
		text-decoration-thickness: 2px;
	}

	nav a:hover,
	nav a[aria-current] {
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

	/* A phone shows only the logo and the button. Screen readers still get the name. */
	@media (max-width: 599px) {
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
	}

	/* No room for every link, so they fold into a list under the button. */
	@supports selector(:popover-open) {
		@media (max-width: 999px) {
			button {
				display: flex;
			}

			#menu {
				display: none;
				position: absolute;
				inset: 56px 16px auto auto; /* under the header */
				min-width: 220px;
				padding: 8px 0;
				border: 1px solid #000;
				background: #fff;
			}

			#menu:popover-open {
				display: block;
			}

			#menu a {
				padding: 0 20px;
				font-size: 17px;
			}
		}

		@media (min-width: 600px) and (max-width: 999px) {
			#menu {
				inset: 80px 40px auto auto;
			}
		}
	}
</style>
