# Build order, part 3: working in parallel

Session 15 runs alone. Then 16, 17 and 18 run at the same time, one terminal each.

| Session | Runs | Branch |
|---|---|---|
| 15. Shared parts | Alone, first | `shared-parts` |
| 16. Challenge a friend by link | In parallel | `challenge-link` |
| 17. Survival mode | In parallel | `survival` |
| 18. Analysis board | In parallel | `analysis` |

Model and effort: Opus 5.6 on high for all four.

## Before you start

1. Check that the files are in place: this plan at `docs/SESSIONS-3.md`, the patch at `scripts/patch-ffish.mjs`, and the example game server in `docs/mca-parallel/reference/game-room/`.
2. Add `.claude/worktrees/` to `.gitignore`.
3. If the project has a `.env` or `.dev.vars` file, list it in a new file called `.worktreeinclude`.
4. Commit and push to `main`. New worktrees start from `main` on GitHub, so anything you have not pushed is left out.
5. Run `claude` once in the project folder and accept the trust question.

## Rules for every parallel session

Session 15 adds these to CLAUDE.md.

- Stay inside your own folders, listed in your session. If you need to change a shared file, make the smallest change you can, in its own commit, and say so in the pull request.
- Put new text in your feature's own language file, never in another feature's.
- Use the port given in your session.
- Do not add a dependency without asking. Two sessions changing the lock file is the most common clash.
- Do not reformat or rename files you are not working on.
- Finish with a pull request. Do not merge it, and do not deploy.

---

## 15. Shared parts

```bash
claude --worktree shared-parts
```

> Read CLAUDE.md and session 15 of docs/SESSIONS-3.md. Three features are about to be built at the same time, and this session gets the shared code ready for them. First look at what the code already does and show me a short plan: what exists, what is missing, and what you would leave alone. Wait for my yes. Do not build any of the three features.

The site has changed since these notes were written, so trust the code over this list. Keep anything that already works.

**One way to do each of these**
- **A game record:** variant, starting position, moves, result, reason, and who played. It can be turned into text and back without losing anything. Include a version number so old saved games still open later.
- **A game screen** that takes a game and reports moves. It must not know whether the other side is a person, the engine or a replay. Analysis needs to step back and forward, so moves cannot only be added at the end.
- **A clock** with time and bonus seconds. It is given the current time rather than reading it, so tests are quick and the server can use the same code.
- **The engine:** "play a move at this level" and "analyse this position, best three lines". Both can be cancelled. Starting a new one stops the old one.
- **Saving in the browser** in one place, which copes when storage is full or blocked.

**ffish without generated code**
- Run `scripts/patch-ffish.mjs` automatically after install, and before tests. ffish-es6 0.7.10 builds some of its functions from text, which Cloudflare Workers refuse to run. This patch fixes that and was compared with the original on about 52,000 positions across all seven variants with no differences.
- Pin ffish-es6 to exactly 0.7.10. The patch stops with an error if the library changes.
- With the patch, ffish no longer needs `unsafe-eval` in the browser. If the content policy allows it only for ffish, remove it and check that every variant still loads. The engine may still need `wasm-unsafe-eval`.

**Room for three features**
- Empty pages at `/g/[id]`, `/survival` and `/analysis`, kept out of the navigation until each is ready.
- `/survival` and `/analysis` use the engine, so they need the two cross-origin headers and full page loads, like the play page. `/g/[id]` does not.
- A separate language file per feature, in every language, so the three never edit the same one.
- The rules for parallel sessions, added to CLAUDE.md.

**Done when:** every existing test passes, the live site looks and plays the same, a saved game opens again exactly for all seven variants, and Edward has merged it.

---

## 16. Challenge a friend by link

```bash
claude --worktree challenge-link
```

> Read CLAUDE.md and session 16 of docs/SESSIONS-3.md. Install dependencies. Use port 5181 for the site and 8781 for the game server. Your folders are `server/`, the `/g` pages and the challenge part of `src/lib`. Start with a plan, then the server with its tests, then the pages. Ask me before you create anything in my Cloudflare account.

