<!-- A question with a row of boxes, where you pick one. -->
<script lang="ts" generics="T extends string">
	interface Props {
		title: string;
		/** Keeps these radio buttons apart from others on the page. */
		name: string;
		options: { value: T; label: string; picture?: string }[];
		/** How many boxes fit side by side. */
		columns: number;
		value: T;
	}

	// $bindable lets the parent write `bind:value`, so a pick here changes its variable.
	let { title, name, options, columns, value = $bindable() }: Props = $props();
</script>

<fieldset>
	<legend>{title}</legend>
	<div style="--columns:{columns}">
		{#each options as option (option.value)}
			<label>
				<input type="radio" {name} value={option.value} bind:group={value} />
				<span>{#if option.picture}<img src={option.picture} alt="" width="100" height="100" />{/if}{option.label}</span>
			</label>
		{/each}
	</div>
</fieldset>

<style>
	fieldset {
		min-width: 0;
		margin: 28px 0 0;
		padding: 0;
		border: 0;
	}

	legend {
		margin-bottom: 8px;
		padding: 0;
		font-weight: 600;
	}

	div {
		display: grid;
		grid-template-columns: repeat(var(--columns), minmax(0, 1fr));
		gap: 8px;
	}

	label {
		position: relative;
		cursor: pointer;
	}

	/* The real radio button covers the box unseen, so taps, keys and screen readers all work. */
	input {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		margin: 0;
		opacity: 0;
		cursor: pointer;
	}

	span {
		box-sizing: border-box;
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 8px;
		height: 100%;
		min-height: 52px;
		padding: 6px 8px;
		border: 1px solid #000;
		font-weight: 600;
		line-height: 1.2;
		text-align: center;
		overflow-wrap: anywhere;
	}

	img {
		flex: none;
		width: 24px;
		height: 24px;
	}

	input:checked + span {
		background: #000;
		color: #fff;
	}

	/* The symbols are black, so they need a white box behind them. */
	input:checked + span img {
		background: #fff;
	}

	input:focus-visible + span {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	/* High contrast mode drops backgrounds, which would hide what is chosen. */
	@media (forced-colors: active) {
		input:checked + span {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
