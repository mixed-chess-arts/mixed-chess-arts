#!/usr/bin/env bash
# usage: scripts/puzzles/find.sh <variant> <how many> <seconds> > ready.json
# Finds new puzzles for one variant, judges them and picks the best. Uses every core.
set -euo pipefail
cd "$(dirname "$0")/../.."
variant=$1 wanted=$2 seconds=$3; cores=$(nproc); tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT
ours=(puzzles/puzzles.json puzzles/approved.json)
get() { curl -sSf --retry 3 "$1"; }
case $variant in
chess) get https://database.lichess.org/lichess_db_puzzle.csv.zst | zstd -dc | node scripts/puzzles/chess.ts "$wanted" "${ours[@]}"; exit ;;
atomic | antichess)
	get "$(get "https://database.lichess.org/$variant/list.txt" | sed -n 1p)" > "$tmp/games.zst"
	find() { zstd -dc "$tmp/games.zst" 2> /dev/null | node scripts/puzzles/lichess.ts "$variant" "$1" "$cores" "$seconds"; } ;;
*) find() { node scripts/puzzles/selfplay.ts "$variant" "$seconds"; } ;;
esac
each() { local jobs=(); for ((n = 0; n < cores; n++)); do "$1" "$n" & jobs+=($!); done; for job in "${jobs[@]}"; do wait "$job"; done; }
# zstd complains when the finder stops reading early, so pipefail is off for these.
set +o pipefail
found() { find "$1" > "$tmp/found.$1"; }; each found
# Judging takes up to four seconds each, so keep it to a fair share.
cat "$tmp"/found.* | shuf -n $((cores * 60)) > "$tmp/all"
judge() { node scripts/puzzles/second.ts "$1" "$cores" < "$tmp/all" > "$tmp/judged.$1"; }; each judge
set -o pipefail
echo "$(wc -l < "$tmp/all") to judge, $(cat "$tmp"/judged.* | wc -l) judged" >&2
cat "$tmp"/judged.* | node scripts/puzzles/pick.ts "$wanted" "${ours[@]}"
