<!-- The four steps of a match, from Tournament in design/. -->
<script lang="ts">
	import type { MatchText } from '#lib/text/match/en.ts';
	import { number } from '#lib/text/index.ts';

	let { text }: { text: MatchText } = $props();
</script>

<section aria-labelledby="how">
	<h2 id="how">{text.how.title}</h2>
	<ol>
		{#each text.how.steps as step, index (index)}
			<li>
				<h3>{number(index + 1)}. {step.title}</h3>
				<p>{step.text}</p>
			</li>
		{/each}
	</ol>
	<p>{text.how.time}</p>
</section>

<style>
	section {
		margin-top: 48px;
		padding-top: 24px;
		border-top: 2px solid #000;
	}

	h2 {
		font-size: 26px;
	}

	h3 {
		font-size: 21px;
	}

	ol {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(240px, 100%), 1fr));
		gap: 20px 40px;
		margin: 24px 0;
		padding: 0;
		list-style: none;
	}

	p {
		max-width: 44em;
		margin: 8px 0 0;
	}
</style>
