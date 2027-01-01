# Build order, part 2

**Finished. Do not follow this plan.** It is kept as a record. The current plan is `docs/SESSIONS-3.md`.

Same way of working: one session at a time, in order, a fresh session for each.

Put this file and the `videos` folder in the root of the website project first.

| Session | Model | Effort |
|---|---|---|
| 8. Accessibility and good practice | Opus 5.6 | High |
| 9. Ready for languages | Sonnet 5.6 | Medium |
| 10. Translations | Opus 5.6 | High |
| 11. Language detection and first game | Opus 5.6 | High |
| 12. Puzzles for every variant | Opus 5.6 | High |
| 13. Videos from puzzle data | Opus 5.6 | High |
| 14. Scheduled uploads | Opus 5.6 | High |

Accessibility comes first because languages multiply every page. Fix a page once, not six times.

---

## 8. Accessibility and good practice

> Read CLAUDE.md and session 8 of docs/SESSIONS-2.md. Audit the site against WCAG 2.2 AA and the list below. Show me what you found, worst first, before you change anything. Then fix it in small commits.

**The board is the hard part**
- A whole game can be played with the keyboard alone: arrows to move, Enter to pick up and drop, Escape to cancel.
- A screen reader hears the piece and square in focus, legal targets, each move by either side, check, and the result.
- Shogi drops, promotion choices and captured pieces work the same way.
- Last move, legal moves and check are shown by shape as well as shade.
- Explosions and sliding pieces respect reduced motion.

**Everywhere**
- One main heading per page, landmarks, a skip link, visible focus and real buttons and links.
- Focus goes somewhere sensible after a page change or dialog.
- Text contrast 4.5:1, controls 3:1. Works at 200% zoom and 320 px wide.

**Good practice**
- Automated accessibility checks (axe) in the Playwright tests, on every page.
- Tests, type check and build run on GitHub for every change.
- Security headers, including a content policy that still allows WebAssembly.
- A title, description and share image per page. Sitemap, robots file, 404 page.
- Engine still loads only when a game starts. Report page weight before and after.
- A licences page crediting ffish, chessgroundx, Fairy-Stockfish and Lichess puzzles.

**Done when:** Edward finishes an atomic game without a mouse, then plays three moves with VoiceOver or NVDA. Automated checks catch only some problems, so this step matters.

---

## 9. Ready for languages

> Read CLAUDE.md and session 9 of docs/SESSIONS-2.md. Set the site up for several languages without translating anything yet. Use Paraglide unless you find a good reason not to, and tell me if so.

- Every language has its own address: English at `/`, others at `/zh-hans/`, `/zh-hant/`, `/ja/`, `/ko/` and `/vi/`.
- No visible text left in pages. That includes screen reader labels, move announcements, page titles, errors and share text.
- The page's `lang` is right, and each page links to its other versions with `hreflang`, plus `x-default` for English.
- A language switcher on every page, with each language written in its own name. No flags. It keeps you on the same page.
- Dates and numbers follow the language.
- Fonts: use the device's own Chinese, Japanese and Korean fonts for text. Do not ship large font files.
- A missing translation falls back to English and fails the build check, so it cannot go unnoticed.
- Add a fake test language with longer text, and check that nothing overflows at 360 px.

**Done when:** the English site looks the same as before, and the fake language shows no English left behind.

---

## 10. Translations

> Read CLAUDE.md and session 10 of docs/SESSIONS-2.md. First make a glossary of game terms for each language and show it to me. Translate only after I approve it.

- Order: Simplified Chinese, Traditional Chinese, Japanese, Korean, Vietnamese.
- Take game terms from each game's own federation or established sites, and note the source in the glossary.
- Translate the meaning, not word by word. Keep it short and plain.
- Each game keeps its own name in its own language: 象棋, 将棋, 장기, cờ tướng.
- Traditional Chinese is its own text, not an automatic conversion.
- Each language has a "reviewed by" field. Until a fluent player has checked it, show a small line in that language: "This translation is new. Tell us if something is wrong."

**Done when:** Edward has read the Chinese on a phone. Japanese, Korean and Vietnamese stay marked as new until a player checks them.

---

## 11. Language detection and first game

> Read CLAUDE.md and session 11 of docs/SESSIONS-2.md. Build language detection and the first game for each language. Ask me about the piece style decision before you start.

**Choosing the language**
1. A choice the visitor made before always wins.
2. Otherwise go through the browser's preferred languages in order and take the first one we have.
3. Otherwise English.

- Do this on `/` only. Never move someone who opened a link to a specific page.
- Chinese for Taiwan, Hong Kong and Macau, or marked `Hant`, goes to Traditional. Other Chinese goes to Simplified.
- It happens before the page shows, with no flash of English, and the Back button still works.
- Always show a clear way back to English.
- Go by language, not location. A Japanese speaker in Wellington should get Japanese.

**The first game**

| Language | First | Then suggest |
|---|---|---|
| Japanese | Shogi | Xiangqi |
| Korean | Janggi | Xiangqi |
| Chinese, both | Xiangqi | Janggi |
| Vietnamese | Xiangqi | Janggi |
| English from India (`en-IN`) | Atomic | Chaturanga |
| Everything else | Atomic | Antichess |

