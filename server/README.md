# Game server

Plays the games two people start by link at `/g/new`. It is a Cloudflare Worker with one Durable Object for each game, separate from the site.

- `src/worker.ts` checks who is asking and finds the game.
- `src/room.ts` stores one game, talks to its two players and sets one alarm.
- `../src/lib/challenge/table.ts` decides everything: seats, turns, clocks and results. It is plain code with its own quick tests.
- `../src/lib/challenge/protocol.ts` lists every message. The page uses the same file.

## Run it

```bash
npm ci && npm ci --prefix server       # from the top folder. The first also patches ffish
npm run dev --prefix server            # the game server, on port 8781
GAME_SERVER=http://localhost:8781 npm run dev -- --port 5181
```

It only answers the site named in `SITES`, which is `http://localhost:5181` on your computer.

```bash
npm run check --prefix server          # types
npm test --prefix server               # starts the real server and plays on it
```

## Put it on the internet

Ask Edward first. It has to go live before the site that uses it: `npx wrangler deploy` in this folder. A push to `main` updates only the site, not this. If its address changes, change `gameServer` in `vite.config.ts`.

If you change the shape of `Table`, games already being played must still open. Raise its `version` and turn old ones into new ones in `room.ts`.

## What it costs

Measured in January 2027, on the free plan's limits for a day:

| | One game of 80 moves each | Free in a day | Games in a day |
|---|---|---|---|
| Storage writes | about 163 | 100,000 | about 600 |
| Requests | about 15 | 100,000 | about 6,000 |

So writes run out first. Then the games stop until midnight UTC, and the rest of the site carries on. The requests are worked out from Cloudflare's prices, where 20 messages count as one. Shorter games cost less.
