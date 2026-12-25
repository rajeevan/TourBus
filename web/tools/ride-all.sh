#!/bin/sh
# Rides the given maps side by side: tools/ride-all.sh id id id ...
cd "$(dirname "$0")/.." || exit 1
printf '%s\n' "$@" | xargs -P "$(nproc)" -n "$(( ($# + $(nproc) - 1) / $(nproc) ))" sh -c 'timeout 580 node tools/ride-test.mjs "$(echo "$@" | tr " " ",")" 2>&1 | cut -c1-420' _