- Keep this table in one data file so it is easy to change.
- **Start with a quick win.** Open on a position the visitor can win in one or two moves, with "Play a full game" beside it. A full shogi game is too long for a first visit.
- **Then the real pitch.** After the win: "You know this one. Now try one you don't." One button starts the suggested variant.
- Someone who knows shogi will find level 1 dull. Ask "New to this, or have you played before?" when they start a full game, and set the level from that.
- Positions come from ffish-checked puzzles, not invented by hand.

**Decision for Edward: piece style**

The design uses universal symbols. That helps newcomers, but a Japanese shogi player will see unfamiliar shapes in place of 王 and 飛, on the very game meant to feel like home.

Suggested: a "Symbols / Traditional" switch on Eastern boards. Traditional is the default for Japanese, Korean, Chinese and Vietnamese visitors, but only for the game from their own tradition. Symbols everywhere else. If agreed, change the rule in CLAUDE.md to match.

**Done when:** tests cover each language, a language we do not have, a saved choice and a direct link.

---

## 12. Puzzles for every variant

> Read CLAUDE.md, session 12 of docs/SESSIONS-2.md and videos/README.md. Build a puzzle finder and checker for all seven variants that writes to the puzzle file the website already uses. Start with atomic. Show me ten before doing the next variant.

| Variant | Where from | What counts as solved |
|---|---|---|
| Western | Lichess puzzle database | Their solution |
| Atomic, antichess | Real games in the Lichess database | Forced win under that variant's rules. Antichess has no checkmate. |
| Xiangqi, janggi, shogi, chaturanga | Engine self-play | Forced checkmate |

- **Exactly one winning first move.** Check every reply with ffish, not only the engine's favourite.
- Only take positions from games. Do not copy puzzles from books, apps or other sites.
- Shogi: note where a puzzle breaks the usual tsume rule that every attacking move is a check.
- Janggi: leave out positions where facing generals could end the game.
- Skip near copies, and puzzles where the answer just grabs a loose piece.
- Give each one an id, variant, date, position, full solution, difficulty and source.
- The website shows one a day, rotating variants. Keep at least 60 days ahead and warn when it drops below 30.

**Done when:** every puzzle passes the checker, and Edward has solved a sample from each variant.

---

## 13. Videos from puzzle data

> Read CLAUDE.md, session 13 of docs/SESSIONS-2.md and videos/README.md. Make the puzzle Short work from the puzzle file for all seven variants. Get atomic right first and show me still frames before rendering anything in full.

- Read the same puzzle file as the website. No second copy.
- Support 9x9 and 9x10 boards, both sides to move, drops, promotion and explosions.
- Work out arrows, rings and timing from the solution.
- Each puzzle has one written `idea` line that says why the move works. A video without one does not render.
- Text always fits. Fail the render if a line runs over.
- Length 25 to 40 seconds. Keep the look, music and pace of the Western chess Short.
- Check frames by script for missing pieces and text outside the safe area.
- Remotion has its own licence. It is free for individuals and very small teams. Confirm that still applies.

**Done when:** one good Short exists for each variant.

---

## 14. Scheduled uploads

> Read CLAUDE.md and session 14 of docs/SESSIONS-2.md. Build the monthly video pipeline with GitHub Actions. Do a dry run first. Upload nothing until I say so.

**How a month works**
1. On the 20th, a scheduled job picks next month's puzzles: Monday, Wednesday and Friday, rotating variants, never the same one twice in a row.
2. It opens a pull request with the list, the draft titles and a blank `idea` line for each.
3. Edward fills in the ideas, or asks Claude Code to draft them and edits the result.
4. The job renders the videos and adds them to the pull request to watch.
5. **Merging is the approval.** Only then are they uploaded, set to private with a publish time.
6. The puzzle in the video is that day's puzzle on the website.

**YouTube settings**
- Title and description from a template with real variety. No links in the description.
- Not made for kids. Correct language and category.
- The quiz is not part of this. Add it by hand in YouTube Studio if wanted.

**Safety**
- Record each video's YouTube id straight after upload. A rerun must never upload the same puzzle twice.
- If anything fails, stop and open an issue. Never publish a partial batch silently.
- Uploading is a separate job with its own protected GitHub environment. Pull requests from other people can never reach the YouTube keys.
- Ask YouTube for upload permission only.

**Setup only Edward can do**
- Create the Google Cloud project, turn on the YouTube Data API and sign in as the MCA channel.
- Set the sign-in screen to "In production". In "Testing", the login stops working after 7 days.
- Put the keys in GitHub's secrets himself. Never paste them into a chat or commit them.

**Done when:** one private test video uploads, a rerun does not duplicate it, and a scheduled one goes public on time.

After two months, compare views per variant. If three a week looks repetitive or views fall, drop to two and spend the time on lore videos.

---

## Update CLAUDE.md

Do this at the start of session 8:
- Version 1 is finished. Work now follows docs/SESSIONS-2.md.
- Replace "English only for now" with the languages in session 9.
- Add: every new page must pass the accessibility checks and have its text in the language files.
- Add: puzzles live in one file, shared by the website and the videos.
