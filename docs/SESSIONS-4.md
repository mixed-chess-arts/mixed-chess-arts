# Build order, part 4: from games to MCA

Ten sessions in five waves. Three features run at once where it is safe.

| Wave | Session | Runs | Worktree name | Ports (site, server) |
|---|---|---|---|---|
| 1 | 19. Shared parts, part 2 | Alone, first | `shared-parts-2` | 5184, 8784 |
| 2 | 20. Fight nights with The Throne | In parallel | `fight-night` | 5185, 8785 |
| 2 | 21. The MCA match | In parallel | `mca-match` | 5186, 8786 |
| 2 | 22. Your seven: badge, passport and counts | In parallel | `your-seven` | 5187, 8787 |
| 3 | 23. Accounts | In parallel | `accounts` | 5188, 8788 |
| 3 | 24. Story demo: one rival | In parallel | `story-demo` | 5189, none |
| 3 | 25. This week in seven | In parallel | `this-week` | 5190, none |
| 4 | 26. Ratings and profiles | In parallel | `ratings` | 5191, 8791 |
| 4 | 27. Achievements | In parallel | `achievements` | 5192, 8792 |
| 5 | 28. Make it last | Alone, last | `make-it-last` | 5193, 8793 |

**Model and effort:** Opus 5.6 on high for all ten.

Finish and merge a whole wave before you start the next.

**If January gets short,** do 19, 20, 21, 22 and 28. Those give you live events, the real MCA format and a site that looks after itself. Accounts can wait until the same people keep coming back.

## Before you start

1. Put this file in `docs/` and push it to `main`. New worktrees start from `main` on GitHub, so unpushed work is left out.
2. Check that sessions 15 to 18 are merged, including the last "connect them" session, and that the live site works.
3. Play one challenge game on the live site, phone to phone, on two different networks.

## Rules for every session

These add to the parallel rules already in CLAUDE.md.

- The code is the truth. These notes were written without seeing it. If something here already exists, keep it and say so.
- Stay in your own folders and your own language file. Shared files get the smallest change possible, in their own commit.
- New features stay behind their switch (session 19) until Edward has played them.
- Edward creates anything in Cloudflare, Google or GitHub that needs an account, and enters every secret himself. Never ask him to paste one into the chat.
- Every new page passes the accessibility and 360 px checks and has its text in the language files. Session 24 is the one exception.
- Finish with a pull request that lists what you tested, what you could not test, and what you changed outside your folders. Do not merge or deploy.

---

# Wave 1

## 19. Shared parts, part 2

```bash
claude --worktree shared-parts-2
```

> Read CLAUDE.md and session 19 of docs/SESSIONS-4.md. Install dependencies. This session prepares the shared code for the features that follow. Look at what exists first, then show me a short plan: what is there, what is missing and what you would leave alone. Wait for my yes. Do not build the features.

**First, a health check.** Report these before the plan, and fix what is broken first:
- Challenge link, survival and analysis all work on the live site and open from each other.
- The puzzle of the day changes by the visitor's own date, long after the last build. At least 30 days are left and the weekly top-up runs.
- No puzzle text or data shown to visitors names another site, except the licences page.
- How many requests one full challenge game uses, and how many games a day the free plan allows.

**A game room other features can use**
- Another part of the server can create a game with a variant, a position, sides, a clock and two seats. It hears back exactly once when the game ends: the result, the reason and the full record.
- If that message is lost, it is sent again. Receiving it twice changes nothing.
- A game can belong to a night, a match, or nothing. Challenge links keep working exactly as now.
- **Draw odds:** a game can be set so that a draw counts as a win for one side. The record still says it was a draw.

**Names without accounts**
- One small "player" shape: an id, a display name, and an account id that stays empty for now. Nights and matches use it, and accounts fill it in later.
- Names are 2 to 20 characters, in any language. Show them as plain text, never as HTML. Strip invisible and direction-changing characters.

**Server pieces that would clash if added twice**
- Add empty Durable Object classes for a night and a match, in one migration, so sessions 20 and 21 do not both edit the migration list. Check the current Cloudflare docs for how to declare them.
- Create one D1 database for results, counts and later accounts. Each session gets its own migration numbers: 19 uses 0001 to 0099, 20 uses 0100s, 21 uses 0200s, 22 uses 0300s, 23 uses 0400s, 26 uses 0500s, 27 uses 0600s.

