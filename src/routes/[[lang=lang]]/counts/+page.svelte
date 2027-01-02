<!-- Edward's own page. The server shows nothing without the key, and the page does not keep it. -->
<script lang="ts">
	import { onMount } from 'svelte';
	import Head from '#lib/site/Head.svelte';
	import { reportDays, type CountName, type Report } from '#lib/seven/counts.ts';
	import { variantIds } from '#lib/rules/types.ts';
	import { counts as text } from '#lib/text/counts.ts';
	import { en } from '#lib/text/en.ts';

	/** The button does nothing until the page is running. */
	let ready = $state(false);
	onMount(() => void (ready = true));

	let key = $state('');
	let news = $state('');
	let report: Report | undefined = $state.raw();

	async function show(event: SubmitEvent) {
		event.preventDefault();
		news = text.loading;
		try {
			const response = await fetch(`${__GAME_SERVER__}/counts`, { headers: { Authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(10_000) });
			if (response.ok) report = (await response.json()) as Report;
			news = response.ok ? '' : response.status === 401 ? text.wrong : response.status === 429 ? text.slow : text.failed;
		} catch {
			news = text.failed;
		}
	}

	const write = (value: number) => value.toLocaleString('en');
	const total = (name: CountName) => report?.totals[name] ?? 0;

	/** Every one of the last days, with nothing left out, oldest first. */
	const days = $derived.by(() => {
		if (!report) return [];
		const end = Date.parse(report.today);
		return Array.from({ length: reportDays }, (_, n) => {
			const day = new Date(end - (reportDays - 1 - n) * 86_400_000).toISOString().slice(0, 10);
			const rows = report!.days.filter((row) => row.day === day);
			const sum = (start: string) => rows.filter(({ name }) => name.startsWith(start)).reduce((all, { total }) => all + total, 0);
			return { day, people: sum('reached:2'), games: sum('finished:') };
		});
	});
	const recent = $derived(days.reduce((all, { people }) => all + people, 0));
	const rows = $derived.by(() => {
		const each = variantIds.map((id) => ({ name: en.variants[id], started: total(`started:${id}`), finished: total(`finished:${id}`) }));
		const all = { name: text.total, started: each.reduce((sum, { started }) => sum + started, 0), finished: each.reduce((sum, { finished }) => sum + finished, 0) };
		return [...each, all];
	});
	const share = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : '–');
</script>

