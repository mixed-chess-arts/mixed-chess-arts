<!-- The seven sides. It is only a picture, so always put the same thing in words beside it. -->
<script lang="ts">
	import type { VariantId } from '#lib/rules/types.ts';
	import { symbols } from '#lib/variants/symbols.ts';
	import { fillOf, sides, type Badge } from './badge.ts';
	import { dot, lines, sideAt, symbolAt, symbolSize } from './shape.ts';

	interface Props {
		badge: Badge;
		/** The side that was just filled in. It draws itself. */
		fresh?: VariantId | null;
		/** Shows which side is which. Too small to see below about 150 px. */
		named?: boolean;
	}
	let { badge, fresh = null, named = false }: Props = $props();
</script>

{#snippet line(n: number, kind: keyof typeof lines, drawn = false)}
	<line {...sideAt(n, lines[kind].gap)} stroke={lines[kind].colour} stroke-width={lines[kind].width} pathLength="1" class={{ drawn }} />
{/snippet}

<svg viewBox="0 0 100 100" aria-hidden="true">
	{#each sides as variant, n (variant)}
		{const fill = $derived(fillOf(badge, variant))}
		<g data-side={variant} data-fill={fill}>
			{@render line(n, fill === 'empty' ? 'empty' : 'solid', variant === fresh)}
			{#if fill === 'outline'}{@render line(n, 'inside')}{/if}
			{#if named}
				{const { x, y } = $derived(symbolAt(n))}
				<image href={symbols[variant]} x={x - symbolSize / 2} y={y - symbolSize / 2} width={symbolSize} height={symbolSize} />
			{/if}
		</g>
	{/each}
	<circle cx={dot.x} cy={dot.y} r={named ? dot.radius : 17} />
</svg>

<style>
	svg {
		display: block;
		width: 100%;
		aspect-ratio: 1;
		/* High contrast mode would leave black lines on black. */
		forced-color-adjust: none;
		background: #fff;
	}

	@media (prefers-reduced-motion: no-preference) {
		.drawn {
			stroke-dasharray: 1;
			animation: draw 0.7s ease-out;
		}
	}

	@keyframes draw {
		from {
			stroke-dashoffset: 1;
		}
	}
</style>
