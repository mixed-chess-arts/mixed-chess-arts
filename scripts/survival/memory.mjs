/**
 * Plays 30 rounds of survival in one visit to the page, and checks that memory does not keep growing.
 *   npm run dev -- --port 5182, and then: node scripts/survival/memory.mjs http://localhost:5182
 * The rounds use every step and every variant. It plays a few moves of each, then resigns.
 */
import { chromium } from '@playwright/test';

const rounds = 30;
const movesEach = 4;
const site = process.argv[2] ?? 'http://localhost:5182';

const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 360, height: 740 } })).newPage();
page.on('pageerror', (error) => {
	throw error;
});
page.on('dialog', (dialog) => dialog.accept());
await page.addInitScript(() => {
	// Waits are ten times shorter. The engine still thinks for as long as it would.
	const usual = window.setTimeout.bind(window);
	window.setTimeout = (call, ms = 0, ...rest) => usual(call, ms < 5000 ? ms / 10 : ms, ...rest);
	// Remembers every WebAssembly memory, to ask how big each one is.
	const memories = (window.memories = new Set());
	const Memory = WebAssembly.Memory;
	WebAssembly.Memory = new Proxy(Memory, { construct: (target, given) => { const made = new target(...given); memories.add(made); return made; } });
	const note = (result) => {
		for (const each of Object.values((result.instance ?? result).exports)) if (each instanceof Memory) memories.add(each);
		return result;
	};
	for (const name of ['instantiate', 'instantiateStreaming']) {
		const real = WebAssembly[name].bind(WebAssembly);
		WebAssembly[name] = (...given) => real(...given).then(note);
	}
});

const variants = ['chess', 'antichess', 'atomic', 'chaturanga', 'xiangqi', 'janggi', 'shogi'];
/** A run with this many wins behind it. */
const run = (round) => JSON.stringify({
	version: 1, accepted: variants, timed: true, seed: `memory ${round}`, today: false, best: 0, playing: null, ended: false, lost: null,
	bouts: Array.from({ length: round % 13 }, (_, n) => ({ variant: variants[n % 7], step: n + 1, outcome: 'won' }))
});

const status = page.getByRole('status');
const cdp = await page.context().newCDPSession(page);
async function measure() {
	await cdp.send('HeapProfiler.collectGarbage');
	const { usedSize } = await cdp.send('Runtime.getHeapUsage');
	const { nodes, jsEventListeners } = await cdp.send('Memory.getDOMCounters');
	const wasm = await page.evaluate(() => [...window.memories].map((each) => each.buffer.byteLength / 2 ** 20));
	return { heap: usedSize / 2 ** 20, wasm: wasm.reduce((a, b) => a + b, 0), memories: wasm.length, nodes, listeners: jsEventListeners };
}

/** Plays any legal move with the keyboard's own buttons. */
async function move() {
	return page.evaluate(async () => {
		const pause = () => new Promise((resolve) => requestAnimationFrame(() => resolve()));
		const squares = [...document.querySelectorAll('[data-square]')].sort(() => Math.random() - 0.5);
		for (const from of squares) {
			if (!/white/.test(from.getAttribute('aria-label') ?? '')) continue;
			from.click();
			await pause();
			const to = squares.find((each) => /can move here/.test(each.getAttribute('aria-label') ?? ''));
			if (!to) continue;
			to.click();
			await pause();
			document.querySelector('dialog[open] button')?.click();
			return true;
		}
		return false;
	});
}

await page.goto(`${site}/survival`);
await page.getByRole('button', { name: 'Start', disabled: false }).waitFor(); // it works once the page is running
const results = [];
let played = 0;
for (let round = 0; round < rounds; round++) {
	// Puts a run in storage, and has the page read it again as if another tab had been playing.
	await page.evaluate((text) => {
		localStorage.setItem('survival-run', text);
		const channel = new BroadcastChannel('mca-survival');
		channel.postMessage('mine');
		channel.close();
	}, run(round));
	await page.getByRole('button', { name: 'Carry on here' }).click();
	await page.getByRole('button', { name: 'Play White' }).click();
	for (let n = 0; n < movesEach; n++) {
		await status.filter({ hasText: /Your move|You win|You lose|Draw/ }).waitFor({ timeout: 20_000 });
		if (!/Your move/.test(await status.innerText()) || !(await move())) break;
		played++;
		await page.waitForTimeout(30);
	}
	const resign = page.getByRole('button', { name: 'Resign' });
	// Half of them leave while the engine is thinking, so its search has to stop.
	if (round % 2) await status.filter({ hasText: /Your move|You win|You lose|Draw/ }).waitFor({ timeout: 20_000 });
	if (await resign.count()) await resign.click();
	await page.getByRole('button', { name: /See how you did|Next challenger/ }).click();
	results.push(await measure());
	if (round % 5 === 4) {
		const { heap, wasm, memories, nodes, listeners } = results.at(-1);
		console.log(`round ${round + 1}: page ${heap.toFixed(1)} MB, WebAssembly ${wasm.toFixed(0)} MB in ${memories}, ${nodes} nodes, ${listeners} listeners`);
	}
}
await browser.close();

// Every variant and the engine have been loaded by round 10.
const [early, late] = [results[9], results.at(-1)];
const grown = late.heap - early.heap;
console.log(`${played} moves played. From round 10 to ${rounds}: page ${grown >= 0 ? '+' : ''}${grown.toFixed(1)} MB, WebAssembly +${(late.wasm - early.wasm).toFixed(0)} MB`);
if (grown > 3 || late.wasm > early.wasm || late.memories > early.memories) {
	console.error('Memory keeps growing');
	process.exit(1);
}
