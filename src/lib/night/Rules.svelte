<!-- The Throne in five lines. -->
<script lang="ts">
	import type { NightText } from '#lib/text/night/en.ts';
	import { number } from '#lib/text/index.ts';

	let { text }: { text: NightText } = $props();
</script>

<section>
	<h2>{text.rules.title}</h2>
	<ol>
		{#each text.rules.list as rule, index (index)}
			<li><strong aria-hidden="true">{number(index + 1)}</strong><span>{rule}</span></li>
		{/each}
	</ol>
</section>

<style>
	ol {
		max-width: 640px;
	}

	li {
		display: flex;
		gap: 16px;
		padding: 10px 0;
		border-top: 1px solid #ccc;
	}

	strong {
		flex: none;
		width: 1em;
		font-stretch: 116%;
	}
</style>
