#!/bin/zsh
set -e
export PATH="/opt/homebrew/opt/node@20/bin:/opt/homebrew/bin:/usr/local/bin:$PATH"
cd "${0:A:h}"
node studio/guitar/build.mjs
node studio/forge/launch.mjs guitar
