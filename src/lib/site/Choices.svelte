<!-- A question with a row of boxes, where you pick one, or several with `multiple`. -->
<script lang="ts" generics="T extends string">
	type Props = {
		title: string;
		/** Keeps these radio buttons apart from others on the page. */
		name: string;
		options: { value: T; label: string; picture?: string }[];
		/** How many boxes fit side by side. */
		columns: number;
	} & ({ multiple?: false; value: T } | { multiple: true; value: T[] });

	// $bindable lets the parent write `bind:value`, so a pick here changes its variable.
	let { title, name, options, columns, multiple, value = $bindable() }: Props = $props();
</script>

<fieldset>
	<legend>{title}</legend>
	<div style="--columns:{columns}">
		{#each options as option (option.value)}
			<label>
				{#if multiple}
					<input type="checkbox" value={option.value} bind:group={value} />
				{:else}
					<input type="radio" {name} value={option.value} bind:group={value} />
				{/if}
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

	/* The real button covers the box unseen, so taps, keys and screen readers all work. */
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

	/* A tick, because with several boxes it is not clear which colour means chosen. */
	input[type='checkbox']:checked + span::after {
		content: '';
		flex: none;
		width: 6px;
		height: 12px;
		margin-left: 4px;
		border: solid currentColor;
		border-width: 0 2.5px 2.5px 0;
		transform: translateY(-2px) rotate(45deg);
	}

	input:focus-visible + span {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	/* High contrast mode drops backgrounds, which would hide what is chosen. */
	@media (forced-colors: active) {
		/* The symbols stay black, so they need white behind them here too. */
		img {
			forced-color-adjust: none;
			background: #fff;
		}

		input:checked + span {
			forced-color-adjust: none;
			background: Highlight;
			color: HighlightText;
		}
	}
</style>
