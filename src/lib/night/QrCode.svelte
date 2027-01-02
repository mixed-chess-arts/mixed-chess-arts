<!-- A QR code for a link. Black on white with an edge, or phones can't read it. -->
<script lang="ts">
	import { qrCode } from './qr.ts';

	let { link, label }: { link: string; label: string } = $props();
	const code = $derived(qrCode(link));
	const size = $derived(code.length + 8);
	const path = $derived(code.flatMap((row, y) => row.map((dark, x) => (dark ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join(''));
</script>

<svg viewBox="0 0 {size} {size}" role="img" aria-label={label} shape-rendering="crispEdges"><rect width={size} height={size} fill="#fff" /><path d={path} /></svg>

<style>
	svg {
		display: block;
		width: 100%;
		height: auto;
		forced-color-adjust: none;
	}
</style>
