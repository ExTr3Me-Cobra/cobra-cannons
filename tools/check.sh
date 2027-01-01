#!/bin/sh
# The tests, in two waves (all at once is too much for four processors) and on a copy, so work can go on meanwhile. "quick": the rules and the pages. Without a word: everything. Pictures go to $PICS.
cd "$(dirname "$0")/.." || exit 1
export NODE_PATH="$(npm root -g)" PICS="${PICS:-$(mktemp -d)}"; T=$(mktemp -d); mkdir "$T/game"; cp -r docs tests tools package.json "$T/game"; cd "$T/game" || exit 1
run() { n=$1; shift; s=$(date +%s); "$@" > "$T/$n" 2>&1; c=$?; s=$(($(date +%s) - s)); [ $c = 0 ] && echo "ok      $n, $s s" || { echo "FAILED  $n, $s s"; tail -25 "$T/$n" | cut -c1-600; touch "$T/bad"; }; }
for f in docs/*.js tests/*.mjs; do node --check "$f" || touch "$T/bad"; done
run rules node --test tests/sim.test.mjs & run pages node tests/solo.mjs "$PICS" &
if [ "$1" != quick ]; then
  run log node tests/diag.mjs & run phone node tests/phone.mjs "$PICS" & wait
  run extras node tests/extras.mjs "$PICS" & run room node tests/room.mjs "$PICS" & wait
  run key node tests/key.mjs & run dark node tests/dark.mjs "$PICS" & run wake node tests/wake.mjs & wait
  for t in duel update four back; do run "online-$t" node tests/online.mjs $t & done
fi
wait; echo "pictures: $PICS"; [ ! -e "$T/bad" ]
