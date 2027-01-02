<!-- Asks for the host's key, unless this device has it, and then shows what it is for. -->
<script lang="ts">
	import { onMount, type Snippet } from 'svelte';
	import { TooMany } from '#lib/challenge/line.ts';
	import { isSecret } from '#lib/challenge/protocol.ts';
	import type { NightText } from '#lib/text/night/en.ts';
	import './night.css';
	import type { NightSummary } from './results.ts';
	import { forgetHostKey, keepHostKey, openNights, recallHostKey, WrongKey } from './calls.ts';

	interface Props {
		text: NightText;
		/** Gets the key, and the nights that are not over. */
		children: Snippet<[key: string, open: NightSummary[]]>;
	}
	let { text, children }: Props = $props();

	let typed = $state('');
	let key: string | undefined = $state();
	let open: NightSummary[] = $state.raw([]);
	let problem = $state('');
	/** Nothing to show until we know whether this device has the key. */
	let busy = $state(true);

	onMount(() => {
		const kept = recallHostKey();
		if (kept) check(kept);
		else busy = false;
	});

	async function check(wanted: string) {
		busy = true;
		problem = '';
		try {
			if (!isSecret(wanted)) throw new WrongKey();
			open = await openNights(wanted);
			keepHostKey(wanted);
			key = wanted;
		} catch (error) {
			if (error instanceof WrongKey) {
				forgetHostKey();
				problem = text.host.wrongKey;
			} else {
				if (!(error instanceof TooMany)) console.error(error);
				problem = error instanceof TooMany ? text.tooMany : text.failed;
				typed = wanted;
			}
		} finally {
			busy = false;
		}
	}
</script>

{#if key}
	{@render children(key, open)}
{:else}
	<div class="night">
		<h1>{text.host.title}</h1>
		<form onsubmit={(event) => (event.preventDefault(), busy || check(typed.trim()))}>
			<label class="field">{text.host.key}<input type="password" bind:value={typed} autocomplete="current-password" required aria-describedby="key-help" /></label>
			<p class="note" id="key-help">{text.host.keyHelp}</p>
			<button type="submit" class="action main" aria-disabled={busy}>{text.host.signIn}</button>
			<p role="alert">{problem}</p>
		</form>
	</div>
{/if}

<style>
	form {
		max-width: 560px;
	}

	button {
		width: 100%;
	}
</style>
