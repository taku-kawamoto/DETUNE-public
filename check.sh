#!/bin/sh
set -eu
export PORT=${PORT:-3150}
node --test
node server.mjs &
pid=$!
trap 'kill "$pid" 2>/dev/null || true' EXIT
sleep 1
kill -0 "$pid"
python browser.py
python keyboard.py
python direct.py
python language.py
python feed.py
