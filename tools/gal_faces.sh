#!/bin/bash
# usage: tools/gal_faces.sh out.png "window.SIZE=180;..."
cd /home/user/albryn
sed "1i $2" tools/gallery/faces.js > tools/gallery/_f${TAG}.js
node tools/shot.cjs tools/gallery/_f${TAG}.js "$1" ${3:-960} ${4:-860} 1 2>&1 | grep -v "Done\|b.js\|^$" | head
