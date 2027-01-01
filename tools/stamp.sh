#!/bin/sh
# Run before every push: gives all the game's files a new number in their addresses, so a phone never mixes old and new ones.
cd "$(dirname "$0")/../docs" || exit 1; n=$(date +%y%m%d%H%M)
sed -i -E "s#(from '\./[a-z]+\.js)(\?v=[0-9]+)?'#\1?v=$n'#; s#(from '\./lib/three\.js)(\?v=[0-9]+)?'#\1'#" *.js; sed -i -E "s#(src=\"main\.js)(\?v=[0-9]+)?\"#\1?v=$n\"#" index.html; echo "stamped $n"
