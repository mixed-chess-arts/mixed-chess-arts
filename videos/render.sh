#!/usr/bin/env bash
# usage: ./render.sh <puzzle id>   makes out/<puzzle id>.mp4
# The puzzle has to be in ../puzzles/puzzles.json, with a line in ideas.json.
# It stops if any text does not fit, or the board is ever wrong.
# Set CHROME to use your own Chrome. Without it, Remotion downloads one.
set -euo pipefail
cd "$(dirname "$0")"
id=$1; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p public data out
node prepare.ts "$id" > "$tmp/data.json"; mv "$tmp/data.json" "data/$id.json"
python3 puzzlemusic.py "$id"
args=(--props="data/$id.json" --crf=16 --jpeg-quality=95 --color-space=bt709 --pixel-format=yuv420p --concurrency="${CONCURRENCY:-4}")
[ -n "${CHROME:-}" ] && args+=(--browser-executable="$CHROME")
npx remotion render src/index.jsx Puzzle "$tmp/v.mp4" "${args[@]}"
ffmpeg -v error -y -i "$tmp/v.mp4" -c:v copy -af "loudnorm=I=-20:TP=-3:LRA=11" -ar 48000 -c:a aac -b:a 256k -movflags +faststart "$tmp/done.mp4"
mv "$tmp/done.mp4" "out/$id.mp4"
echo "out/$id.mp4"