**Switches**
- One file that turns each new feature on or off. Off means no links to it and a 404 on its pages. A preview build turns them all on.

**One "game finished" event in the browser**
- Every way of finishing a game sends it: computer, challenge, survival and later nights and matches. It carries the variant, the result and where it was played. Session 22 listens to it, so nobody else has to touch counting.

**Rules videos in each language**

Put these in one data file. The rules page shows the visitor's language. Languages without their own video fall back: Traditional Chinese to Simplified, Vietnamese to English, with a small note saying which language it is in.

| Variant | English | Simplified Chinese | Japanese | Korean |
|---|---|---|---|---|
| Xiangqi | `qcFH-f9Llu4` | `UgG0JylhZC8` | `eRP8hnxZQag` | `KBQlbqDzUWs` |
| Shogi | `E-0SfI_NfUE` | `hnGdjAz80Gc` | `yYgPv9_u_fI` | `pxcOpCprBII` |
| Janggi | `PS_ATmOBLMA` | `dL8p2IjFonA` | `3AKHvNZIlIc` | `_MlKkSQHhjo` |
| Western chess | `PS3HObuszII` | `cn3wU_3NwiI` | `HTwPYx3LPZI` | `fri5pgU0sj4` |
| Antichess | `InpO7-DfApU` | `7Xjj-yUGU4c` | `0xCU0sJkmG4` | `OATJDOPeVlM` |
| Atomic | `q-BrlAWd2ZA` | `afDIon6U0i0` | `EJapJFLBY2k` | `9KNKgII32KY` |
| Chaturanga | `eg90yzQbEQQ` | `DzO0WQ77mfk` | `HFQWE665m18` | `W3FEhIuUqZo` |

- Show a still picture with a play button. Load YouTube only after a tap, using its `youtube-nocookie.com` address. Host the still pictures on the site, so YouTube hears nothing before the tap.
- The page must still work where YouTube is blocked, because the written rules are beside it.

**Done when:** every existing test passes, a test creates a game from another part of the server and gets its result once in all seven variants, draw odds are tested, and the live site plays the same as before.

---

# Wave 2

Before you merge session 20, try The Throne with pen and paper at a small night. If people don't enjoy it on paper, the software won't save it.

## 20. Fight nights with The Throne

```bash
claude --worktree fight-night
```

> Read CLAUDE.md and session 20 of docs/SESSIONS-4.md. Install dependencies. Your folders are the `/night` pages, the night class in `server/` and the night part of `src/lib`. Start with a plan. Write the night as plain code with tests first, then the host screen, then the player screen.

**What it is:** a page that runs one evening, in a room or online. Only Edward can host for now.

**The Throne, in five rules**
1. The winner stays on.
2. The challenger picks the variant.
3. The champion picks a side.
4. A draw keeps the champion on the throne.
5. After five defences the champion retires undefeated and rejoins the back of the queue.

Show these five lines on the page. Call it "The Throne", because "King of the Hill" is already a chess variant.

**For players**
- Scan a code or open a link, type a name, and you are in the queue. No account.
- See your place in the queue, who is on each throne and what they are playing.
- When you are called, pick a variant, with its one-line rule and video beside it. Your phone becomes the board.
- "Sit out" and "I'm back" keep your place fair. People need to get a drink.

**For the host**
- Create a night with a name, a time, a place and an optional featured variant.
- Open one, two or three thrones. Suggest a second from 7 people and a third from 11, so the queue stays short.
- Choose the speed: 3+2, 5+3 (default) or 10+5.
- Call the next player, skip someone, rename or remove a player, undo the last result, and end the night.
- **Enter a result by hand.** Some games will be on a real board, and Wi-Fi fails.
- Every host action can be undone. The host will be tired and talking to people.

**One-variant titles**
- The host can add a small title to the featured variant, such as "Xiangqi night champion". Format: everyone plays three to five rounds, paired with someone on the same score. One bye at most each, no repeat opponents unless there is no other way.
- Ties are settled by who beat whom, then by one fast game.
- Put pairing in its own file with many random tests. It is the easiest part to get quietly wrong.

