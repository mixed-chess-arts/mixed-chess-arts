# MCA video tools

The code behind the rules videos and the first puzzle Short. A starting point for the pipeline, not a finished one.

## Try it
Needs Node, Python 3 and ffmpeg.

    npm ci
    pip install -r requirements.txt
    ./render.sh Chess1 test.mp4

You should get the 34 second Western chess Short.

## What is here
- `src/index.jsx`: draws every video. `Puzzle` is the Short. `GAMES` holds the board and pieces for all seven variants.
- `src/puzzles.js`: the one puzzle made so far, as data. Times are in beats (0.625 seconds, 18.75 frames).
- `score.py`, `puzzlemusic.py`: write the music from scratch, timed to the moves. No samples or licensed tracks.
- `find-puzzles/`: engine self-play (`play.mjs`, run with `node --no-experimental-fetch`), then `check.py` keeps positions with exactly one mate in two.

## What does not work yet
- **The puzzle Short only handles 8x8 boards.** `setup()` in `puzzles.js` reads chess squares only, and the square labels are a to h and 1 to 8.
- **No drops, promotions, castling, en passant or atomic explosions** in puzzle Shorts.
- **Captions, arrows and timing are written by hand** for each puzzle.
- **The puzzle finder knows chaturanga and janggi only.** The two JSON files are test results: 11 and 3 puzzles. None has been reviewed by a player.
- **Janggi's facing generals rule** can end a game in a draw. Those positions still need excluding.
