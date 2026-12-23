#!/bin/sh
set -eu
for f in src/*.js tests/*.cjs examples/*.cjs build.cjs; do node --check "$f"; done
node build.cjs
node tests/player.cjs
node tests/feel.cjs
node tests/grooves.cjs
node tests/check.cjs
node tests/import.cjs
node tests/composer.cjs
node tests/expression.cjs
node tests/identity.cjs
node tests/live.cjs
