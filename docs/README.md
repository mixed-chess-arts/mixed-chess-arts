<img src="../src/lib/assets/favicon.svg" alt="Mixed Chess Arts logo" width="96" height="96">

# Mixed Chess Arts website

Seven chess variants to learn and play in your browser: xiangqi, shogi, janggi, Western chess, antichess, atomic and chaturanga. Atomic comes first.

## Run it

Needs Node 24.

```bash
npm install
npm run dev        # start the site
npm test           # rules tests
npm run test:e2e   # play real games in Chrome
```

## Share pictures

The pictures shown when someone shares a link are in `static/share`. If a variant's cover or summary changes, make them again: `npm run build`, `npm run preview`, then `node scripts/share-images.mjs`.

## Puzzles

The daily puzzles are in [`puzzles/puzzles.json`](../puzzles/README.md), a plain data file that other tools can read too.

## Licence

The code is free software under the [GNU Affero General Public License, version 3](../LICENSE). You may use, change and share it. If you share a changed version, or let people use one over a network, you must offer them its source under the same licence.

**The licence does not cover the Mixed Chess Arts name and logo.** Please give your own version a different name and logo.

Other people's work used here:

- [ffish](https://github.com/fairy-stockfish/Fairy-Stockfish) (rules) and [chessgroundx](https://github.com/gbtami/chessgroundx) (board), both GPL-3.0
- [Fairy-Stockfish for the browser](https://github.com/fairy-stockfish/fairy-stockfish.wasm) (computer opponent), GPL-3.0
- [Lichess puzzle database](https://database.lichess.org/#puzzles) (puzzles), CC0
- [Archivo](https://github.com/Omnibus-Type/Archivo) (font), SIL Open Font License 1.1
- [Noto Serif CJK](https://github.com/notofonts/noto-cjk) (characters on traditional pieces), SIL Open Font License 1.1
