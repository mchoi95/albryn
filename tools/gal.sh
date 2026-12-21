#!/bin/bash
# usage: tools/gal.sh ids out.png [T]
cd /home/user/albryn
sed "s/window.IDS ||/'$1' ||/; s/+(window.T || 0)/${3:-0}/" tools/gallery/monsters.js > tools/gallery/_m${TAG}.js
n=$(echo "$1" | tr ',' '\n' | wc -l); rows=$(( (n+3)/4 ))
node tools/shot.cjs tools/gallery/_m${TAG}.js "$2" 1200 $((rows*330)) 2>&1 | grep -v "Done in\|b.js"
