# Mixed Chess Arts website

An MMA-style chess competition across seven variants: xiangqi, shogi, janggi, Western chess, antichess, atomic and chaturanga. This is version 1 of its website.

Read `design/README.md`, then look at `design/screenshots/`, before writing any code.

Session plans live in `docs/`. The current one is `docs/SESSIONS-4.md`. Version 1 and `docs/SESSIONS-3.md` are finished. Where the current plan goes further, follow the plan.

## Goal of version 1

A visitor who has never heard of a variant is playing it within one tap. No account.

1. **Home page** with a live board they can play straight away: a quick win in the game they most likely know, atomic in English
2. **A page for each variant:** short rules and a "Play" button
3. **Play the computer**, starting very easy
4. **Puzzle of the day**
5. **Discord link**

Not in version 1: backend, database, accounts, ratings, online play, shop. The fight, player, tournament and achievement designs are for later. Leave them out of the navigation, and never show their sample data as if it were real.

Finish atomic completely, live on the internet, before adding a second variant. Then antichess, Western chess, chaturanga, xiangqi, janggi, shogi.

## Stack

- SvelteKit with `adapter-static`, TypeScript in strict mode
- `ffish-es6` for rules
- `chessgroundx` for the board
- `fairy-stockfish-nnue.wasm` for the computer opponent
- Vitest for rules, Playwright for playing a real game in a browser
- Cloudflare Workers for hosting, serving the `build` folder as plain files (`wrangler.jsonc`). Every push to `main` updates the live site: https://mixed-chess-arts.mca-federation.workers.dev

Keep dependencies to these unless there is a clear reason.

## Structure

- `src/lib/rules/`: the only code that touches ffish. Pages ask it for legal moves, results and reasons.
- `src/lib/engine/`: the only code that touches the engine
- `src/lib/board/`: chessgroundx wrapper, piece shapes and board patterns
- `src/lib/variants/`: one data file per variant (id, name, rules text, board size, piece names)
- `src/lib/games/`: a game as plain data (`record.ts`) and the clock (`clock.ts`). Neither touches a page or reads the time, so a server can use them too. Saved games have a version number: old ones must always open.
- `src/lib/play/`: `GameScreen.svelte` shows a position and reports moves, and does not know who is on the other side. `Match` feeds it a game against a person or the computer, and `Timeline` a game you step through.
- `src/lib/survival/`: survival mode. `run.ts` is a whole run as plain data, with no page, time or ffish in it. `ladder.ts` says how strong each challenger is: change it by hand, and see `scripts/survival/README.md` for how it was made. A change to `order.ts` changes today's order for everyone.
- `src/lib/analysis/`: the analysis board. `open.ts` reads links and pasted games, and `writeLink(record)` makes a link. To send a finished game there from any page, use `<AnalyseLink record={...} />`, which is never shown for a challenge game without a result. `chance.ts` turns engine scores into chances, measured by `scripts/analysis/chances.ts`.
- `src/lib/challenge/`: games between two people by link. `table.ts` decides everything and runs on the server, `protocol.ts` has every message, and the rest is the `/g` pages.
- `src/lib/challenge/event.ts`: games that belong to a night or a match. `EventKeeper` in `server/src/event.ts` makes them with `startGame`, and hears once from `ended` when each one ends, even if a message is lost or sent twice.
- `src/lib/players/person.ts`: someone's name without an account. Every name goes through `cleanName`, and is shown as plain text.
- `src/lib/games/finished.ts`: one event in the browser for each finished game, from every way of playing, and one for each game started. Listen with `onFinished` and `onStarted`. A new way of playing must send them with `gameFinished` and `gameStarted`, once for each game.
- `src/lib/seven/`: the badge, the Lichess passport and the anonymous counts. `badge.ts` is the badge as plain data, kept only in the browser. `neighbours.ts` says what to play next. `counts.ts` has every name that may be counted, and the game server uses it too. Show the badge after a game with `<AfterGame shown={...} />`. `/counts` is Edward's own page, in English only, and needs the `COUNTS_KEY` secret.
- `src/lib/site/switches.ts`: turns each new feature on or off on the live site. Previews, the dev server and the browser tests have them all on. The top of the file says what a page needs.
- `src/lib/variants/videos.ts`: the rules videos in each language, and which language stands in for one without its own. YouTube loads only when someone plays one.
- `server/`: the game server, a separate Cloudflare Worker with its own packages (`npm ci --prefix server`). `server/README.md` explains it. Pushing to `main` does not update it. The browser tests need it. Previews of the site use a second copy of it, `mca-games-preview`, with its own games and database. Database changes go in `server/migrations/`, where each session has its own numbers.
- `src/lib/saving/`: the only code that keeps things in the browser. It copes when storage is full or blocked.
- `src/lib/text/en.ts`: every word shown or read out to a visitor, so no text typed straight into pages. Other languages are files of the same shape. In a component, `const t = $derived(words())` gives the page's words and `to('/puzzle')` makes a link in the same language.
- `src/lib/text/features.ts`: words for one feature, such as `survival/` or `seven/`, with a file for each language. A page gets them from the `load` in its `+page.ts`.
- `src/lib/text/languages.ts`: every language and its address. A language goes live when it gets a `load`. Pages sit in `src/routes/[[lang=lang]]/`, where no language in the address means English.
- `src/lib/text/privacy/`: the privacy policy in every language. The English one decides if they differ. `src/lib/site/privacy.ts` puts it together and has its date. It must stay true of the site, so update every language when the site stores, loads or sends anything new. A browser test fails if a page may contact an address that the policy does not list.
- `src/lib/text/legal.ts`: the terms, in English only. They must stay true too.
- `docs/glossary.md`: the approved game terms in each language, with their sources. Translations use these.
- `videos/`: makes the puzzle Shorts from `puzzles/puzzles.json`, with its own packages. `videos/README.md` explains it. Xiangqi videos are in Simplified Chinese, shogi in Japanese and janggi in Korean. Their words are in `videos/words.ts`. A line in `videos/ideas.json` or `ideas-native.json` is optional, and every claim in it must be true of the position. The site must never import from here. `.github/workflows/videos-upload.yml` runs every day and uploads Monday's, Wednesday's and Friday's videos about a week early, with no approval. `puzzles.yml` finds more puzzles every Monday when a variant runs low. Setting the repository variable `YOUTUBE_UPLOADS` to `off` stops uploads.
- **Adding a language:** write its text file, give it a `load` in `languages.ts`, add its `/g/new` line to `static/_redirects`, make its share pictures (`scripts/share-images.mjs`), and add it to the lists in `e2e/translations.test.ts` and `e2e/sharing.test.ts`. Set `reviewedBy` once a fluent player has checked it, which removes the "new translation" line.
- `src/lib/text/fake.ts`: a made-up language with longer words, built only for the browser tests. They fail if a page has English left in it or is wider than 360 px.

