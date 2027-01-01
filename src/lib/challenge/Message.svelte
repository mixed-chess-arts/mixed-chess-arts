<!-- A page with only a title and a few words, such as "This game is full". -->
<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		title: string;
		text: string;
		/** Buttons and links. */
		children?: Snippet;
	}
	let { title, text, children }: Props = $props();
</script>

<div class="message">
	<h1>{title}</h1>
	<p role="status">{text}</p>
	{#if children}<div class="actions">{@render children()}</div>{/if}
</div>

<style>
	.message {
		max-width: 560px;
	}

	h1 {
		font-size: clamp(32px, 5vw, 56px);
		letter-spacing: -0.02em;
	}

	p {
		margin: 16px 0 24px;
	}
</style>
