#!/bin/bash
# Launches Push to Start with the live-Copilot companion (uses your `gh` login).
cd "$(dirname "$0")"
( sleep 1 && open "http://localhost:8731" ) &
exec node play-ai.mjs