## Rules that must hold

- **Never write move rules by hand.** Ask ffish. Rules text on the page must agree with it.
- Test every variant: legal move count at the start, one full game, and its special rule (explosion, forced capture, drops, flying general and so on).
- Starting legal move counts from ffish 0.7.10: chess 20, antichess 20, atomic 20, chaturanga 16, xiangqi 44, janggi 32, shogi 30.
- Before relying on any repetition, stalemate or bare king ruling, test it and tell Edward what ffish does.

## Working in parallel

When several sessions run at the same time, each has its own branch. Sessions 16, 17 and 18 in `docs/SESSIONS-3.md` did, and are finished.

- Stay inside your own folders, listed in your session. If you need to change a shared file, make the smallest change you can, in its own commit, and say so in the pull request.
- Put new text in your feature's own language files, never in another feature's.
- Use the port given in your session: `npm run dev -- --port 5181`, and `PORT=5181 npm run test:e2e` for the browser tests.
- Do not add a dependency without asking. Two sessions changing the lock file is the most common clash.
- Do not reformat or rename files you are not working on.
- Finish with a pull request. Do not merge it, and do not deploy.
- Keep a page that is not ready out of the menu, the sitemap and search engines (`hidden` on `<Head>`). One last session adds them all.

## Known traps

- **ffish loads late.** Its WebAssembly is not ready when the import returns. Wait for it before creating a board. Call `.delete()` on boards when finished, or memory leaks.
- **ffish needs a first board.** Until one has been made, it calls every position invalid and lists no variants. `loadRules()` makes one, so always go through it.
- **Shogi pawn drops.** ffish offers a pawn drop that gives checkmate, then scores it as a loss for whoever dropped it. The rules module leaves those drops out. The engine may still suggest one, so check its moves with the rules module.
- **Chaturanga letters differ.** ffish writes the elephant as `b` and the minister as `q`. `Board.dc.html` draws them as `e` and `m`. Map them.
- **Rank 10.** ffish writes `h10`, but chessgroundx writes `h:`. Only `Board.svelte` translates. Never cut a move up by counting characters.
- **Xiangqi draws.** In ffish only a capture restarts the fifty-move count, not a soldier move. Chasing the same piece for ever loses, like checking for ever.
- **Janggi points.** ffish says who won on points but not the score, so `src/lib/rules/janggi.ts` counts it for showing. ffish still decides the winner.
- **Janggi facing kings.** ffish also reports this as check, though the player may still pass. Ask `facingKings()` first.
- **Shogi promoted pieces.** ffish writes `+R`, chessgroundx calls it `pr-piece`, and our CSS pictures use `--piece-pR`. `pieceVar()` in `shapes.ts` makes the name. The bar that marks them is ours, not in the design.
- **Chaturanga bare king.** ffish plays on when a side has only its king left. It is not a loss.
- **Puzzles.** Found by `scripts/puzzles/`, proved by `src/lib/rules/prove.ts`, and described in `puzzles/README.md`. `puzzles.yml` adds more every Monday and `puzzle-live.yml` solves today's on the live site every day, so never change a day that is already in `puzzles.json`. In antichess the last move can be the opponent's. In janggi, passing while the generals face each other can win on points, so the prover can be told to count only checkmate.
- **Shogi endings.** In ffish a side with no legal move loses, four repeats draw, and there is no move limit.
- **Sample positions.** The antichess and atomic positions in `Board.dc.html` are mid-game pictures. Take starting positions from ffish.
- **The engine needs two headers:** `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. Set them in the Cloudflare `_headers` file and in the dev server. The pages that get them are listed in `static/_headers` and in `usesEngine` in `src/lib/site/links.ts`: keep the two the same.
- **Content policy.** It is in `vite.config.ts`, and the other security headers are in `static/_headers`. It allows `wasm-unsafe-eval`, which ffish and the engine need, but not `unsafe-eval`. Anything new from another site needs adding there, or browsers block it.
- **ffish is patched.** `scripts/patch-ffish.mjs` runs after every install and before the tests, so ffish builds no code from text. Cloudflare Workers and our content policy both refuse that. The patch is for ffish-es6 0.7.10 only, so keep that exact version.
- **Changing language needs a full load.** A game in progress keeps the words it started with, so the language links use `data-sveltekit-reload`.
- **Names that stay the same in every language**, such as ffish, need `translate="no"`, or the made-up language test reports them.
- **Those headers can block YouTube embeds.** Send them only on the pages that use the engine. A page only gets them on a full load, so links into and out of those pages need `data-sveltekit-reload`. The home page board therefore uses ffish and a position from `src/lib/puzzles/openings.ts`, not the engine.
- **A feature that is off.** `prerender = false` is not enough, because 404.html can open any address. The page's `load` must call `needs` too.
- **Calls between Durable Objects** only reach real methods. An arrow function kept in a field can't be called from outside.
- **Puzzles and other sites.** `puzzles.json` links to where each puzzle came from. `vite.config.ts` takes that out of the built site, because the puzzle page names no other site.
- **Engine questions.** A new one stops the old one, and both kinds take an `AbortSignal`. A stopped analysis fails, so check `isCancelled(error)` before showing an error. Scores are for the side to move.
- **Addresses with an id.** `/g/[id]` is built once, as `/g/game`, and `static/_redirects` sends it for every id but `new`. `/g/new` is a page of its own, which search engines may list. It has an exact line for each language, because Cloudflare does not keep to the order of lines with a `:`. Only a preview on Cloudflare shows this. Read the real id in the browser, from `params.id`. Svelte does not correct a `<link>` in the head when it takes over a built page.
- **Load the engine only when a game starts.** Never on the home or rules pages.
- **The easiest level must be beatable by a child.** Low engine skill is still too strong, so mix in random legal moves.
- **Lichess puzzle database:** the position given is one move before the puzzle starts. Play the first move, then show the board. Use the free database download, not their API.

## Design rules

- Black and white. Greys only for quiet states and thin lines.
- Archivo variable font, hosted with the site. Headings at width 115 to 118, weight 700.
- Eastern pieces use the universal symbols, with a "Symbols / Traditional" switch. Traditional pieces have characters on them, and are where a visitor starts only in the game from their own tradition: shogi in Japanese, janggi in Korean, xiangqi in Chinese and Vietnamese.
- `src/lib/variants/first.ts` says which game each language starts with and which to suggest next.
- `src/lib/board/characters.ts` is made by `scripts/characters.py`. Don't edit it by hand.
- Say "variants" for the seven, not "games".
- Write "xiangqi", "shogi" and "janggi", with a short line saying what each is.
- Phone first, 360 px wide and up. Touch targets at least 44 px, except squares on nine-column boards, which are 40 px on a 360 px screen.
- Works with a keyboard. Never signal something by colour alone.
- Plain, short sentences. No em dashes.
- `.dc.html` files are pictures of the design. Copy their sizes and paths, and never ship them.

## Licence

The code is AGPL-3.0 (`LICENSE`), confirmed by Edward. The MCA name and logo are not covered, and `docs/README.md` says so. ffish, chessgroundx and Fairy-Stockfish are GPL-3.0, which works with this. New dependencies must be compatible with AGPL-3.0. The live site must link to its source code.

## Working with Edward

- He is a software engineer: React and C# at work, new to Svelte. Explain Svelte ideas briefly when they first appear.
- Work in small commits he can review. Say what you tested and what you did not.
- Ask before adding a dependency, changing scope or deploying.
- Push your branch after each piece of work, and keep a draft pull request open for it. Do not merge it.
- At the top of its description, keep a short status, and update it with each push: what is done, what is in progress, what you are waiting on from Edward, and any rule you chose yourself.
- The repository is public, so leave passwords, keys and anything private out of commits and pull requests.
