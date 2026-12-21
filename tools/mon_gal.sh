#!/bin/bash
# usage: tools/mon_gal.sh out.png "window.IDS='a,b';window.S=1.2;" [W H]
cd /home/user/albryn
sed "1i $2" tools/gallery/mon_gal.js > tools/gallery/_mg${TAG}.js
node tools/shot.cjs tools/gallery/_mg${TAG}.js "$1" ${3:-1300} ${4:-900} 1 2>&1 | grep -v "Done in\|b.js\|^$\|willReadFrequently" | head
