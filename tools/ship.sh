#!/bin/sh
# One finished piece goes live: stamps the files, runs the checks that matter for it all at once, pushes, and waits until the site serves it.
# sh tools/ship.sh "<commit message file>" auto     the checks that this change needs (tools/check.mjs); MAP=<map> in front for the map to play
# sh tools/ship.sh "<commit message file>" check [check ...]     a check is rules, "rules <words>" (only the rule tests with such a word in their name), or "<test> [arguments]" from tests/, such as "online duel" or "screen 30 wreck"
cd "$(dirname "$0")/.." || exit 1; msg=$1; shift; export NODE_PATH=${NODE_PATH:-$(npm root -g)} PICS=${PICS:-/tmp}; t=$(mktemp -d); cut -c1-400 "$msg" > /dev/null || exit 1
was=$(grep -o "main.js?v=[0-9]*" docs/index.html | cut -d= -f2); n=$(sh tools/stamp.sh | cut -d" " -f2); while [ "$n" = "$was" ]; do sleep 5; n=$(sh tools/stamp.sh | cut -d" " -f2); done;      # (two in the same minute would have the same number, and no device would fetch the second)
 from=$(date +%s); i=0
[ $# -gt 0 ] && { node tools/names.mjs || { echo "FAILED names: not pushed"; exit 1; }; }
[ "$1" = auto ] && { shift; l=$(node tools/check.mjs); while read -r c; do set -- "$@" "$c"; done <<END
$l
END
}
for c in "$@"; do i=$((i+1)); ( s=$(date +%s); set -- $c; f=$1; shift; if [ "$f" = rules ]; then node tools/rules.mjs "$@"; else STOP=$t node tools/check.mjs "$f" "$@"; fi > "$t/$i" 2>&1 && { echo "ok $c $(($(date +%s)-s)) s"; : > "$t/ok$i"; } || { echo "FAILED $c"; tail -15 "$t/$i" | cut -c1-400; echo "$c" > "$t/bad$i"; } ) & done
while [ "$(ls "$t" | grep -c '^ok')" -lt "$i" ]; do ls "$t"/bad* > /dev/null 2>&1 && { echo "not pushed"; exit 1; }; sleep 1; done      # (the first that fails ends it: nobody waits for the rest)
git add -A && git commit -q -F "$msg" && git push -q origin HEAD:main || exit 1; k=0
until curl -s "https://extr3me-cobra.github.io/cobra-cannons/?n=$(date +%s)" | grep -q "$n"; do k=$((k+1)); [ $k -gt 60 ] && { echo "pushed, not served yet"; exit 1; }; sleep 4; done; echo "$n is live, $(($(date +%s)-from)) s after the start"
