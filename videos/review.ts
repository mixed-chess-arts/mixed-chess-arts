/**
 * Makes a page that plays a month of videos, to watch before approving them.
 *   node review.ts 2027-02 out     writes out/index.html, next to the mp4s
 */
import { statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { readIdeas, readMonth } from './month.ts';
import { langFor, tagOf } from './words.ts';

const [month, folder] = process.argv.slice(2);
const ideas = readIdeas();
const safe = (text: string) => text.replace(/[&<>"]/g, (letter) => `&#${letter.charCodeAt(0)};`);

const videos = readMonth(month).map(({ id, date, variant, title, description, publishAt, english }) => {
	const lang = tagOf[langFor(variant)];
	/** The words as published, then what they mean. */
	const both = (text: string, meaning?: string) => `<span lang="${lang}">${safe(text)}</span>${meaning ? `<span class="meaning">${safe(meaning)}</span>` : ''}`;
	statSync(join(folder, `${id}.mp4`)); // stops if a video is missing
	const day = new Date(date).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' });
	return `<article>
<video controls playsinline preload="metadata" src="${safe(id)}.mp4#t=5" aria-label="${safe(title)}"></video>
<h2>${both(title, english?.title)}</h2>
<p>${day}, ${publishAt.slice(11, 16)} UTC. ${safe(variant)}</p>
<p><b>Idea:</b> ${english ? both(ideas.native[id], ideas.english[id]) : both(ideas.english[id])}</p>
<details><summary>Description on YouTube</summary><p class="words">${both(description, english?.description)}</p></details>
</article>`;
});

writeFileSync(
	join(folder, 'index.html'),
	`<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width">
<meta name="robots" content="noindex">
<title>Videos for ${month}</title>
<style>
body { font: 16px/1.5 system-ui, sans-serif; margin: 24px auto; max-width: 1200px; padding: 0 16px; color: #000; background: #fff }
main { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: 32px 24px }
video { width: 100%; aspect-ratio: 9 / 16; border: 1px solid #000 }
h2 { font-size: 18px; line-height: 1.3; margin: 8px 0 }
p { margin: 4px 0 }
summary { padding: 10px 0; cursor: pointer }
.words { white-space: pre-line }
.meaning { display: block; margin-top: 4px; font-weight: 400; font-size: 15px; color: #555 }
</style>
<h1>Videos for ${month}</h1>
<p>${videos.length} videos, not published. Merging the pull request approves them.</p>
<main>
${videos.join('\n')}
</main>
</html>
`
);
console.log(join(folder, 'index.html'));
