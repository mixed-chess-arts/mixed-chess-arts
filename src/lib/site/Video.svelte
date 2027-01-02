<!-- A YouTube video. Until someone plays it, this shows our own picture of it, and YouTube hears nothing. -->
<script lang="ts">
	interface Props {
		id: string;
		picture: string;
		/** Read out by screen readers, and shown under the video. */
		title: string;
	}

	let { id, picture, title }: Props = $props();

	let playing = $state(false);

	/** Until our code has loaded, the link opens the video on YouTube instead. */
	function play(event: MouseEvent) {
		if (event.ctrlKey || event.metaKey || event.shiftKey) return; // they want a new tab
		event.preventDefault();
		playing = true;
	}
</script>

<div>
	{#if playing}
		<!-- youtube-nocookie.com is YouTube's own privacy-enhanced player. It needs the referrer to play. -->
		<!-- The link they pressed has gone, so the keyboard moves to the player. -->
		<iframe
			src="https://www.youtube-nocookie.com/embed/{id}?autoplay=1&rel=0"
			{title}
			allow="autoplay; encrypted-media; fullscreen; picture-in-picture; web-share"
			referrerpolicy="strict-origin-when-cross-origin"
			allowfullscreen
			{@attach (frame) => frame.focus()}
		></iframe>
		<p>{title}</p>
	{:else}
		<a href="https://www.youtube.com/watch?v={id}" onclick={play}>
			<img src={picture} alt="" width="800" height="450" loading="lazy" />
			<p><svg viewBox="0 0 12 14" width="12" height="14" aria-hidden="true"><path d="M0 0l12 7L0 14z" /></svg>{title}</p>
		</a>
	{/if}
</div>

<style>
	div {
		/* Never taller than the screen, so it also fits a phone held sideways. */
		max-width: min(800px, (100vh - 76px) * 16 / 9);
	}

	a {
		display: block;
		color: inherit;
		text-decoration: none;
	}

	iframe,
	img {
		display: block;
		width: 100%;
		height: auto;
		aspect-ratio: 16 / 9;
		border: 0;
		background: #000;
	}

	p {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		gap: 10px;
		min-height: 44px;
		margin: 0;
		padding: 8px 0;
		font-weight: 600;
	}

	svg {
		flex: none;
		fill: currentColor;
	}

	a:hover p {
		text-decoration: underline;
	}

	a:focus-visible,
	iframe:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}
</style>
