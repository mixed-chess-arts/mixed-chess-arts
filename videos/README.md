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
2. Add a line for it in `ideas.json`: one or two short sentences on why the first move works. Without one, it will not render. Xiangqi, shogi and janggi also need it in their own language, in `ideas-native.json`.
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

## A month of videos

Three a week, on Monday, Wednesday and Friday at 14:00 UTC. Each shows that day's puzzle on the website.

1. **On the 20th**, `videos-plan.yml` picks next month's puzzles and opens a pull request, or an issue asking for one if GitHub does not let it. By hand: `node month.ts plan 2027-03`.
2. Fill in the blank lines in `ideas.json` and `ideas-native.json` on that branch. Titles and descriptions are in `months/`, and can be changed.
3. Each push renders the videos, and `videos-review.yml` puts a link in the pull request to a page that plays them. The page is on GitHub Pages and public, but asks search engines not to list it. To make it here: `node review.ts 2027-02 out`. The videos are kept for 30 days and never committed.
4. **Merging is the approval.** `videos-upload.yml` renders them again and uploads them as private, each with a time to go public.

Uploading is off until the repository variable `YOUTUBE_UPLOADS` is `on`. Until then the last step only says what it would do. To see the same here: `node upload.ts 2027-02 out`.

**No video is uploaded twice.** `uploads.json`, on the `video-records` branch, notes each upload before it starts and YouTube's id after it. If a run dies in between, the next one stops and asks you to look in YouTube Studio. Any failure opens an issue.

**Every video goes in the "Chess Puzzles" playlist** after the uploads. The uploader looks there first, so a video you added by hand is not added again. If you delete or replace the playlist, run `login.ts` again.

**The keys** belong in a GitHub environment called `youtube` that only `main` can use. Rendering never sees them, and the job that does installs no packages.

### Connecting YouTube, once

1. In the [Google Cloud console](https://console.cloud.google.com), make a project and turn on "YouTube Data API v3".
2. Under "Google Auth Platform", fill in the app's name and contact email, and choose "External" for the audience.
3. Under "Audience", press "Publish app", so that it says "In production". In "Testing", the sign-in stops working after 7 days.
4. Under "Clients", create one of type "Desktop app", and download its file. You can keep it in this folder, because git ignores names that start with `client_secret`. Never put it in `static/`.
5. Run `node login.ts <that file>` here. Open the address it gives, and choose the Mixed Chess Arts channel. Google warns that it has not checked the app. It is your own, so go on through "Advanced".
6. It finds the "Chess Puzzles" playlist, which must already be on the channel, and says which channel that is. The keys and the playlist's id are now in GitHub's `youtube` environment.

To test, set the repository variable `YOUTUBE_UPLOADS` to `on`, and run "Upload videos" by hand with a month and one puzzle's id. Run it again, and it should say that the video is already uploaded.

**Once a month is planned, its puzzles are fixed.** `scripts/puzzles/schedule.ts` leaves those days alone, because the number in a video is the puzzle's place in the list.

## Older code

`find-puzzles/` was the first puzzle finder. `../scripts/puzzles/` has replaced it. `pyffish` in `requirements.txt` is only for that.

## Licence

The videos are drawn with [Remotion](https://www.remotion.dev), which has its own licence and is not open source. It is free for individuals and for companies of up to three people. Check it again if MCA grows: https://github.com/remotion-dev/remotion/blob/main/LICENSE.md
