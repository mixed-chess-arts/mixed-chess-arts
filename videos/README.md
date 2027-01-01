# MCA video tools

The code behind the rules videos and the puzzle Shorts. It is separate from the website, with its own packages, and the site never loads it.

## Make a puzzle Short

Needs Node 24, Python 3, ffmpeg and the font Noto Sans CJK (`fonts-noto-cjk` on Ubuntu). Run `npm ci` in the folder above first, because the videos use the same rules engine as the site. Then here:

    npm ci
    pip install numpy scipy
    ./render.sh atomic-dIwINjnd-23

That makes `out/atomic-dIwINjnd-23.mp4`. Set `CHROME=/usr/bin/google-chrome` to use your own Chrome.

To make another:
1. Pick an `id` from `../puzzles/puzzles.json`. There is no second copy of the puzzles here.
2. If you like, add a line for it in `ideas.json`: one or two short sentences on why the first move works. Every claim must be true of the position. Xiangqi, shogi and janggi use `ideas-native.json`, in their own language. Without one, the video says what ffish counted, such as how many legal replies there are. Those words are in `words.ts`.
3. Run `./render.sh <id>`.

## Languages

Xiangqi is in Simplified Chinese, shogi in Japanese and janggi in Korean, with traditional pieces. The other four are in English. That covers the words on screen, the idea line, the title and the description. `words.ts` holds all of them except the idea lines. `months/` and the review page also give the English meaning, which is not published.

No fluent player has checked the Chinese, Japanese or Korean yet.

## How it works

- `prepare.ts` plays the solution in ffish and works out where every piece goes and when, the arrows, rings, words and sounds. Drops, castling, promotions and explosions come from ffish, so nothing is typed by hand. The solver is always at the bottom. Passing in janggi is not drawn yet.
- `src/index.jsx` draws it. `Puzzle` is the Short, and `GAMES` holds the boards and pieces of all seven variants.
- `score.py` and `puzzlemusic.py` write the music from scratch, timed to the moves. There are no samples or licensed tracks.
- **Every frame checks itself.** The render stops if text is too wide, too long, outside the safe area or over other text, or if the board differs from what ffish says after any move.
- Videos last 34 seconds for a win in two and 39 or 40 for a win in three. A win in one is 26. Times are in beats of 0.625 seconds.
- The number on screen is the puzzle's place in `puzzles.json`, so a day's video and the website show the same puzzle.

## Three videos a week, by itself

Monday, Wednesday and Friday at 14:00 UTC. Each shows that day's puzzle on the website. Nobody has to do anything.

- **Every day**, `videos-upload.yml` looks at the next eight days. It renders any video that is not on YouTube yet, and uploads it as private with a time to go public. So each one is on YouTube about a week early, where you can watch, change or delete it in YouTube Studio first.
- **If one fails**, the others still go up, and it is tried again every day until it is due. GitHub opens an issue.
- **To stop it**, set the repository variable `YOUTUBE_UPLOADS` to `off`. Then it only says what it would do. Videos already on YouTube keep their times.
- **Puzzles** are topped up every Monday. `../puzzles/README.md` explains it.

`node due.ts <uploads.json>` says what is due. `month.ts`, `review.ts`, `months/`, `videos-plan.yml` and `videos-review.yml` are from before, when a month was planned and approved at a time. Merging a month no longer uploads anything.

**No video is uploaded twice.** `uploads.json`, on the `video-records` branch, notes each upload before it starts and YouTube's id after it. If a run dies in between, the next one stops and asks you to look in YouTube Studio. Any failure opens an issue.

**Every video goes in the "Chess Puzzles" playlist** after the uploads. The uploader looks there first, so a video you added by hand is not added again. If you delete or replace the playlist, run `login.ts` again.

**The keys** belong in a GitHub environment called `youtube` that only `main` can use. Rendering never sees them, and the job that does installs no packages.

## The same videos on TikTok

`tiktok.ts` sends each video to TikTok through [Buffer](https://buffer.com), which posts it at the same time as YouTube. TikTok lets only apps it has checked post in public, and Buffer's is one.

- **To start it**, set the repository variable `TIKTOK_POSTS` to `on`. Anything else stops it, and then each run only says what it would send. Videos already in Buffer keep their times.
- **To try it with one video**, start "Puzzle videos" by hand on GitHub and tick the TikTok box.
- **To change or delete one** before it is public, open Buffer.
- `tiktok.json`, on the `video-records` branch, works like `uploads.json`. If a run stops in between, look in Buffer and TikTok.
- **The key** is `BUFFER_API_KEY` in the GitHub environment `buffer`, which only `main` can use. It needs these permissions, which are chosen when it is made: `account:read`, `posts:read`, `posts:write`, `assets:read` and `assets:write`.

### Connecting YouTube, once

1. In the [Google Cloud console](https://console.cloud.google.com), make a project and turn on "YouTube Data API v3".
2. Under "Google Auth Platform", fill in the app's name and contact email, and choose "External" for the audience.
3. Under "Audience", press "Publish app", so that it says "In production". In "Testing", the sign-in stops working after 7 days.
4. Under "Clients", create one of type "Desktop app", and download its file. You can keep it in this folder, because git ignores names that start with `client_secret`. Never put it in `static/`.
5. Run `node login.ts <that file>` here. Open the address it gives, and choose the Mixed Chess Arts channel. Google warns that it has not checked the app. It is your own, so go on through "Advanced".
6. It finds the "Chess Puzzles" playlist, which must already be on the channel, and says which channel that is. The keys and the playlist's id are now in GitHub's `youtube` environment.

To run it at once, start "Puzzle videos" by hand on GitHub.

**Days that have a puzzle keep it.** `scripts/puzzles/schedule.ts` only adds days at the end, because a video may already be on YouTube, and the number in it is the puzzle's place in the list.

## Older code

`find-puzzles/` was the first puzzle finder. `../scripts/puzzles/` has replaced it. `pyffish` in `requirements.txt` is only for that.

## Licence

The videos are drawn with [Remotion](https://www.remotion.dev), which has its own licence and is not open source. It is free for individuals and for companies of up to three people. Check it again if MCA grows: https://github.com/remotion-dev/remotion/blob/main/LICENSE.md