**What it feels like**
1. Pick a variant, a side and a time. Tap "Get a link". Send it to a friend.
2. The friend opens it, sees the variant and a link to its two-minute rules, and taps "Play".
3. No account, no name, no lobby. Opening the link alone does not take the seat, because message apps open links to make previews.
4. Afterwards: "Rematch" swaps sides, and "Try a different variant" offers the other six. That second button is the whole point of MCA.

**How to build it**
- One Cloudflare Durable Object per game, with its own SQLite storage and WebSockets. See `docs/mca-parallel/reference/game-room/`, which runs ffish this way for all seven variants.
- Cloudflare Pages cannot hold a Durable Object itself, so this is a small separate Worker. Check the current Cloudflare docs before you start.
- Use WebSocket hibernation, so a game waiting for a move costs nothing. Do not run a timer every second. Use one alarm, set for when the player to move runs out of time.
- The free plan stops working for the day once its limits are reached, so measure requests for one full game and tell Edward how many games a day that allows.

**The server decides everything**
- It checks every move with ffish, keeps the clocks and declares the result. The browser only asks.
- Each player gets a long random secret, kept in their browser. The link alone must never let someone move for another player.
- Game ids cannot be guessed. A third person who opens the link sees "This game is full".
- Number each move, so a move sent twice after a bad connection counts once.
- Limit how many games one address can create, and the size of messages.
- Only accept connections from the site's own address, and add the server to the content policy.

**Time**
- 5 minutes plus 3 seconds, 10 plus 5, or no clock. The clock starts after each side has moved once.
- If someone drops out, show "Your opponent lost connection" and keep the clock running. They can come back on the same device and carry on.
- Delete unfinished games with no clock after 14 days without a move.

**Traps**
- Janggi has a pass move. ffish writes it as the king staying put, such as `e2e2`. It needs a button.
- Janggi players choose their horse and elephant setup before the game. Check how the site does it now, and ask Edward how it should work between two people.
- Test what ffish says about repetition and facing generals, and tell Edward, before the server ends a game because of it.
- Share previews must not show a position from a live game.
- The privacy policy in `src/lib/text/legal.ts` says games stay on your device and moves are not sent anywhere. Challenge games change that.

**Left out on purpose:** chat, names, ratings, takebacks, spectators and finding strangers to play.

**Done when:** tests play a full game in every variant with two browsers, including one that drops out and comes back. Tests also prove that an illegal move, a move out of turn and a wrong secret are refused. The privacy policy and terms say what the game server receives, what it keeps and for how long. Then Edward plays a friend, phone to phone, on two different networks.

---

## 17. Survival mode

```bash
claude --worktree survival
```

> Read CLAUDE.md and session 17 of docs/SESSIONS-3.md. Install dependencies. Use port 5182. Your folders are the `/survival` page and the survival part of `src/lib`. Start with a plan. Write the run as plain code with tests before you build any screens.

**The idea:** you hold the throne and computer challengers keep coming. The challenger picks the variant. Lose once and the run is over. Your score is how many you beat.

**Rules**
- A win adds one. A draw keeps you on the throne but adds nothing. A loss ends the run.
- The challenger picks the variant, and you pick your side.
- Never the same variant twice in a row. Over a long run, each one comes up about equally often.
- Before you start, choose which variants you will accept, at least two. All seven is the main mode and has its own best score. Any other choice is labelled with its number, such as "3 variants".
- 5 minutes plus 3 seconds for you, or "Relaxed" with no clock. Keep separate bests for each.
- The challenger takes about a second to move, so it feels like someone is there.

**Between rounds**
- Show who is next, the variant, a one-line reminder of its rules and a link to the full rules. The next game starts only when you tap.
- You can close the page at any point and carry on later, even mid-game. The clock stops while the page is closed.
- Leaving a losing game must not save you. Reloading puts you back in the same position.

