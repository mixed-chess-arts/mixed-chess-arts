<!-- The link is ready. This waits for the friend to come. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import type { ChallengeText } from '#lib/text/challenge/en.ts';

	interface Props {
		text: ChallengeText;
		variantName: string;
		/** What you agreed to, such as "You play White. 5 min + 3 sec." */
		terms: string;
	}
	let { text, variantName, terms }: Props = $props();

	let link = $state('');
	let canShare = $state(false);
	/** What came of copying. */
	let news = $state('');
	let box: HTMLInputElement;

	onMount(() => {
		link = location.origin + location.pathname;
		canShare = !!navigator.share;
	});

	async function copy() {
		news = '';
		box.select();
		try {
			await navigator.clipboard.writeText(link);
			news = text.link.copied;
		} catch {
			// The link is selected now, so they can still copy it themselves.
			news = text.link.notCopied;
		}
	}

	async function share() {
		try {
			await navigator.share({ text: text.link.message(variantName), url: link });
		} catch {
			// They closed the share menu.
		}
	}
</script>

<div class="send">
	<h1>{text.link.title}</h1>
	<p>{variantName}. {terms}</p>
	<input type="text" readonly value={link} aria-label={text.link.label} translate="no" bind:this={box} onfocus={() => box.select()} />
	<div class="actions">
		<button type="button" class="action main" onclick={copy}>{text.link.copy}</button>
		{#if canShare}<button type="button" class="action" onclick={share}>{text.link.share}</button>{/if}
	</div>
	<p role="status" class="copied">{news}</p>
	<p>{text.link.waiting}</p>
</div>

<style>
	.send {
		max-width: 560px;
	}

	h1 {
		font-size: clamp(32px, 5vw, 56px);
		letter-spacing: -0.02em;
	}

	p {
		margin: 16px 0;
	}

	.copied {
		min-height: 1.5em;
		margin: 8px 0;
	}

	input {
		box-sizing: border-box;
		width: 100%;
		min-height: 52px;
		margin: 8px 0 12px;
		padding: 0 12px;
		border: 1px solid #000;
		border-radius: 0;
		background: #fff;
		color: #000;
		font: inherit;
		text-overflow: ellipsis;
	}

	input:focus-visible,
	button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	button {
		flex: 1 1 auto;
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}
</style>
