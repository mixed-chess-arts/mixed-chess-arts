<script lang="ts">
	import { page } from '$app/state';
	import logo from '#lib/assets/favicon.svg';
	import { en } from '#lib/text/en.ts';
	import { discordUrl } from './links.ts';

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
			<a href="/variants" aria-current={variantsState}>{en.nav.variants}</a>
			<a href="/puzzle" aria-current={page.url.pathname === '/puzzle' ? 'page' : undefined}>{en.nav.puzzle}</a>
			<a href={discordUrl}>{en.nav.discord}</a>
		</nav>
	</div>
</header>

<style>
	header {
		border-bottom: 1px solid #000;
	}

	div {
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
		div {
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
