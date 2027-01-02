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

## Nights and matches

`NightRoom` runs fight nights, described below. `MatchRoom` is empty until its session fills it in. Both extend `EventKeeper`:

- `startGame` makes a game with two named people, a clock that may differ for each side, and draw odds if you want them.
- `ended` runs once for each game, with the result and the full record. If the message is lost, the game sends it again after 10 seconds, a minute, 10 minutes, and then every hour until it is deleted. If it comes twice, the second does nothing.
- A game nobody finishes is deleted after 14 days, and never reports. A night or match must decide for itself when to stop waiting.
- Seats hold scrambled secrets, as the server stores them, so one secret can be someone's seat for a whole evening.

## Fight nights

- `../src/lib/night/night.ts` decides everything. A night is a list of what happened, and undo takes one entry out and works the rest out again.
- `src/night.ts` is the Durable Object for one night. It talks to the host, the players and the big screen.
- `src/nights.ts` answers every address under `/nights`, and checks the host's key.
- `src/night-store.ts` writes the results to the database, during the night as well as at the end.

A night nobody touches for 24 hours ends by itself. Its Durable Object is deleted 30 days after the last change to a night that is over. The results in the database stay.

### The host's key

Whoever has the key can host, and undo or end any night. Without it on the server, nobody can host. Make one, and keep it in a password manager:

```bash
openssl rand -base64 32 | tr '+/' '-_' | tr -d '='
```

It has to have exactly 43 letters, numbers, `-` or `_`. Then set it, and paste it when asked. Never put it in a file, a chat or a command:

```bash
npx wrangler secret put HOST_KEY --env preview
npx wrangler secret put HOST_KEY --env=""
```

Use a different key for each. To shut out someone who has the key, set a new one.

On your own computer the key is `local-host-key-never-use-it-on-the-internet`.

### The first night

1. Make the databases and add their ids, as above.
2. Make the tables: `npx wrangler d1 migrations apply DB --remote --env preview`.
3. Set `HOST_KEY` for the preview, and deploy the preview server.
4. Open `/night/host` on a preview of the site and host a small night.
5. Do the same for the live server, then turn `night` on in `src/lib/site/switches.ts`.

## What it costs

Measured in January 2027, on the free plan's limits for a day:

| | One game of 80 moves each | Free in a day | Games in a day |
|---|---|---|---|
| Storage writes | about 163 | 100,000 | about 600 |
| Requests | about 15 | 100,000 | about 6,000 |

So writes run out first. Then the games stop until midnight UTC, and the rest of the site carries on. The requests are worked out from Cloudflare's prices, where 20 messages count as one. Shorter games cost less.
