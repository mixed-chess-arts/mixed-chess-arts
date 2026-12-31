<!-- A widescreen YouTube video that scales with the page. -->
<script lang="ts">
	interface Props {
		/** The part of the YouTube address after `v=`. */
		id: string;
		/** Read out by screen readers. */
		title: string;
	}

	let { id, title }: Props = $props();
</script>

<!-- youtube-nocookie.com is YouTube's own privacy-enhanced player. It needs the referrer to play. -->
<iframe
	src="https://www.youtube-nocookie.com/embed/{id}?rel=0"
	{title}
	loading="lazy"
	allow="encrypted-media; fullscreen; picture-in-picture; web-share"
	referrerpolicy="strict-origin-when-cross-origin"
	allowfullscreen
></iframe>

<style>
	iframe {
		display: block;
		width: 100%;
		/* Never taller than the screen, so it also fits a phone held sideways. */
		max-width: min(800px, (100vh - 32px) * 16 / 9);
		aspect-ratio: 16 / 9;
		border: 0;
		background: #000;
	}

	iframe:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}
</style>
