#!/bin/bash
# Double-click launcher: serves the offline build at a FIXED local address so
# your save lives in one place no matter which launcher you use. (A file://
# page keeps a separate localStorage silo — that's how coins "came back".)
cd "$(dirname "$0")"
if command -v node >/dev/null 2>&1; then
  ( sleep 1 && open "http://localhost:8731" ) &
  exec node play-ai.mjs --no-ai
else
  # no node on this machine: the single-file build still works standalone,
  # but its save is tied to the file:// origin
  open "dist/index.html"
fi