**The big screen**
- A page for a TV or a stream: the thrones, the boards, the queue and the longest reign tonight. Readable from five metres. No controls on it.

**After the night**
- A results page that stays up: the longest reign, every game, and how many variants each person played. Each game opens in analysis.
- This is MCA's history, so results go in the database, and the page can be found again from one list of past nights.

**Safety**
- A long secret host key, set by Edward as a Worker secret. Compare it safely and limit wrong guesses. It moves to his account in session 23.
- The night link lets people join but never lets them act as someone else. Same seat secret idea as challenge links.
- Names appear on the big screen straight away, so the host can hide one in a single tap.
- Anyone can ask to be shown as "Guest" in the saved results. Many players will be under 18.

**Traps**
- A champion who closes the browser. After two minutes the host is asked what to do. Never decide it automatically.
- Two thrones calling the same player at the same moment.
- The host's phone dies. The night must carry on when they open it on another device.
- A phone going to sleep drops the connection. Catch up quietly when it wakes.

**Done when:** a scripted night with 12 players on three thrones runs to the end with random drop-outs, and every result adds up. Then Edward hosts one with at least four real people.

---

## 21. The MCA match

```bash
claude --worktree mca-match
```

> Read CLAUDE.md and session 21 of docs/SESSIONS-4.md. Look at the Match, FightCard and Tournament designs. Install dependencies. Your folders are the `/match` pages, the match class in `server/` and the match part of `src/lib`. Ask me the three questions below before you plan. Write the match as plain code with tests before any screens.

**What it is:** two people, first to win two rounds. Create it with a link, like a challenge.

**How a match goes**
1. **Ban.** A coin toss decides who bans first. Each player removes one variant, any of the seven. Five are left.
2. **Pick in secret.** Each player chooses a pick and a reserve from those left, but not chaturanga. Both are revealed together.
3. **Round 1** is the pick of whoever won the toss. **Round 2** is the other pick.
4. **Round 3**, only if it is 1 to 1, is chaturanga. If chaturanga was banned, the server picks at random from the variants nobody has banned or played.

Whoever did not pick the variant chooses their side. In round 3, toss for it.

**If both pick the same variant:** it is played once, as round 1. Round 2 is the loser's reserve.

**Time:** 10 minutes plus 5 seconds, the same in every variant. Five minutes between rounds, and both can tap "Ready" to skip it.

**A round is never drawn**
1. No agreed draws.
2. A drawn game is replayed at 3+2 with sides swapped.
3. If that is drawn too, one last game. The side that moves first gets 5 minutes and must win. The other gets 4, and a draw is enough.

