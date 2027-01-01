# Build order

**Finished. Do not follow this plan.** It is kept as a record. The current plan is `docs/SESSIONS-3.md`.

One session at a time, in order. Each builds on the last. Start a fresh session for each, and paste the prompt.

## 1. Foundation and rules
**Model:** Opus 5.6. **Effort:** high.

> Read CLAUDE.md and design/README.md. Set up the SvelteKit project and the rules module, with tests for all seven variants. No pages yet beyond a blank home page. Show me the plan before you write code.

Done when: tests pass for all seven variants.

## 2. The board
**Model:** Opus 5.6. **Effort:** high.

> Read CLAUDE.md. Build the board for 8x8 variants from design/screens/Board.dc.html, using chessgroundx and our rules module. Make atomic playable by two people on one screen, with explosions and a clear result. Test it on a phone-sized screen by playing a full game.

Done when: you can play atomic against yourself on your phone.

## 3. Home and atomic pages, then go live
**Model:** Sonnet 5.6. **Effort:** medium.

> Read CLAUDE.md. Build the navigation, home page and atomic rules page to match design/screenshots. The home page board should be playable straight away against a simple built-in opponent. Then walk me through putting it on Cloudflare Pages.

Done when: a friend can open the link and play.

**Stop here and watch three people use it.** Fix what confuses them first.

## 4. The computer opponent
**Model:** Opus 5.6. **Effort:** high.

> Read CLAUDE.md, especially the header traps. Add the play page with Fairy-Stockfish and five levels. The easiest must be beatable by a child. Test it on the live site as well as locally.

Done when: you win on level 1 and struggle on level 5, on both phone and computer.

## 5. Puzzle of the day
**Model:** Sonnet 5.6. **Effort:** medium.

> Read CLAUDE.md. Build the puzzle page from design/screens/Puzzle.dc.html. Pick 60 good Western chess puzzles from the Lichess database, check each one with our rules module, and show one per day.

Done when: tomorrow shows a different puzzle.

## 6. Antichess, Western chess and chaturanga
**Model:** Sonnet 5.6. **Effort:** medium.

> Read CLAUDE.md. Add antichess, then Western chess, then chaturanga, following how atomic works. One commit each.

## 7. Xiangqi, janggi and shogi
**Model:** Opus 5.6. **Effort:** high. One session per variant.

> Read CLAUDE.md. Add xiangqi: its board, pieces and rules page, playable against the computer. Test every piece and special rule against design/rules.

Repeat for janggi, then shogi. Shogi is last because captured pieces need their own area and can be dropped back in.
