// Iteratively tunes per-dungeon HP/ATK multipliers so an "average" player with the party a
// campaign player would really have hits target fight lengths and win rates.
import fs from 'fs';
import { makeRng } from '../src/core/rng.js';
import { DUNGEONS } from '../src/data/dungeons.js';
import { TUNING } from '../src/data/tuning.js';
import { MONSTERS } from '../src/data/monsters.js';
import { runBattle, campaign } from './balance.mjs';

const ITERS = +(process.argv[2] || 5);
const RUNS = +(process.argv[3] || 40);
const DAMP = !!process.env.DAMP; // final passes: smaller, steadier steps
const EXP = DAMP ? 0.45 : 0.7, CL = DAMP ? 0.25 : 0.5;
const SEEDS = DAMP ? [11, 12, 13, 14, 15] : [11, 12, 13];

function targets(d) {
  if (d.final) return { win: 0.55, normal: 2.2, boss: 17, minHp: 0.25 };
  if (d.echoes) return { win: 0.7, normal: 2.2, boss: 4.5, minHp: 0.3 };
  if (d.boss) return { win: 0.68, normal: 2.0, boss: 8, minHp: 0.32 };
  if (d.tutorial) return { win: 0.98, normal: 1.6, boss: 0, minHp: 0.7 };
  return { win: 0.9, normal: 2.0, boss: 0, minHp: 0.5 };
}

for (const d of DUNGEONS) TUNING[d.id] = TUNING[d.id] || { hp: 1, bossHp: 1, atk: 1 };

for (let it = 0; it < ITERS; it++) {
  // party snapshots from a campaign run with current tuning
  const snaps = {};
  for (const seed of SEEDS) {
    const c = campaign('average', seed, false, snaps);
  }
  const lines = [];
  for (const d of DUNGEONS) {
    const party = snaps[d.id];
    if (!party) { lines.push(`${d.id} (no snapshot)`); continue; }
    let wins = 0, nT = 0, nN = 0, bT = 0, bN = 0, hp = 0, mh = 0;
    for (let r = 0; r < RUNS; r++) {
      const res = runBattle(party[r % party.length], d, 'average', 5000 + r * 7 + it * 1000);
      if (res.win) { wins++; hp += res.hpLeft; mh += res.minHp; }
      res.floorTurns.forEach((t, fi) => {
        const isBoss = d.floors[fi].some((m) => MONSTERS[m].boss);
        const complete = fi < res.floorTurns.length - 1 || res.win;
        if (!complete) return;
        if (isBoss) { bT += t; bN++; } else { nT += t; nN++; }
      });
    }
    const T = targets(d), tu = TUNING[d.id];
    const win = wins / RUNS, nAvg = nN ? nT / nN : 0, bAvg = bN ? bT / bN : 0;
    if (nAvg) tu.hp *= Math.pow(T.normal / nAvg, EXP);
    if (T.boss && bAvg) tu.bossHp *= Math.pow(T.boss / bAvg, EXP);
    else if (T.boss && !bN) tu.bossHp *= 0.85; // never reached the boss
    const hpL = wins ? hp / wins : 0, minH = wins ? mh / wins : 0;
    // win-rate drives ATK; when saturated, the lowest HP reached tells us how tense it was
    let g = 1.2 * (win - T.win);
    if (win >= 0.95 && wins) g += 0.9 * (minH - T.minHp);
    tu.atk *= Math.exp(Math.max(-CL, Math.min(CL, g)));
    for (const k of ['hp', 'bossHp', 'atk']) tu[k] = Math.round(Math.min(8, Math.max(0.15, tu[k])) * 1000) / 1000;
    lines.push(`${d.id.padEnd(16)} win ${(win * 100).toFixed(0).padStart(3)}% (t ${(T.win * 100) | 0})  floorT ${nAvg.toFixed(1)}/${T.normal}  bossT ${bAvg.toFixed(1)}/${T.boss}  minHp ${(wins ? mh / wins : 0).toFixed(2)}/${T.minHp}  -> hp ${tu.hp} boss ${tu.bossHp} atk ${tu.atk}`);
  }
  console.log(`── iteration ${it + 1}`);
  console.log(lines.join('\n'));
  fs.writeFileSync(new URL('../src/data/tuning.js', import.meta.url), `// Per-dungeon stat multipliers written by sim/calibrate.mjs. Do not hand-edit casually.\nexport const TUNING = ${JSON.stringify(TUNING, null, 1)};\n`);
}
