/**
 * Makes the pictures shown when someone shares a link, in static/share. Run it again if a cover,
 * name or summary changes, or a language is added: npm run build, then npm run preview, then
 * node scripts/share-images.mjs
 */
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

globalThis.__TEST_LANGUAGE__ = false; // vite.config.ts sets this in the site itself
const { inLang, loadText, published } = await import('../src/lib/text/languages.ts');

const site = process.argv[2] ?? 'http://localhost:4173';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

async function card(name, make) {
	await page.evaluate(make.run, make.with);
	await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode())]));
	await page.screenshot({ path: `static/share${name}.png` });
}

/** Runs in the page. Reuses the Variants page's own covers, so the pictures match the site. */
function draw({ play, title, text, size = 64 }) {
	const items = [...document.querySelectorAll('main li')];
	const item = items.find((each) => each.querySelector('a').getAttribute('href') === play);
	const logo = document.querySelector('header img').src;
	const symbol = title ? logo : item.querySelector('h2 img').src;
	const name = title ?? item.querySelector('h2').textContent;
	const words = text ?? item.querySelector('p').textContent;
	const box = document.createElement('div');
	box.style.cssText = 'box-sizing:border-box;width:1200px;height:630px;padding:56px;display:grid;grid-template-columns:1fr 518px;gap:48px;background:#fff';
	box.innerHTML = `<div style="display:flex;flex-direction:column">
		<img src="${symbol}" alt="" style="width:96px;height:96px">
		<h1 style="margin:24px 0 16px;font-size:${size}px;font-stretch:118%;line-height:1;letter-spacing:-.02em">${name}</h1>
		<p style="margin:0;font-size:27px;line-height:1.4">${words}</p>
		<p style="display:flex;align-items:center;gap:12px;margin:auto 0 0;font-size:24px;font-weight:700;font-stretch:115%"><img src="${logo}" alt="" style="width:40px;height:40px">Mixed Chess Arts</p>
	</div>`;
	box.append(item.querySelector('.cover').cloneNode(true));
	document.body.replaceChildren(box);
}

const variants = ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'];
for (const lang of published) {
	const { home, puzzle, share } = await loadText(lang);
	const cards = [
		...variants.map((id) => [id, { cover: id }]),
		['home', { cover: 'atomic', title: home.headline.join('<br>'), size: 58, text: share.home }],
		['variants', { cover: 'xiangqi', title: share.variantsTitle, text: share.variants }],
		['puzzle', { cover: 'chess', title: puzzle.title, text: share.puzzle }]
	];
	mkdirSync(`static/share${inLang(lang, '/')}`, { recursive: true });
	for (const [name, { cover, ...words }] of cards) {
		await page.goto(site + inLang(lang, '/variants'));
		await card(inLang(lang, `/${name}`), { run: draw, with: { ...words, play: inLang(lang, `/play/${cover}`) } });
	}
}
await browser.close();
