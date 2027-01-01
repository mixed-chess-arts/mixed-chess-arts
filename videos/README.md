# MCA video tools

The code behind the rules videos and the puzzle Shorts. It is separate from the website, with its own packages, and the site never loads it.

## Make a puzzle Short

Needs Node 24, Python 3 and ffmpeg. Run `npm ci` in the folder above first, because the videos use the same rules engine as the site. Then here:

    npm ci
    pip install numpy scipy
    ./render.sh atomic-dIwINjnd-23

That makes `out/atomic-dIwINjnd-23.mp4`. Set `CHROME=/usr/bin/google-chrome` to use your own Chrome.

To make another:
1. Pick an `id` from `../puzzles/puzzles.json`. There is no second copy of the puzzles here.
2. Add a line for it in `ideas.json`: one or two short sentences on why the first move works. Without one, it will not render.
3. Run `./render.sh <id>`.

## How it works

- `prepare.ts` plays the solution in ffish and works out where every piece goes and when, the arrows, rings, words and sounds. Drops, castling, promotions and explosions come from ffish, so nothing is typed by hand. The solver is always at the bottom. Passing in janggi is not drawn yet.
- `src/index.jsx` draws it. `Puzzle` is the Short, and `GAMES` holds the boards and pieces of all seven variants.
- `score.py` and `puzzlemusic.py` write the music from scratch, timed to the moves. There are no samples or licensed tracks.
- **Every frame checks itself.** The render stops if text is too wide, too long, outside the safe area or over other text, or if the board differs from what ffish says after any move.
- Videos last 34 seconds for a win in two and 39 or 40 for a win in three. A win in one is about 29. Times are in beats of 0.625 seconds.
- The number on screen is the puzzle's place in `puzzles.json`, so a day's video and the website show the same puzzle.

## Older code

`find-puzzles/` was the first puzzle finder. `../scripts/puzzles/` has replaced it. `pyffish` in `requirements.txt` is only for that.

## Licence

The videos are drawn with [Remotion](https://www.remotion.dev), which has its own licence and is not open source. It is free for individuals and for companies of up to three people. Check it again if MCA grows: https://github.com/remotion-dev/remotion/blob/main/LICENSE.md
