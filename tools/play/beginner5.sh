#!/bin/bash
# Beginner playthrough of the first five dungeons on an emulated phone (real touch drags).
# usage: tools/play/beginner5.sh [seed] [dungeons...]   env: IDLE, SHOTS
cd /home/user/albryn
SEED=${1:-1}; shift
DS=${@:-mossgate wodewose briar_cathedral gullwrack sunken_cloister}
for D in $DS; do
  SAVE=$(node -e "import('./sim/balance.mjs').then(m=>{const s=m.arrivalSaves('naive',$SEED)['$D'];process.stdout.write(JSON.stringify(s))})")
  OUT=/tmp/claude-0/s/919678816937/scratchpad/play_bal/$D.s$SEED
  mkdir -p $OUT
  PRE="window.SAVE=$SAVE;window.DUNGEON='$D';window.SEED=$SEED;" TAG=bal node tools/play/run.cjs tools/play/beginner.js tools/play/s_beginner.cjs $OUT 2>&1 | grep -E "RESULT|rror" | sed "s/^/$D seed$SEED /"
done
