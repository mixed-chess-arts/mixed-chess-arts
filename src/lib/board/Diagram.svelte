<!--
	A picture of a position, for rules pages. It is plain HTML, so it needs no JavaScript to show.
	A parent must set the pictures from boardPictures(), so many diagrams can share one copy.
-->
<script lang="ts">
	import { handsIn, piecesIn } from '#lib/rules/position.ts';
	import { words } from '#lib/text/index.ts';
	import { boards, boardShape, corner } from './boards.ts';
	import { blastBurst, blastRing, circle, pieceVar, type BoardVariant } from './shapes.ts';
	import type { Marks } from './marks.ts';

	const t = $derived(words());
	interface Props {
		variant: BoardVariant;
		fen: string;
		marks?: Marks;
		/** Describes the picture. Leave out if it is only decoration. */
		label?: string;
	}

	let { variant, fen, marks = {}, label }: Props = $props();

	const size = $derived(boards[variant]);
	const middle = (square: string) => {
		const { x, y } = corner(square, size);
		return { x: x + 0.5, y: y + 0.5 };
	};

	const lines = $derived.by(() => {
		if (!marks.line) return '';
		const [from, to] = marks.line.map(middle);
		const length = Math.hypot(to.x - from.x, to.y - from.y);
		const gap = 0.55 / length; // stop short of the pieces at each end
		const at = (t: number) => `${from.x + (to.x - from.x) * t} ${from.y + (to.y - from.y) * t}`;
		return `M${at(gap)}L${at(1 - gap)}`;
	});
	/** White's captured pieces. No picture needs Black's. */
	const hand = $derived(handsIn(fen).white);
	/** Frames go through the middle of a square if pieces sit on the lines, and around it if not. */
	const margin = $derived(size.onLines ? 0 : 0.5);
	const boxes = $derived(
		(marks.boxes ?? [])
			.map((box) => box.map(middle))
			.map(([from, to]) => {
				const [left, right] = [Math.min(from.x, to.x) - margin, Math.max(from.x, to.x) + margin];
				const [top, bottom] = [Math.min(from.y, to.y) - margin, Math.max(from.y, to.y) + margin];
				return `M${left} ${top}H${right}V${bottom}H${left}Z`;
			})
			.join('')
	);
	const dots = (radius: number) =>
		(marks.dots ?? []).map((square) => circle(middle(square).x, middle(square).y, radius)).join('');
	const solid = $derived(
		[
			...(marks.rings ?? []).map((square) => circle(middle(square).x, middle(square).y, 0.47)),
			...(marks.crosses ?? []).map((square) => {
				let { x, y } = middle(square);
				// Beside a piece rather than over it, so you can still see what it is.
				if (piecesIn(fen).has(square)) [x, y] = [x + 0.5, y - 0.5];
				return `M${x - 0.24} ${y - 0.24}l.48 .48M${x + 0.24} ${y - 0.24}l-.48 .48`;
			})
		].join('')
	);
</script>

<div class="diagram" style={boardShape(size)} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
	<!-- Under the pieces, because a line can pass through one. -->
	<svg viewBox="0 0 {size.width} {size.height}">
		<path class="line" d={boxes} />
		<path class="edge" d={lines} />
		<path class="line dashed" d={lines} />
	</svg>
	{#each piecesIn(fen) as [square, letter] (square)}
		<span
			class={{ gone: marks.gone?.includes(square) }}
			style="left:{(corner(square, size).x * 100) / size.width}%;top:{(corner(square, size).y * 100) / size.height}%;background-image:var({pieceVar(letter)})"
		></span>
	{/each}
	<svg viewBox="0 0 {size.width} {size.height}">
		<path class="edge" d={solid} />
		<path class="line" d={solid} />
		<path class="dot-edge" d={dots(0.18)} />
		<path class="dot" d={dots(0.12)} />
		{#each marks.labels ?? [] as [square, text] (square)}
			<text x={middle(square).x} y={middle(square).y}>{text}</text>
		{/each}
		{#if marks.blast}
			<g transform="translate({middle(marks.blast).x} {middle(marks.blast).y})">
				<path class="edge" d={blastRing + blastBurst} />
				<path class="line" d={blastRing + blastBurst} />
			</g>
		{/if}
	</svg>
</div>
{#if hand.length}
	<!-- The label above already describes these. -->
	<div class="hand" style={boardShape(size)} aria-hidden="true">
		{t.board.handLabel}
		{#each hand as letter, index (index)}
			<i style="background-image:var({pieceVar(letter.toUpperCase())})"></i>
		{/each}
	</div>
{/if}

<style>
	.diagram {
		position: relative;
		width: 100%;
		aspect-ratio: var(--cols) / var(--rows);
		background: var(--board) 0 0 / 100% 100%;
	}

	span {
		position: absolute;
		width: calc(100% / var(--cols));
		height: calc(100% / var(--rows));
		background-size: cover;
	}

	.hand {
		display: flex;
		align-items: center;
		gap: 6px;
		margin-top: 10px;
		font-size: 15px;
		font-weight: 600;
	}

	i {
		width: calc(100% / var(--cols));
		aspect-ratio: 1;
		background-size: cover;
	}

	.gone {
		opacity: 0.35;
	}

	svg {
		position: absolute;
		inset: 0;
		overflow: visible;
	}

	text {
		font-size: 0.6px;
		font-weight: 700;
		text-anchor: middle;
		dominant-baseline: central;
		stroke: #fff;
		stroke-width: 0.2;
		stroke-linejoin: round;
		paint-order: stroke;
	}

	path {
		fill: none;
		stroke-linecap: round;
	}

	.edge {
		stroke: #fff;
		stroke-width: 0.24;
	}

	.line {
		stroke: #000;
		stroke-width: 0.1;
	}

	.dot-edge {
		fill: #fff;
	}

	.dot {
		fill: #000;
	}

	.dashed {
		stroke-dasharray: 0.16 0.22;
	}
</style>