{#snippet bars(title: string, of: 'people' | 'games')}
	{const most = $derived(Math.max(...days.map((day) => day[of])))}
	<h2>{title}</h2>
	<p>{text.most(write(most))}</p>
	<!-- The table below has the same numbers for screen readers. -->
	<div class="bars" aria-hidden="true">
		{#each days as each (each.day)}
			<span title={`${each.day}: ${write(each[of])}`}><i style:height={`${most ? (100 * each[of]) / most : 0}%`}></i></span>
		{/each}
	</div>
	<p class="ends" aria-hidden="true"><span>{days[0].day}</span><span>{days.at(-1)!.day}</span></p>
{/snippet}

<Head title={text.title} description={text.description} image="home" hidden />

<main id="main" tabindex="-1" lang="en">
	<h1>{text.title}</h1>
	{#if !report}
		<form onsubmit={show}>
			<label for="key">{text.key}</label>
			<input id="key" type="password" bind:value={key} autocomplete="current-password" required />
			<button type="submit" class="action main" aria-disabled={!ready}>{text.show}</button>
		</form>
	{/if}
	<p aria-live="polite">{news}</p>

	{#if report}
		<p class="label">{text.reached}</p>
		<p class="big">{write(total('reached:2'))}</p>
		<p>{text.soFar(write(recent), reportDays)}. {text.reachedNote}</p>
		<dl>
			{#each Object.entries(text.more) as [name, label] (name)}
				<div><dt>{label}</dt><dd>{write(total(name as CountName))}</dd></div>
			{/each}
		</dl>

		{@render bars(text.perDay, 'people')}
		{@render bars(text.gamesPerDay, 'games')}

		<h2>{text.variants}</h2>
		<table>
			<thead><tr><th scope="col">{text.columns.variant}</th><th scope="col">{text.columns.started}</th><th scope="col">{text.columns.finished}</th><th scope="col">{text.columns.share}</th></tr></thead>
			<tbody>
				{#each rows as { name, started, finished } (name)}
					<tr><th scope="row">{name}</th><td>{write(started)}</td><td>{write(finished)}</td><td>{share(finished, started)}</td></tr>
				{/each}
			</tbody>
		</table>

		<details>
			<summary>{text.byDay}</summary>
			<table>
				<thead><tr><th scope="col">{text.columns.day}</th><th scope="col">{text.columns.people}</th><th scope="col">{text.columns.games}</th></tr></thead>
				<tbody>
					{#each days.toReversed() as { day, people, games } (day)}
						<tr><th scope="row">{day}</th><td>{write(people)}</td><td>{write(games)}</td></tr>
					{/each}
				</tbody>
			</table>
		</details>
		<p>{text.note}</p>
	{/if}
</main>

<style>
	main {
		box-sizing: border-box;
		max-width: 880px;
		margin: 0 auto;
		padding: 24px 16px 48px;
	}

	h1 {
		font-size: clamp(36px, 5vw, 56px);
	}

	h2 {
		margin-top: 40px;
		font-size: 22px;
	}

	p {
		margin: 8px 0 0;
	}

	form {
		display: grid;
		gap: 8px;
		max-width: 400px;
		margin-top: 24px;
	}

	label,
	.label {
		font-weight: 600;
	}

	.label {
		margin-top: 24px;
	}

	input {
		min-height: 52px;
		padding: 0 12px;
		border: 1px solid #000;
		border-radius: 0;
		font: inherit;
	}

	button {
		font: inherit;
		font-weight: 600;
		cursor: pointer;
	}

	:is(input, button, summary):focus-visible {
		outline: 3px solid #000;
		outline-offset: 2px;
	}

	.big {
		font-size: clamp(96px, 20vw, 176px);
		font-stretch: 118%;
		font-weight: 700;
		line-height: 1;
	}

	dl {
		display: flex;
		flex-wrap: wrap;
		gap: 16px 40px;
		margin: 24px 0 0;
	}

	dd {
		margin: 0;
		font-size: 32px;
		font-weight: 700;
	}

	.bars {
		display: flex;
		height: 140px;
		margin-top: 12px;
		border-bottom: 1px solid #000;
	}

	/* The whole column answers the mouse, not only the bar. */
	.bars span {
		display: flex;
		flex: 1;
		align-items: flex-end;
		padding: 0 1px;
	}

	.bars span:hover {
		background: #eee;
	}

	.bars i {
		width: 100%;
		max-width: 24px;
		margin: 0 auto;
		border-radius: 4px 4px 0 0;
		background: #000;
	}

	.ends {
		display: flex;
		justify-content: space-between;
		font-size: 14px;
	}

	table {
		width: 100%;
		margin-top: 12px;
		border-collapse: collapse;
		font-variant-numeric: tabular-nums;
	}

	th,
	td {
		padding: 8px 4px;
		border-bottom: 1px solid #ccc;
		text-align: right;
		vertical-align: bottom;
	}

	th:first-child {
		text-align: left;
	}

	thead th {
		border-bottom: 2px solid #000;
		font-size: 14px;
	}

	tbody tr:last-child :is(th, td) {
		font-weight: 700;
	}

	details tbody tr:last-child td {
		font-weight: 400;
	}

	details {
		margin-top: 32px;
	}

	summary {
		min-height: 44px;
		align-content: center;
		font-weight: 600;
		cursor: pointer;
	}

	@media (forced-colors: active) {
		.bars i {
			background: CanvasText;
		}
	}
</style>
