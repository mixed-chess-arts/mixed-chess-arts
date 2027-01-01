#!/usr/bin/env bash
# usage: ./render.sh <puzzle id> <out.mp4>   the id must exist in src/puzzles.js
# Set CHROME to use your own Chrome. Without it, Remotion downloads one.
set -euo pipefail
id=$1; out=$2; tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
mkdir -p public; python3 puzzlemusic.py "$id"
args=(--crf=16 --jpeg-quality=95 --color-space=bt709 --pixel-format=yuv420p)
[ -n "${CHROME:-}" ] && args+=(--browser-executable="$CHROME")
npx remotion render src/index.jsx "Puzzle$id" "$tmp/v.mp4" "${args[@]}"
ffmpeg -v error -y -i "$tmp/v.mp4" -c:v copy -af "loudnorm=I=-20:TP=-3:LRA=11" -ar 48000 -c:a aac -b:a 256k -movflags +faststart "$out"
