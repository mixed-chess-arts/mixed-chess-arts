/**
 * Makes the pictures shown when someone shares a link, in static/share. Run it again if a cover,
 * name or summary changes: npm run build, then npm run preview, then node scripts/share-images.mjs
 */
import { chromium } from '@playwright/test';

const site = process.argv[2] ?? 'http://localhost:4173';
const browser = await chromium.launch({ channel: 'chrome' });
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });

async function card(name, make) {
	await page.evaluate(make.run, make.with);
	await page.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map((image) => image.decode())]));
	await page.screenshot({ path: `static/share/${name}.png` });
}

/** Runs in the page. Reuses the Variants page's own covers, so the pictures match the site. */
function draw({ cover, title, text, size = 64 }) {
	const items = [...document.querySelectorAll('main li')];
	const item = items.find((each) => each.querySelector('a').getAttribute('href') === `/play/${cover}`);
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

const covers = ['atomic', 'antichess', 'chess', 'chaturanga', 'xiangqi', 'janggi', 'shogi'].map((cover) => [cover, { cover }]);
const others = [
	['home', { cover: 'atomic', title: 'Seven variants.<br>Two fighters.', size: 58, text: 'Learn and play seven kinds of chess in your browser. Free, with no account.' }],
	['variants', { cover: 'xiangqi', title: 'Seven variants', text: 'Atomic, antichess, Western chess, chaturanga, xiangqi, janggi and shogi.' }],
	['puzzle', { cover: 'chess', title: 'Puzzle of the day', text: 'A new one every day, from a real game. Find the checkmate.' }]
];
for (const [name, options] of [...covers, ...others]) {
	await page.goto(`${site}/variants`);
	await card(name, { run: draw, with: options });
}
await browser.close();
