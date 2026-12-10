#!/bin/bash
# Double-click launcher: opens the offline single-file build in the default browser.
cd "$(dirname "$0")"
open "dist/index.html"
