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

Ask Edward first. Pushing to `main` updates only the site, never this.

There are two copies, which share no games and no database:

| | Used by | Command |
|---|---|---|
| `mca-games` | the live site | `npx wrangler deploy --env=""` |
| `mca-games-preview` | previews of the site | `npx wrangler deploy --env preview` |

Update the preview one first and try the change there. Update the live one before the live site needs it. If its address changes, change `gameServer` in `vite.config.ts`.

**The first time**, each needs its database. Make them in this folder:

```bash
npx wrangler d1 create mca-preview
npx wrangler d1 create mca
```

Each prints a `database_id`. It is not a secret. Add it beside that `database_name` in `wrangler.jsonc`. `migrations/README.md` says how to change the tables.

If you change the shape of `Table`, games already being played must still open. Something that may be left out is fine. For anything else, raise its `version` and turn old ones into new ones in `room.ts`.

## Anonymous counts

`src/counts.ts` adds one to a daily total when a game starts or ends, or when someone has finished two, three or seven variants. `../src/lib/seven/counts.ts` has every name it accepts. It stores the day, the name and the total, and nothing about who it was.

The page at `/counts` shows the totals to anyone with the key. Edward makes a long random one and sets it himself. Without one, nobody can see them:

```bash
npx wrangler secret put COUNTS_KEY --env preview
npx wrangler secret put COUNTS_KEY --env=""
```

The table is in `migrations/0300_counts.sql`. Run it before updating the server.

On your computer, run `npx wrangler d1 migrations apply DB --local --env local` once, and start the server with `npm run dev -- --var COUNTS_KEY:anything`.

## Nights and matches

`NightRoom` and `MatchRoom` are empty until their sessions fill them in. Both extend `EventKeeper`:

- `startGame` makes a game with two named people, a clock that may differ for each side, and draw odds if you want them.
- `ended` runs once for each game, with the result and the full record. If the message is lost, the game sends it again after 10 seconds, a minute, 10 minutes, and then every hour until it is deleted. If it comes twice, the second does nothing.
- A game nobody finishes is deleted after 14 days, and never reports. A night or match must decide for itself when to stop waiting.
- Seats hold scrambled secrets, as the server stores them, so one secret can be someone's seat for a whole evening.

## What it costs

Measured in January 2027, on the free plan's limits for a day:

| | One game of 80 moves each | Free in a day | Games in a day |
|---|---|---|---|
| Storage writes | about 163 | 100,000 | about 600 |
| Requests | about 15 | 100,000 | about 6,000 |

So writes run out first. Then the games stop until midnight UTC, and the rest of the site carries on. The requests are worked out from Cloudflare's prices, where 20 messages count as one. Shorter games cost less.