**Getting harder**
- Round 1 must be beatable by someone who read the rules five minutes ago. Use random legal moves mixed in, as on level 1.
- The same engine setting is not equally hard in each variant. Make a ladder of about twelve steps per variant by having neighbouring steps play each other, and adjust until each step wins about 65 to 70% of the time. Keep the script and its results in the project.
- This only makes the steps even within a variant. It cannot prove that step 4 in shogi feels like step 4 in chess. Edward has to play them and say. Keep the ladder in one data file so it is easy to change.
- The engine must stop its search and free memory between rounds. Play 30 rounds by script and check that memory does not keep growing.

**The end of a run**
- One big number, the list of who you beat and in which variant, and your best.
- "Share" makes a short text, such as "I lasted 9 in MCA survival. All seven variants." It includes the link to the page.
- "Look at the game that beat you" opens the analysis board. Session 18 is building that, so hand over a game record and hide the button until both are merged.

**Today's run**
- A second button gives everyone the same order of variants that day, worked out from the date in UTC. Say "Same order for everyone today". The engine's moves may still differ, so do not promise identical games.

**Left out on purpose:** public leaderboards, because anyone can run an engine in another tab. Say "Your best", never "World record".

**Done when:** tests cover win, draw, loss, closing mid-game and the variant order. The whole thing works with a keyboard and on a phone. Edward has done three runs and the early rounds feel fair in every variant.

---

## 18. Analysis board

```bash
claude --worktree analysis
```

> Read CLAUDE.md and session 18 of docs/SESSIONS-3.md. Install dependencies. Use port 5183. Your folders are the `/analysis` page and the analysis part of `src/lib`. Start with a plan. Get stepping through a game right before you add the engine.

**Ways in**
- From a finished game on this site, with one tap.
- From a link that holds the whole game, so nothing needs saving on a server. Put the game after the `#` so it is not sent to anyone.
- By pasting a position, a list of moves, or a game copied from Lichess or PyChess. If it cannot be read, say which move went wrong.
- Empty, starting from any variant's first position.

**On the board**
- First, back, forward, last, and flip. Arrow keys work too.
- Play a different move at any point to see what happens. Keep the original game safe, with a clear way back to it.
- Shogi drops and captured pieces, janggi passes and atomic explosions all work when stepping backwards as well as forwards.

**The engine**
- Off until asked, and it says when it is working. It stops when you leave, change position or switch tabs.
- An evaluation bar and the best three lines, with the top move drawn on the board. Tap a line to play through it.
- Say who is better in words as well as with the bar. Show forced wins as "wins in 4".
- Scores do not mean the same thing in each variant. In antichess having fewer pieces is good, and in atomic one capture can end it. Base the bar on the chance of winning, and do not describe it as pieces ahead.
- "Find the turning points" goes through a game once and marks the three biggest swings. Show progress and let people cancel.

**For making videos**
- Save the board as a picture, 1920x1080 and 1080x1920, in the site's style.
- Copy the position, and copy the game in the format the video tools read. Check `videos/README.md`.
- A clean view that hides everything except the board, for recording the screen.

**Fair play**
- Do not open a game that is still being played against a person. Session 16 builds those, so refuse any game record without a result that came from a challenge link.

**Done when:** tests step forwards and backwards through a full game of every variant and match the position each time. A game survives being turned into a link and back. Edward has made one picture good enough for a video.

---

## Merging

Merge as each one finishes. Do not wait and do all three at once.

1. Play the feature yourself on your phone, then merge its pull request.
2. In each session still running, paste:

> Main has changed. Fetch it, merge origin/main into this branch, and run all the tests. If both sides changed the same lines, show me before you choose.

3. When all three are in, start one last session in the normal project folder:

> Read CLAUDE.md and docs/SESSIONS-3.md. All three features are merged. Connect them: analysis opens from survival and from finished challenge games. Add all three to the navigation and home page in every language. Run every test, the accessibility checks and the phone-width checks. List anything the three sessions did differently from each other, and suggest which way to keep.

4. Deploy, then play one challenge game on the live site. Headers and the game server behave differently there than on your computer.
