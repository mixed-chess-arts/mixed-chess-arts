<!--
	The board. It draws a position and reports the move someone chose. It knows no rules: the
	legal moves are passed in, and nothing changes until the parent passes the next position back.
-->
<script lang="ts">
	import { flushSync, onMount, untrack } from 'svelte';
	import { Chessground } from 'chessgroundx/chessground.js';
	import type { Api } from 'chessgroundx/api.js';
	import type { Config } from 'chessgroundx/config.js';
	import type { Key, Piece, Role } from 'chessgroundx/types.js';
	import 'chessgroundx/assets/chessground.base.css';
	import './board.css';
	import { handsIn, piecesIn } from '#lib/rules/position.ts';
	import type { Blast, Move, Side } from '#lib/rules/index.ts';
	import { words } from '#lib/text/index.ts';
	import { pieceName } from '#lib/text/pieces.ts';
	import { boards, boardShape, files as fileNames, handOrder } from './boards.ts';
	import Hand from './Hand.svelte';
	import { charactersFor } from './style.svelte.ts';
	import { arrow as arrowTo, blastBurst, blastRing, boardPictures, circle, pieceUrl, type BoardVariant } from './shapes.ts';

	const t = $derived(words());
	interface Props {
		variant: BoardVariant;
		fen: string;
		turn: Side;
		/** The legal moves. An empty list locks the board. */
		moves: Move[];
		check?: boolean;
		lastMove?: Move | null;
		/** Atomic: the explosion the last move caused. */
		blast?: Blast | null;
		/** The game has ended, so the last explosion stays on the board. */
		over?: boolean;
		orientation?: Side;
		/** A square to draw a ring around, as a hint. */
		ring?: string;
		/** A move to point at. A drop or a pass has no line to draw, so its square gets a ring. */
		arrow?: Move | null;
		onmove: (uci: string) => void;
	}

	// $props() reads what the parent passes in, like a React component's props.
	let {
		variant, fen, turn, moves, check = false, lastMove = null, blast = null, over = false, orientation = 'white', ring, arrow, onmove
	}: Props = $props();

	/** Time for the capturing piece to arrive before it blows up. */
	const blastDelay = 220;

	// $state is like useState, but you assign to it directly. $derived is like useMemo, without a
	// dependency list: Svelte sees which values it reads.
	let root: HTMLElement;
	let ground: HTMLElement;
	let picker: HTMLDialogElement;
	let cg: Api | undefined = $state.raw();
	/** Where the chosen piece is: a square, or `P@` for a captured pawn, as ffish writes a drop. */
	let selected: string | undefined = $state();
	/** Said when a key press on the board does not pick up or move a piece. A new object is said again. */
	let note: { text: string } | null = $state.raw(null);
	/** Someone is using the board with a keyboard. Stays on, so the page never jumps under a click. */
	let byKeys = $state(false);
	const id = $props.id();
	/** The square the Tab key lands on. At the start it has a piece on it. */
	let cursor = $state(untrack(() => ['e2', 'e4', 'e3'].find((square) => piecesIn(fen).has(square)) ?? 'e2'));
	let shownBlast: Blast | null = $state.raw(null);
	let choices: Extract<Move, { kind: 'move' }>[] = $state.raw([]);

	const pictures = $derived(
		Object.entries(boardPictures(variant, orientation, charactersFor(variant))).map(([name, value]) => `${name}:${value}`).join(';')
	);
	const size = $derived(boards[variant]);
	const pieces = $derived(piecesIn(fen));
	const hands = $derived(handsIn(fen));
	const dropFrom = (letter: string) => `${letter.toUpperCase()}@`;
	const targets = $derived.by(() => {
		const found = new Map<string, string[]>();
		for (const move of moves) {
			if (move.kind === 'pass') continue;
			const from = move.kind === 'drop' ? dropFrom(move.piece) : move.from;
			const list = found.get(from) ?? [];
			if (!list.includes(move.to)) found.set(from, [...list, move.to]);
		}
		return found;
	});
	/** Square names, row by row, as seen on screen. */
	const rows = $derived.by(() => {
		const files = [...fileNames.slice(0, size.width)];
		const ranks = Array.from({ length: size.height }, (_, y) => String(size.height - y));
		if (orientation === 'black') {
			files.reverse();
			ranks.reverse();
		}
		return ranks.map((rank) => files.map((file) => file + rank));
	});

	/** chessgroundx needs one character per rank, so it writes rank 10 as `:`. */
	const toKey = (square: string) => square.replace('10', ':') as Key;
	const fromKey = (key: string) => key.replace(':', '10');
	const dests = $derived(new Map([...targets].map(([from, to]) => [toKey(from), to.map(toKey)])));

	const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

	function position(): Config {
		return {
			fen,
			turnColor: turn,
			check: check ? turn : false,
			lastMove: lastMoveSquares(),
			movable: { color: moves.length ? turn : undefined, dests },
			selectable: { selected: undefined },
			animation: { enabled: !reducedMotion(), duration: 200 }
		};
	}

	/** After a blast, the burst already marks where the capture was. */
	function lastMoveSquares(): Key[] | undefined {
		if (lastMove?.kind === 'drop') return [toKey(lastMove.to)];
		if (lastMove?.kind !== 'move') return undefined;
		return (blast ? [lastMove.from] : [lastMove.from, lastMove.to]).map(toKey);
	}

	const handRoles = [...handOrder].map((letter) => `${letter}-piece` as Role);

	onMount(() => {
		cg = Chessground(ground, {
			dimensions: { width: size.width, height: size.height },
			...position(),
			orientation,
			coordinates: false,
			disableContextMenu: true,
			pocketRoles: size.hands ? { white: handRoles, black: handRoles } : undefined,
			addDimensionsCssVarsTo: root,
			movable: { ...position().movable, free: false, events: { after: chosen, afterNewPiece: dropped } },
			premovable: { enabled: false },
			drawable: { enabled: false, visible: false },
			events: { select: () => (selected = origin()) }
		});
		return () => cg?.destroy();
	});

	$effect(() => cg?.set({ orientation }));

	// $effect is like useEffect: it reruns when a value it read changes, and cleans up first.
	$effect(() => {
		if (!cg) return;
		const board = cg;
		const next = position();
		const explosion = blast;
		const show = () => {
			board.set(next);
			shownBlast = explosion;
		};
		untrack(() => {
			selected = undefined;
			note = null;
			shownBlast = null;
		});
		if (!explosion || reducedMotion()) return show();

		board.set({ movable: { color: undefined } });
		const timer = setTimeout(show, blastDelay);
		return () => clearTimeout(timer);
	});

	/** What `selected` should be, according to chessgroundx. */
	function origin(): string | undefined {
		const now = cg?.state.selectable.selected;
		if (!now) return undefined;
		return typeof now === 'string' ? fromKey(now) : dropFrom(now.role[0]);
	}

	function dropped(piece: Piece, to: string) {
		onmove(dropFrom(piece.role[0]) + fromKey(to));
	}

	/** Chooses a captured piece, or puts it back if it was chosen already. */
	function pick(letter: string, byKeyboard: boolean) {
		const again = selected === dropFrom(letter);
		cg?.selectPocket(again ? null : { role: `${letter}-piece` as Role, color: turn });
		selected = origin();
		// The next step is on the board, so take the keyboard there.
		if (selected && byKeyboard) focusSquare(cursor);
	}

	function cancel() {
		if (selected) note = { text: t.board.putDown };
		cg?.selectSquare(null);
		selected = undefined;
	}

	const focusSquare = (square: string) => root.querySelector<HTMLElement>(`[data-square="${square}"]`)?.focus();

	/** chessgroundx has already moved the piece on screen by the time this runs. */
	function chosen(fromSquare: string, toSquare: string) {
		const [from, to] = [fromKey(fromSquare), fromKey(toSquare)];
		const found = moves.filter((move) => move.kind === 'move' && move.from === from && move.to === to);
		if (found.length === 1) return onmove(found[0].uci);
		// Draw the choices before opening, so the first one gets the keyboard focus.
		flushSync(() => (choices = found.filter((move) => move.kind === 'move').sort((a, b) => Number(!a.promotion) - Number(!b.promotion))));
		picker.showModal();
	}

	function promote(uci: string) {
		choices = [];
		picker.close();
		onmove(uci);
	}

	/** Runs however the picker closes. If nothing was picked, put the piece back. */
	function pickerClosed() {
		if (!choices.length) return;
		choices = [];
		selected = undefined;
		cg?.set(position());
	}

	function pressed(square: string) {
		const from = selected;
		const moving = !!from && !!targets.get(from)?.includes(square);
		note = null;
		cg?.selectSquare(origin() === square ? null : toKey(square));
		selected = origin();
		if (selected || moving) return;
		const { putDown, cannotGo, cannotMove, noPiece } = t.board;
		note = { text: from === square ? putDown : from ? cannotGo : pieces.has(square) ? cannotMove : noPiece };
	}

	function focusedOn(square: string, button: HTMLElement) {
		cursor = square;
		if (button.matches(':focus-visible')) byKeys = true;
	}

	const steps: Record<string, [x: number, y: number]> = {
		ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]
	};

	function keydown(event: KeyboardEvent, x: number, y: number) {
		if (event.key === 'Escape') {
			cancel();
			return;
		}
		const step = steps[event.key];
		if (!step) return;
		event.preventDefault();
		const next = rows[y + step[1]]?.[x + step[0]];
		if (!next) return;
		cursor = next;
		focusSquare(next);
	}

	function label(square: string): string {
		const letter = pieces.get(square);
		const side = !letter ? null : letter === letter.toUpperCase() ? 'white' : 'black';
		const canMoveHere = !!selected && !!targets.get(selected)?.includes(square);
		return t.board.square(square, side, letter ? pieceName(t, variant, letter) : '', canMoveHere, noteOn(square, letter), variant);
	}

	/** The marks on the board, for people who can't see them. */
	function noteOn(square: string, letter?: string): 'from' | 'to' | 'check' | null {
		if (check && letter === (turn === 'white' ? 'K' : 'k')) return 'check';
		if (lastMove?.kind === 'move' && lastMove.from === square) return 'from';
		return letter && lastMove && lastMove.kind !== 'pass' && lastMove.to === square ? 'to' : null;
	}

	const held = $derived.by(() => {
		if (!selected) return '';
		const square = selected.endsWith('@') ? null : selected;
		const letter = square ? (pieces.get(square) ?? '') : selected[0];
		return t.board.held(pieceName(t, variant, letter), square, [...(targets.get(selected) ?? [])].sort());
	});

	/** In shogi you may promote or not. Elsewhere you must, and choose what the pawn becomes. */
	const optional = $derived(choices.some((move) => !move.promotion));
	const letterFor = ({ from, promotion = '' }: { from: string; promotion?: string }) =>
		optional ? promotion + pieces.get(from) : turn === 'white' ? promotion.toUpperCase() : promotion;
	const wordsFor = (promotion = '') =>
		optional ? t.board.promoteOr[promotion ? 'yes' : 'no'] : pieceName(t, variant, promotion);

	const blastAt = $derived.by(() => {
		if (!shownBlast) return null;
		return middle(shownBlast.centre);
	});
	const ringAt = $derived(ring ? middle(ring) : null);
	const arrowMark = $derived.by(() => {
		if (!arrow) return '';
		if (arrow.kind === 'move') return arrowTo(middle(arrow.from), middle(arrow.to));
		const { x, y } = middle(arrow.kind === 'drop' ? arrow.to : arrow.square);
		return circle(x, y, 0.56);
	});

	/** Where a square is on screen, counted in squares. */
	function middle(square: string): { x: number; y: number } {
		const y = rows.findIndex((row) => row.includes(square));
		return { x: rows[y].indexOf(square) + 0.5, y: y + 0.5 };
	}
