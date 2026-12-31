# Puzzles

`puzzles.json` is plain data. The website reads it, and so can any other tool. Nothing in this folder depends on the website's code.

It is a list, one puzzle per day, in date order.

| Field | What it holds |
|---|---|
| `id` | A name that never changes, such as `lichess-0k0GC` |
| `variant` | `chess` for now. Others will use the site's names, such as `atomic` |
| `date` | The day it appears, as `YYYY-MM-DD` |
| `position` | The starting position, as a FEN. The side to move is the one solving |
| `solution` | Every move from there to the end, both sides, such as `["e4f6", "g7f6", "h5h7"]`. A promotion adds a letter: `e7e8q` |
| `source` | The address of the game it came from |
| `setup` | Optional. The opponent's `move` that led to `position`, and the `position` before it. The website plays it as an introduction |

After the last date, the website goes round the list again.

The puzzles come from the [Lichess puzzle database](https://database.lichess.org/#puzzles) (CC0).
