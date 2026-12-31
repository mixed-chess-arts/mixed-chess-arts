# Mixed Chess Arts: design handoff

Reference material for building the MCA website. Read this first, then look at `screenshots/`.

## What is here

| Folder | Contents |
|---|---|
| `screenshots/` | Every page at 1360 px wide, plus three at phone width |
| `screens/` | Source of each page. Exact sizes, spacing, colours and copy |
| `symbols/` | The seven variant symbols as SVG |
| `logo/` | Logo as SVG and PNG |
| `rules/` | Rules text from the seven rules videos (`.js`), and the Python checks run against pyffish |
| `puzzles/` | Puzzle 1, plus the scripts that find puzzles with Fairy-Stockfish |

## How to use the `.dc.html` files

They are design files, not production code. They need a design tool to run, so opening one in a browser will not show the page.

- Copy the inline styles, layout and wording.
- `{{name}}` is a value from the script at the bottom of the file.
- `<sc-for>` is a loop, `<sc-if>` is a condition, `<dc-import>` is a component.
- Rebuild each one as a proper Svelte component. Do not ship these files.

Start with `Board.dc.html`. It holds every piece shape, board pattern and starting position for all seven variants. `Badge.dc.html` holds the achievement badge.

## Design rules

- Black and white. Greys only for quiet states and thin lines.
- Font: Archivo variable, with headings at width 115 to 118 and weight 700. The screenshots were taken with a fallback font, so trust the source files for type.
- Eastern pieces use universal symbols, never characters.
- Say "variants" when naming the seven, not "games".
- Names, ratings and results (Mei Lin, Tom Ward and so on) are sample data.

## Version 1 scope

1. A page for each variant with its rules
2. Play the computer, starting very easy
3. Puzzle of the day
4. Discord link

No accounts, ratings or database yet. The fight, player, tournament and achievement pages are for later.

Build atomic from start to finish first, then antichess and Western chess, then xiangqi, janggi and shogi. Chaturanga follows PyChess rules.

## Planned stack

SvelteKit (static) and TypeScript. ffish for rules, chessgroundx for the board, Fairy-Stockfish WebAssembly loaded only when needed. Hosted on Cloudflare Pages.

- Threaded WebAssembly needs the COOP and COEP headers, or the engine will not start.
- Fairy-Stockfish, ffish and chessgroundx are GPL. Check the licence terms before launch.
- Never write move rules by hand. Use ffish, and test it against the written rules.