- A shogi game that reaches 500 moves, counting both sides, is a draw, and leads to the replay like any other. If move 500 gives check, play goes on until that run of checks ends. This is Article 9.6 of the [Japan Shogi Association's rules](https://www.shogi.or.jp/match/taikyoku_rules/). ffish has no limit, so `src/lib/games/limit.ts` has it.
- The record keeps the 10+5 game as a draw, and says how the round was won, such as "Won by last game".
- Which variants can be drawn comes from ffish, not from a list written by hand. Janggi settles on points in our rules, so check what ffish really does and tell Edward.

**Secret means secret**
- The server holds both picks and sends neither until both are in. The waiting player sees only "Tom has picked". Test the actual messages, not just the screen.
- Use the server's random numbers for the toss, and record the result.

**Between rounds**
- Show the score, the next variant, its one-line rule and its two-minute video. It is the corner break, and someone may be about to play a variant they barely know.

**The fight card**
- Before the match, a page with both names, their picks once revealed, and the score. It makes a good share picture. Use the design, never its sample names.
- After it, every round with its variant, its result and a link to analysis.
- "Rematch" starts again from the bans.

**Practice first**
- Let someone play a full match against the computer, which bans and picks at random. It is the best way to learn the format, and it will get used far more than the real thing at first.

**Questions for Edward**
1. Can a player ban any variant, or must one ban be from East and one from West? The design says any.
2. If both players drop out, when does the match end? Suggested: after 24 hours, with no result.
3. Is the last game's 5 minutes against 4 fair in shogi, xiangqi and janggi? It comes from Western chess. Suggested: launch with it, and keep the numbers in one file.

**Left out on purpose:** first-to-three title fights, spectators and brackets. Keep the number of wins as a setting so title fights can come later.

**Done when:** tests cover every path, including the same pick, two drawn games in a row, a drop-out in each stage and someone trying to see a pick early. Edward has finished one match against the computer and one against a person.

---

## 22. Your seven: badge, passport and counts

```bash
claude --worktree your-seven
```

> Read CLAUDE.md and session 22 of docs/SESSIONS-4.md. Install dependencies. Your folders are the `/you` and `/passport` pages, the privacy page, the private counts page and the matching parts of `src/lib`. Check first whether counts or a privacy page already exist. Start with a plan. Show me the privacy text before you publish it.

**The badge**
- The seven-sided logo, filling in as you go. It lives in the browser, and no account is needed.
- **Empty:** never tried. **Outline:** you have played it somewhere else, or in the story. **Solid:** you have finished a game of it here.
- Give it words too, such as "3 of 7. Next: janggi", so it never depends on shade alone.
- Show it after a game, and only make a fuss when a new side fills in. Two is a "double", three is a "triple".
- Suggest the nearest neighbour next: xiangqi with janggi, Western chess with antichess and atomic. Keep the list in one file.

**The passport**
- Type a Lichess username and see something like: "You've played 3,214 games of Western chess, 40 of atomic and none of the other five. You're 2 out of 7."
- One button starts the best next variant. Another shares a picture of the badge.
- Call Lichess from the visitor's browser if it allows that, so the username never reaches our server. Read the current API docs first. Add only that address to the content policy.
- Western chess is split by speed on Lichess, so add those up. Do not count Chess960 or puzzles.
- Handle a wrong name, a closed account, someone with no games, and being told to slow down. If Lichess says to wait, wait.
- Outside games fill in an outline, never a solid side. Ratings from elsewhere are only used to suggest a computer level.
- Say plainly that anyone can type any name. Keep nothing unless the visitor taps "Save to my badge".

**Anonymous counts**
- Games started and finished per variant, and the first time a browser finishes its 2nd, 3rd and 7th variant.
- The list of finished variants stays in the browser. Send only "someone reached two". No id, no IP address, no username, and not the list.
- Keep one total per day per count in the database. Respect Do Not Track and Global Privacy Control.
- Anyone can send fake counts. Accept only known names, limit how fast they arrive, and do not worry beyond that.
- A private page for Edward with plain numbers and simple charts. Put **people who reached two variants** at the top, because that number is MCA working.
- Check whether Cloudflare Web Analytics is already on. If not, ask Edward.

**The privacy page**
- Written from what the code really does: what stays in the browser, anonymous counts, challenge games and when they are deleted, names and results from nights, and the outside services (Cloudflare, YouTube after a tap, Lichess if you use the passport).
- Plain words, a contact address and the date it changed. In every language.
- Add a test that fails if the site starts contacting an address the page does not mention.

**Done when:** tests check the exact messages sent and prove nothing personal is in them. The passport works with Edward's own username. Clearing the browser clears everything.

---

# Wave 3

Accounts is the risky one, so give it most of your attention. The other two never touch the server.

## 23. Accounts

```bash
claude --worktree accounts
```

> Read CLAUDE.md and session 23 of docs/SESSIONS-4.md. Install dependencies. Your folders are the `/account` and sign-in pages, the account part of `server/` and of `src/lib`. Ask me the questions below, then show me a plan covering sign-in, sessions, the database tables and deletion. Wait for my yes before writing code. When you finish, review your own work as an attacker would and show me what you found.

**The rule:** everything that works without an account today still does. An account only adds a record that follows you between devices.

**Signing in**
- No passwords. Sign in with Lichess, and with Google for people who don't have Lichess. Many xiangqi, shogi and janggi players won't.
- Lichess needs no registration. It uses a flow called PKCE. Ask for no extra permissions.
- From Google, ask only for the basic identity (`openid`), not the email or profile.
- Store the service's id for the person and the name they choose here. Nothing else.
- Throw the service's own access token away as soon as sign-in is done.
- Use a small, well known library if it runs on Workers. Do not write the security parts from scratch. Ask before adding it.

**Staying signed in**
- A random session id in a cookie that is `HttpOnly`, `Secure` and `SameSite=Lax`. Store only a hash of it. "Sign out everywhere" must work.
- **The address trap:** the cookie only works properly if the site and the game server share a domain, such as `example.com` and `play.example.com`. On the free `pages.dev` and `workers.dev` addresses they count as different sites, and many browsers will block it. If MCA has no domain yet, stop and tell Edward.
- Protect every change against requests from other sites, and check the origin on WebSockets.

**Usernames**
- 3 to 20 characters, unique without regard to case. Decide how to treat look-alike letters from different alphabets, and show Edward.
- Block names that pretend to be MCA or staff, and a short list of slurs in all six languages. Let Edward rename someone.
- One change every 30 days.

**Under-18s**
- Many players will be teenagers. Never ask for a real name, birthday, school or photo.
- No messages, no chat and no open profile text. Usernames only.

**What's public**
- Username and badge are public. The full game list is private until the player turns it on.

**Bringing things across**
- At first sign-in, offer to bring in the badge from this device. Ask first, and say what will be copied. It is never automatic, because the device may be shared.
- Someone who signs in with Lichess can show those variants as outlines.

**Leaving**
- "Download my data" gives one file with everything held about them.
- "Delete my account" works at once and cannot be undone, so ask twice. Their games stay, with the name changed to "Deleted player", so opponents keep their records. Say how long backups keep the old data.

**Edward's account**
- Mark it as host in the database by hand. It replaces the host key for nights. Nothing on the site can make someone a host.

**Questions for Edward**
1. Which domain? Accounts cannot go live without one.
2. Lichess and Google together, or Lichess first? Suggested: both.
3. Who will look at the privacy text? Get it checked before accounts go live, because some of these people are under 18.

**Done when:** tests cover signing in, out and everywhere, a forged request, a stolen old session, two people taking one name at once, and deletion followed by a search of every table for that person. The switch stays off until the privacy page is updated.

---

## 24. Story demo: one rival

```bash
claude --worktree story-demo
```

> Read CLAUDE.md and session 24 of docs/SESSIONS-4.md. Install dependencies. Your folders are the `/story` page and the story part of `src/lib`. Start by writing the script in full as plain text and show it to me. Do not build screens until I approve it.

**What it is:** ten minutes of play to find out if people want more. You arrive at an MCA tournament knowing nothing, and your first opponent plays antichess.

**The shape**
1. **Arrive.** Two minutes of reading at most. The seven-sided badge is empty.
2. **Meet the rival.** They are better than you, and they enjoy losing. That is the joke and the lesson.
3. **Train.** The rules video, then three puzzles from the shared puzzle file.
4. **The match.** One game of antichess against the engine at an easy level, with the rival reacting at a few key moments.
5. **After.** Win or lose, one side of the badge gets an outline. Then: "Now play a real person," with a challenge link.

**The writing**
- Short lines, two at most on screen. Dry humour. No lore dumps.
- The rival's character comes from how they play, not where they are from. Do not match rivals to nationalities.
- Losing has its own good scene, and a rematch in one tap. Never make someone read the opening twice.
- Invent everyone. No real players, and nobody who looks like one.

**The look**
- Black, white and grey, in the site's style. Simple shapes and silhouettes built in SVG, as stand-ins for real art.
- Keep every picture in one folder with its size and purpose listed, so an artist can replace them without touching code.
- Do not copy the look of any existing game or comic.

**How it's built**
- The script is a data file: who speaks, the line, the picture, the choices and what happens next. A new rival should need a new file and no new code.
- Save the place in the browser. Skip, go back and read at your own speed. Nothing moves on its own.
- Works with the keyboard and a screen reader. Each picture has a description.
- Reactions come from real events in the game, such as the first capture or having two pieces left. Tell Edward which ones you can detect reliably.

**Languages:** English only for now. Translate it when people finish it. Add a clear exception to the missing-translation check, and show a note on the page in other languages.

**How we'll know:** use the "game finished" event, and send two anonymous counts: story started and story finished. If fewer than half finish, fix this rival before making another.

**Done when:** three people who have never played antichess finish it without help.

---

## 25. This week in seven

```bash
claude --worktree this-week
```

> Read CLAUDE.md and session 25 of docs/SESSIONS-4.md. Install dependencies. Your folders are the `/week` pages, `content/week/` and the scripts for it. First research which organisers publish results in a form we may use, and show me a table: the source, which variants it covers, how we would read it and what its terms allow. Wait for my yes before writing any code that fetches something.

**What it is:** one page a week with what happened across the seven variants. It gives Edward a reason to write to organisers, and a place to spot the best story for a video.

**Each item:** the variant, the event, the place, the dates, the result in one plain line, and a link to the source.

**How a week works**
1. A scheduled GitHub job collects what it can from the approved sources and opens a pull request with a draft.
2. Edward checks each item against its link, adds what is missing and deletes what is dull.
3. Merging publishes it. Nothing goes out without him.

**Rules**
- Every item needs a source link that opens. No link, no item.
- Facts in our own words. Never copy an article, a photo or a logo.
- Use official feeds and APIs. Do not scrape a site that says no, and do not get around blocks.
- Names in their own script as well as in English, taken from the source. Do not guess how to spell a name.
- A variant with no news is left out. Do not pad. Antichess, atomic and chaturanga will often be empty.
- If a whole week is empty, publish nothing.
- Mark anything uncertain in the draft so Edward looks there first.

**MCA's own nights** go at the top: the next one, and the result of the last one. For now they come from a small file. Connect it to session 20's results only if that is already merged.

**Also**
- A feed people can subscribe to, and an archive by week.
- A "story of the week" field that only Edward sees, for picking a video.
- English first. Event pages in other languages can wait.
- It must run without Claude, since the free month ends. If nothing can be fetched, the job still opens an empty template.

**Done when:** two real weeks are written and checked, and a run with no internet fails with a clear message and does not publish a blank page.

---

# Wave 4

## 26. Ratings and profiles

```bash
claude --worktree ratings
```

> Read CLAUDE.md and session 26 of docs/SESSIONS-4.md. Look at the Player design. Install dependencies. Your folders are the `/player` pages, the rating part of `server/` and of `src/lib`. Start with a plan. Write the rating maths as plain code with tests, checked against the worked example in the published paper.

**One rating per variant,** using Glicko-2. It suits people who play rarely, because it tracks how sure it is. There is no single overall number, because the shape is the point.

**What counts**
- Two different signed-in people, both choosing "rated" before the game.
- Challenge games at 5+3 or slower, throne games at 5+3 or slower, and the 10+5 games of a match. A throne night is rated only if the host says so.
- A game with draw odds never counts. A drawn 10+5 game counts as a draw, even though the round goes on.
- Never the computer, survival, the story or results from elsewhere.
- At most three rated games a day between the same two people in one variant. It slows down people trading wins.

**Show it honestly**
- Everyone starts at 1500 with a question mark. The question mark goes when the rating is reasonably sure. Choose the cut-off, and put it in one file.
- The goal is 2000 in all seven, so say on the page that a rating compares people here, and is not the same as a rating elsewhere.
- With 15 players these numbers will jump around. Show the number of games beside each one.

**The profile**
- The seven-sided shape from the design: the centre is 1000 and the edge is 2200. Variants never played stay at the centre and say "not played".
- Beside it, the same numbers in a table, for screen readers and everyone else.
- Variants finished, titles from nights, longest throne reign, and matches won.
- Recent games only if the player has made them public.
- "Fight card": put two profiles side by side for a match.

**It can be rebuilt**
- Ratings are worked out from the saved games. One script rebuilds them all from nothing and gets the same answer. Use it if a result is corrected or a cheat is removed.

**Cheating**
- Do not promise to catch it, and do not build automatic bans. Add a "report this game" button that puts it on a private list for Edward. He can remove a game from the ratings.
- Mark games played in the room at a night. If MCA ever needs ratings people fully trust, those are the ones.

**Left out on purpose:** public leaderboards. With few players they mostly reward whoever plays their friends the most.

**Done when:** the maths matches the published example, a rebuild of 10,000 made-up games gives identical ratings, and a deleted player's opponents keep theirs.

---

## 27. Achievements

```bash
claude --worktree achievements
```

> Read CLAUDE.md and session 27 of docs/SESSIONS-4.md. Look at the Achievements design. Install dependencies. Your folders are the `/achievements` page and the achievement part of `server/` and of `src/lib`. First, show me the list of 20 from the design and mark each one: can be checked from a game record, needs something new, or should be dropped. Wait for my yes.

- Each one is a small function that reads finished games and says yes or no. One file each, with a test that passes and a test that almost passes.
- They are checked on the server for signed-in people, and in the browser for everyone else. Both use the same code.
- They work backwards. Adding a new one gives it to everyone who already earned it.
- **"2000 in all seven" sits at the top,** with nobody on it. It needs session 26, so show it as locked until both are merged.
- Favour trying things over grinding. "Win in a variant on your first day" is good. "Play 500 games" is not. No daily streaks.
- None for losing on purpose, except in antichess.
- Say what they are for in plain words, in every language. Some names are jokes that won't translate, so give translators the meaning.
- Show one quietly after the game, never during it. Respect reduced motion.
- Wins against the computer and wins against people look different.

**Done when:** running all of them over every saved game twice gives the same answer, and Edward has earned three without trying.

---

# Wave 5

## 28. Make it last

```bash
claude --worktree make-it-last
```

> Read CLAUDE.md and session 28 of docs/SESSIONS-4.md. Install dependencies. Build nothing new. The goal is a site that runs for six months without Claude. Start by listing everything that could quietly break, worst first, with how we would find out. Show me that before you fix anything.

**Backups**
- A weekly copy of the database, kept somewhere other than Cloudflare. It is private, encrypted, and deleted after 90 days to match the privacy page.
- **Restore one** into an empty test database and open a profile and a night from it. A backup nobody has restored does not count.

**A full night**
- Copy a real one: 20 phones, three thrones, two matches and a big screen, for two hours, against a test server. Report the slowest move and how much of the free daily limit it used.
- Say at what size the paid plan is needed and what it costs today. Have a clear message ready for when the limit is reached.

**When something breaks**
- One daily check on the live site: solve the puzzle, start the engine, play three moves of a challenge, and sign in with a test account. It opens a GitHub issue if anything fails.
- Errors from visitors are counted without personal details.

**Puzzles:** fill up to 180 days ahead, all checked. Keep the weekly top-up.

**Tidy up**
- Remove switches for features that are live. Delete code nobody uses.
- Update dependencies one at a time, and leave ffish pinned.
- Check every page again for accessibility, 360 px, page weight and missing translations.
- Look for secrets in the code and its whole history.
- Check the licences page is complete, and that the code is public if the GPL parts require it.

**A handbook:** `docs/HANDBOOK.md`, for Edward in six months. How to deploy, undo a deploy, host a night, rename someone, restore a backup, add a puzzle, add a video and change the speed settings. Two pages at most. Have a fresh session follow it with no other help, and fix whatever it gets stuck on.

**Done when:** the restore worked, the big night passed, and Edward has hosted a night using only the handbook.

---

# Merging a wave

1. Play the feature on your phone, then merge its pull request. One at a time.
2. In each session still running, paste:

> Main has changed. Fetch it, merge origin/main into this branch, and run all the tests. If both sides changed the same lines, show me before you choose.

3. When the whole wave is in, start one session in the normal project folder:

> Read CLAUDE.md and docs/SESSIONS-4.md. Wave [number] is merged. Connect its features to each other and to the rest of the site, in every language. Run every test, and the accessibility and phone-width checks. Then list anything the sessions did differently from each other, and suggest which way to keep. Update CLAUDE.md.

4. Deploy with the new switches off. Try each feature on the live site, then turn it on.

**What to connect after each wave**

| Wave | Connect |
|---|---|
| 2 | Nights and matches send "game finished". The badge shows after both. Everything opens in analysis. The privacy page mentions nights and matches. |
| 3 | The host key is replaced by Edward's account. Names in nights and matches use the account if there is one. The story fills an outline on the badge. |
| 4 | Ratings show on fight cards. Achievements show on profiles. "2000 in all seven" unlocks. |

# One evening a week, with people

Do this even in the busiest week. What you see there can change the order of everything above.

| After | Try with real people |
|---|---|
| Before wave 2 is merged | The Throne on paper, with challenge links for the games |
| Wave 2 | The same night, run from the site. One MCA match if two people know three variants |
| Wave 3 | Ask who wants an account. If nobody does, leave the switch off |
| Wave 4 | One rated night |
