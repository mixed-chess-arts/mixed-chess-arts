# Puzzles

`puzzles.json` is plain data. The website reads it, and so can any other tool. Nothing in this folder depends on the website's code.

It is a list, one puzzle per day, in date order.

| Field | What it holds |
|---|---|
| `id` | A name that never changes, such as `lichess-0k0GC` |
| `variant` | The site's name for it, such as `chess` or `atomic` |
| `date` | The day it appears, as `YYYY-MM-DD` |
| `position` | The starting position, as a FEN. The side to move is the one solving |
| `solution` | Every move from there to the end, both sides, such as `["e4f6", "g7f6", "h5h7"]`. A promotion adds a letter: `e7e8q`. In antichess the last move can be the opponent's, taking the last piece |
| `difficulty` | 1 is the easiest, 3 the hardest. The first 60 puzzles don't have it |
| `quiet` | Only in shogi, and only `true`. The answer has a move that is not check. Shogi problems by tradition check on every move |
| `source` | The address of the game it came from, or `self-play` if the computer played itself |
| `setup` | Optional. The opponent's `move` that led to `position`, and the `position` before it. The website plays it as an introduction |

The website picks by the visitor's own date, in their browser. On a day without a puzzle, it goes round the older ones, and never shows a later one early. The videos use the same dates.

The chess puzzles come from the [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0), and the atomic and antichess ones from real games in the [Lichess database](https://database.lichess.org) (CC0). The rest come from Fairy-Stockfish playing itself.

Every puzzle has exactly one first move that wins in time. In atomic and antichess, no other move should win at all. In the others the solver is often far ahead, so another move may win more slowly, but the engine saw none that forces checkmate.

## Files on the way

- `waiting.json`: found and checked, but not approved yet.
- `approved.json`: approved, but without a date yet. Otherwise the same fields.

On the dev server, `/puzzle?review=1` plays the ones in `waiting.json`. If there are none, it plays the scheduled ones, starting tomorrow.

`node scripts/puzzles/schedule.ts` gives the approved ones a day after the last one, going round the variants. Days that are already set never change, unless you name puzzles to take out and the first day that may change.

## It looks after itself

**Every Monday**, `.github/workflows/puzzles.yml` looks for variants with fewer than ten puzzles left, about ten weeks' worth. If fewer than 30 days are left in all, it looks for enough to fill 90. For each variant, `find.sh` finds and judges new ones, and `add.ts` gives them days.

Nobody approves them. Instead ffish has to prove each one, a video has to be possible, and every test has to pass, including solving each one in a browser. Days already set never change, and new ones only go on days nobody has reached yet. If anything fails, nothing is saved. Afterwards it solves the newest one on the live site, which proves that Cloudflare put it there.

**Every day**, `.github/workflows/puzzle-live.yml` opens the live site and solves today's puzzle.

If either fails, or fewer than 30 days are left, GitHub opens an issue, or adds a comment if one is already open. To get more at once, start "Puzzle stock" by hand. To check the live site from here, run `npx playwright test -c live`.

## Finding more

The scripts are in `scripts/puzzles/`, and each says how to run it at the top. `lichess.ts` finds forced wins in real games, `chess.ts` takes well-liked ones from the Lichess puzzle database, `selfplay.ts` finds checkmates in games the engine plays against itself, `second.ts` asks the engine if another move wins too, and `pick.ts` chooses the best. `src/lib/rules/prove.ts` is the checker: it asks ffish about every reply.
