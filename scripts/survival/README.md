# The survival ladder

Each challenger in survival plays one step of `src/lib/survival/ladder.ts`. To make a variant easier or
harder, change the numbers there. The site uses nothing in this folder.

A step has three numbers, which mean the same as in `src/lib/engine/levels.ts`:

- `randomness`: how often it plays any legal move at all. 0.8 is four moves in five.
- `skill`: from -20, the weakest, to 20.
- `depth`: how many moves ahead it looks.

Steps 1 to 12 have no time limit, so a challenger is just as strong on a slow phone. Step 13 is the
computer at full strength with one second a move. Everyone who wins twelve games meets it, again and again.

## How it was made

`tune.ts` has the computer play itself:

1. Fifteen or more ways to play meet each other, which puts them on one scale of strength.
2. Step 1 is level 1 of the site. For each step after it, the script picks settings that should score
   67.5% against the step below, plays 120 games, corrects its guess, and plays 480 more. It tries again
   until they score between 64% and 71%.

A draw counts as half. Every opening is four random moves, played once from each side. Games stop as a draw
after 400 moves. Steps 11 and 12 of atomic were chosen by hand and played the same 480 games, because the
script could not find a step 11 in range: they say `byHand` in `results/atomic.json`. With 480 games, the real score is within about 4 points of the one measured, 19 times out of 20.

```bash
nice node scripts/survival/tune.ts 10 chess shogi   # ten games at once. Delete a result first to measure it again
node scripts/survival/memory.mjs http://localhost:5182   # 30 rounds on the dev server: does memory grow?
```

## What it does not show

Steps are even **within** a variant only. Nothing here proves that step 4 of shogi feels like step 4 of
Western chess, or that a person finds the same things hard as the computer does. People have to play and say.