</script>

{#snippet hand(side: Side)}
	{#if size.hands}
		<Hand
			{variant}
			{side}
			letters={hands[side]}
			usable={(letter) => side === turn && targets.has(dropFrom(letter))}
			selected={(letter) => side === turn && selected === dropFrom(letter)}
			onpick={pick}
			oncancel={cancel}
		/>
	{/if}
{/snippet}

<div style="{boardShape(size)};{pictures}">
	{@render hand(orientation === 'white' ? 'black' : 'white')}
	<div class="board" bind:this={root}>
		<div class="ground" bind:this={ground}></div>

		{#if blastAt}
			<svg class={['blast', { stays: over }]} viewBox="0 0 {size.width} {size.height}" aria-hidden="true">
				<g transform="translate({blastAt.x} {blastAt.y})">
					<g class="mark">
						<path class="edge" d={blastRing + blastBurst} />
						<path class="line" d={blastRing + blastBurst} />
					</g>
				</g>
			</svg>
		{/if}

		{#if ringAt}
			<svg class="ring" viewBox="0 0 {size.width} {size.height}" aria-hidden="true">
				<path class="edge" d={circle(ringAt.x, ringAt.y, 0.56)} />
				<path class="line" d={circle(ringAt.x, ringAt.y, 0.56)} />
			</svg>
		{/if}

		{#if arrowMark}
			<svg class="ring" viewBox="0 0 {size.width} {size.height}" aria-hidden="true" data-arrow={arrow?.uci}>
				<path class="edge" d={arrowMark} />
				<path class="line" d={arrowMark} />
			</svg>
		{/if}

		<!-- chessgroundx has no keyboard support. These squares add it. Taps pass through them. -->
		<div class="squares" role="grid" aria-label={t.board.label(t.variants[variant])} aria-describedby="{id}-keys">
			{#each rows as row, y (row[0])}
				<div role="row">
					{#each row as square, x (square)}
						<div role="gridcell" aria-selected={selected === square}>
							<button
								type="button"
								data-square={square}
								tabindex={cursor === square ? 0 : -1}
								aria-label={label(square)}
								onclick={() => pressed(square)}
								onfocus={(event) => focusedOn(square, event.currentTarget)}
								onkeydown={(event) => keydown(event, x, y)}
							></button>
						</div>
					{/each}
				</div>
			{/each}
		</div>

		<p class="sr-only" aria-live="polite">
			{held}{#key note}<span>{held ? '' : note?.text}</span>{/key}
		</p>

		<dialog bind:this={picker} onclose={pickerClosed} aria-labelledby="{id}-promote">
			<h2 id="{id}-promote">{optional ? t.board.promoteOr.title : t.board.promote}</h2>
			<div class="choices">
				{#each choices as move (move.uci)}
					<button type="button" onclick={() => promote(move.uci)}>
						<span class="piece" style:background-image={pieceUrl(variant, letterFor(move), turn, charactersFor(variant))}></span>
						{wordsFor(move.promotion)}
					</button>
				{/each}
			</div>
			<button type="button" class="cancel" onclick={() => picker.close()}>{t.board.cancel}</button>
		</dialog>
	</div>
	{@render hand(orientation)}
	<p class={['keys', { shown: byKeys }]} id="{id}-keys">{t.board.keys(!!size.hands)}</p>
</div>

<style>
	.board {
		position: relative;
		width: 100%;
		aspect-ratio: var(--cols) / var(--rows);
		background: var(--board) 0 0 / var(--cg-width, 100%) var(--cg-height, 100%) no-repeat;
	}

	.ground {
		position: absolute;
		inset: 0;
	}

	.squares,
	.ring,
	.blast {
		position: absolute;
		top: 0;
		left: 0;
		width: var(--cg-width, 100%);
		height: var(--cg-height, 100%);
		pointer-events: none;
	}

	.squares {
		z-index: 4;
		display: grid;
		grid-template: repeat(var(--rows), 1fr) / repeat(var(--cols), 1fr);
	}

	.squares [role='row'],
	.squares [role='gridcell'] {
		display: contents;
	}

	.squares button {
		min-width: 0;
		min-height: 0;
		padding: 0;
		border: 0;
		background: none;
	}

	.squares button:focus-visible {
		outline: 3px solid #000;
		outline-offset: -3px;
		box-shadow: 0 0 0 3px #fff, inset 0 0 0 6px #fff;
	}

	.keys {
		display: none;
		margin: 10px 16px 0;
		font-size: 15px;
	}

	.keys.shown {
		display: block;
	}

	.ring,
	.blast {
		z-index: 5;
		overflow: visible;
	}

	.ring path,
	.blast path {
		fill: none;
		stroke-linecap: round;
	}

	.ring .edge,
	.blast .edge {
		stroke: #fff;
		stroke-width: 0.22;
	}

	.ring .line,
	.blast .line {
		stroke: #000;
		stroke-width: 0.09;
	}

	.blast .mark {
		animation:
			grow 0.25s ease-out,
			fade 0.3s 1.1s forwards;
	}

	/* The final explosion stays on the board, as in the design. */
	.blast.stays .mark {
		animation: grow 0.25s ease-out;
	}

	@media (prefers-reduced-motion: reduce) {
		.blast .mark,
		.blast.stays .mark {
			animation: none;
		}
	}

	@keyframes grow {
		from {
			transform: scale(0.2);
		}
	}

	@keyframes fade {
		to {
			opacity: 0;
		}
	}

	dialog {
		box-sizing: border-box;
		width: min(400px, calc(100vw - 32px));
		padding: 20px;
		border: 1px solid #000;
		color: #000;
		background: #fff;
	}

	dialog::backdrop {
		background: rgb(0 0 0 / 0.4);
	}

	dialog h2 {
		margin: 0 0 16px;
		font-size: 22px;
		line-height: 1.15;
	}

	.choices {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(60px, 1fr));
		gap: 8px;
	}

	dialog button {
		min-height: 52px;
		padding: 8px 4px;
		border: 1px solid #000;
		background: #fff;
		color: #000;
		font: inherit;
		font-size: 15px;
		text-transform: capitalize;
		cursor: pointer;
	}

	dialog button:focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	.piece {
		display: block;
		width: 48px;
		height: 48px;
		margin: 0 auto 4px;
		background-size: cover;
	}

	.cancel {
		width: 100%;
		margin-top: 8px;
	}
</style>
