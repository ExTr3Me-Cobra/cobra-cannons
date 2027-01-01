#!/bin/sh
# The tests, several at a time. "quick": the rules and the pages. Without a word: everything. Pictures go to $PICS.
cd "$(dirname "$0")/.." || exit 1
export NODE_PATH="$(npm root -g)" PICS="${PICS:-$(mktemp -d)}"; T=$(mktemp -d)
run() { n=$1; shift; "$@" > "$T/$n" 2>&1; c=$?; [ $c = 0 ] && echo "ok      $n" || { echo "FAILED  $n"; tail -25 "$T/$n" | cut -c1-600; touch "$T/bad"; }; }
for f in docs/*.js tests/*.mjs; do node --check "$f" || touch "$T/bad"; done
run rules node --test tests/sim.test.mjs & run pages node tests/solo.mjs "$PICS" & wait
if [ "$1" != quick ]; then
  for t in duel update four back; do run "online-$t" node tests/online.mjs $t & done; wait
  run phone node tests/phone.mjs "$PICS" & run log node tests/diag.mjs & wait
fi
echo "pictures: $PICS"; [ ! -e "$T/bad" ]
