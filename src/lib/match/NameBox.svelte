<!-- Asks for a name, which is the only thing a match needs to know about you. -->
<script lang="ts">
	import type { MatchText } from '#lib/text/match/en.ts';

	// $bindable lets the parent write `bind:value`, so typing here changes its variable.
	let { text, problem, value = $bindable() }: { text: MatchText; problem: string; value: string } = $props();
</script>

<label for="name">{text.friend.name}</label>
<input id="name" type="text" autocomplete="nickname" maxlength="40" aria-describedby="name-note name-problem" aria-invalid={!!problem} bind:value />
<p id="name-note">{text.friend.nameNote}</p>
<p id="name-problem" role="alert"><strong>{problem}</strong></p>

<style>
	label {
		display: block;
		margin-top: 24px;
		font-weight: 600;
	}

	input {
		box-sizing: border-box;
		width: 100%;
		min-height: 52px;
		margin-top: 8px;
		padding: 0 12px;
		border: 1px solid #000;
		border-radius: 0;
		background: #fff;
		color: #000;
		font: inherit;
	}

	input:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	p {
		margin: 6px 0 0;
		font-size: 15px;
	}
</style>
