#!/bin/sh
# Run before every push: gives all the game's files a new number in their addresses, so a phone never mixes old and new ones.
cd "$(dirname "$0")/../docs" || exit 1; h=$(cksum < lib/three.js | cut -d" " -f1); n=$(date +%y%m%d%H%M)
sed -i -E "s#(from '\./[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$n'#; s#(from '\./lib/three\.js)(\?h=[0-9]+)?'#\1?h=$h'#" *.js; sed -i -E "s#(src=\"[a-z]+\.js)(\?v=[0-9]+)?\"#\1?v=$n\"#g" index.html; echo "stamped $n"
