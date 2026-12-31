<script lang="ts">
	import { page } from '$app/state';
	import logo from '#lib/assets/favicon.svg';
	import { en } from '#lib/text/en.ts';
	import { playable } from '#lib/variants/playable.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { discordUrl } from './links.ts';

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

	/** `page` on the Variants page itself, and `true` on the pages inside it. Both are underlined. */
	const variantsState = $derived(page.url.pathname === '/variants' ? 'page' : page.params.variant ? 'true' : undefined);
</script>

<header>
	<div>
		<a class="home" href="/">
			<img src={logo} alt="" width="36" height="36" />
			<span>{en.siteName}</span>
		</a>
		<nav aria-label={en.nav.label}>
			<!-- The role says this box means nothing by itself. Keyboards and screen readers use the link inside. -->
			<div class={['menu', { inside }]} role="presentation" onpointerenter={enter} onpointerleave={leave}>
				<a href="/variants" aria-current={variantsState} onclick={close}>{en.nav.variants}</a>
				{#if open}
					<ul>
						{#each playable as variant (variant)}
							<li>
								<a href="/{variant}" aria-current={page.url.pathname === `/${variant}` ? 'page' : undefined} onclick={close}>
									<img src={symbols[variant]} alt="" />{en.variants[variant]}
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
			<a href="/puzzle" aria-current={page.url.pathname === '/puzzle' ? 'page' : undefined}>{en.nav.puzzle}</a>
			<a href={discordUrl}>{en.nav.discord}</a>
		</nav>
	</div>
</header>

<svelte:window onkeydown={(event) => event.key === 'Escape' && close()} />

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

	nav {
		display: flex;
		gap: 16px;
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
			gap: 28px;
		}
	}
</style>
