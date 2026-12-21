// Tunes per-dungeon HP/ATK multipliers around the player the game is balanced for: a beginner
// who makes 3–4 combos a turn ('beginner' bot), arriving at each dungeon with exactly the heroes
// and levels earned by winning every earlier dungeon once (no grinding).
// Stages 1–5 use the least-prepared roster ('naive': no Chapel, no tomes, default party); later
// stages assume the player uses the Chapel, tomes and the Abbey's counsel ('engaged').
// usage: node sim/calibrate.mjs [iterations] [runs]   (DAMP=1 for small final steps)
import fs from 'fs';
import { DUNGEONS } from '../src/data/dungeons.js';
import { TUNING } from '../src/data/tuning.js';
import { MONSTERS } from '../src/data/monsters.js';
import { partyEntries } from '../src/core/progression.js';
import { runBattle, arrivalSaves } from './balance.mjs';

const ITERS = +(process.argv[2] || 5);
const RUNS = +(process.argv[3] || 48);
const DAMP = !!process.env.DAMP;
const EXP = DAMP ? 0.4 : 0.65, CL = DAMP ? 0.2 : 0.45;
const ONLY = process.env.ONLY ? process.env.ONLY.split(',') : null;

// dmg = target average enemy turn as a share of the company's max HP (stages 1–5: damage is the
// main lever — low, steady blows; the hit/round caps in combat.FAIR are only a safety net).
// First-attempt win target and fight lengths (player turns), by stage — all for the 3–4 combo beginner.
// From stage 6 the beginner is a sensible one (summons, evolves, reads tomes, takes the Abbey's suggested
// team); the curve declines smoothly to a final boss that is hard but beatable on a first attempt.
// dmgMax = ceiling on the typical enemy turn, rising gradually (blows grow, never spike).
export const TARGETS = {
  mossgate:        { win: 0.995, dmg: 0.09, normal: 1.6, boss: 0, minHp: 0.72, mode: 'naive' },
  wodewose:        { win: 0.99, dmg: 0.11, normal: 1.9, boss: 0, minHp: 0.62, mode: 'naive' },
  briar_cathedral: { win: 0.93, dmg: 0.13, normal: 2.0, boss: 7, minHp: 0.5, mode: 'naive' },
  gullwrack:       { win: 0.97, dmg: 0.12, normal: 2.0, boss: 0, minHp: 0.58, mode: 'naive' },
  sunken_cloister: { win: 0.95, dmg: 0.13, normal: 2.1, boss: 0, minHp: 0.52, mode: 'naive' },
  drowned_abbey:   { win: 0.97, dmgMax: 0.2, normal: 2.2, boss: 8, minHp: 0.4, mode: 'engaged' },
  ashfall:         { win: 0.97, dmgMax: 0.2, normal: 2.2, boss: 0, minHp: 0.45, mode: 'engaged' },
  bellows:         { win: 0.96, dmgMax: 0.24, normal: 2.3, boss: 0, minHp: 0.42, mode: 'engaged' },
  great_forge:     { win: 0.95, dmgMax: 0.26, normal: 2.3, boss: 9, minHp: 0.35, mode: 'engaged' },
  pilgrim_stair:   { win: 0.92, dmgMax: 0.26, normal: 2.3, boss: 0, minHp: 0.35, mode: 'engaged' },
  gilded_saints:   { win: 0.89, dmgMax: 0.27, normal: 2.4, boss: 0, minHp: 0.32, mode: 'engaged' },
  belfry:          { win: 0.85, dmgMax: 0.28, normal: 2.4, boss: 10, minHp: 0.26, mode: 'engaged' },
  wightmere:       { win: 0.82, dmgMax: 0.29, normal: 2.4, boss: 0, minHp: 0.28, mode: 'engaged' },
  mothwood:        { win: 0.78, dmgMax: 0.3, normal: 2.5, boss: 0, minHp: 0.26, mode: 'engaged' },
  ashen_barrow:    { win: 0.7, dmgMax: 0.32, normal: 2.5, boss: 10, minHp: 0.2, mode: 'engaged' },
  chainway:        { win: 0.68, dmgMax: 0.35, normal: 2.5, boss: 0, minHp: 0.22, mode: 'engaged' },
  five_saints:     { win: 0.58, dmgMax: 0.34, normal: 2.5, boss: 5, minHp: 0.18, mode: 'engaged' },
  eclipse_throne:  { win: 0.42, dmgMax: 0.34, normal: 2.5, boss: 11, minHp: 0.15, mode: 'engaged' },
};

if (import.meta.url.endsWith(process.argv[1]?.split('/').pop())) {
  for (const d of DUNGEONS) TUNING[d.id] = TUNING[d.id] || { hp: 1, bossHp: 1, atk: 1 };
  const SAVES = { naive: [1, 2, 3].map((s) => arrivalSaves('naive', s)), engaged: [1, 2, 3].map((s) => arrivalSaves('engaged', s)) };
  for (let it = 0; it < ITERS; it++) {
    const lines = [];
    for (const d of DUNGEONS) {
      if (ONLY && !ONLY.includes(d.id)) continue;
      const T = TARGETS[d.id], tu = TUNING[d.id];
      let wins = 0, nT = 0, nN = 0, bT = 0, bN = 0, mh = 0, dr = 0, drn = 0;
      const runs = T.mode === 'naive' ? RUNS * 2 : RUNS;
      for (let r = 0; r < runs; r++) {
        const sv = SAVES[T.mode][r % 3][d.id];
        const res = runBattle(partyEntries(sv), d, T.prof || 'beginner', 5000 + r * 7 + it * 1000);
        if (res.win) { wins++; mh += res.minHp; }
        if (res.dmgRound) { dr += res.dmgRound; drn++; }
        res.floorTurns.forEach((t, fi) => {
          const isBoss = d.floors[fi].some((m) => MONSTERS[m].boss);
          const complete = fi < res.floorTurns.length - 1 || res.win;
          if (!complete) return;
          if (isBoss) { bT += t; bN++; } else { nT += t; nN++; }
        });
      }
      const win = wins / runs, nAvg = nN ? nT / nN : 0, bAvg = bN ? bT / bN : 0, minH = wins ? mh / wins : 0;
      const L = tu.len || 1; // fight-length factor (persisted in TUNING when blows sit at their ceiling)
      if (nAvg) tu.hp *= Math.pow(T.normal * L / nAvg, EXP);
      if (T.boss && bAvg) tu.bossHp *= Math.pow(T.boss * L / bAvg, EXP);
      else if (T.boss && !bN) tu.bossHp *= 0.65; // never beaten the boss: cut hard
      const dmgNow = drn ? dr / drn : 0;
      if (T.dmg && dmgNow) {
        // damage-led: hold the typical enemy turn at the target; only soften further if wins fall short
        let f = Math.pow(T.dmg / dmgNow, 0.85);
        if (win < T.win) f = Math.min(f, Math.exp(1.4 * (win - T.win)));
        tu.atk *= Math.max(Math.exp(-CL), Math.min(Math.exp(CL), f));
      } else {
        let g = 1.4 * (win - T.win);
        if (win >= T.win && wins) g += 0.8 * (minH - T.minHp); // only toughen once the win target holds
        let f = Math.exp(Math.max(-CL, Math.min(CL, g)));
        // later stages: blows grow gradually — never past this stage's ceiling (share of HP per enemy turn)
        let ceil = false;
        if (T.dmgMax && dmgNow && f > Math.pow(T.dmgMax / dmgNow, 0.85)) { f = Math.pow(T.dmgMax / dmgNow, 0.85); ceil = true; }
        tu.atk *= Math.max(Math.exp(-CL), f);
        // blows are at their ceiling (or atk at its floor) yet wins are off target: lengthen/shorten the fights instead
        if ((ceil && win > T.win + 0.03) || (win < T.win - 0.03 && (tu.atk <= 0.06 || (tu.len || 1) > 1))) {
          const k = Math.exp(Math.max(-0.2, Math.min(0.15, 1.2 * (win - T.win))));
          tu.len = Math.round(Math.min(1.45, Math.max(0.6, (tu.len || 1) * k)) * 1000) / 1000;
        }
      }
      for (const k of ['hp', 'bossHp', 'atk']) tu[k] = Math.round(Math.min(k === 'atk' ? 1.5 : 8, Math.max(k === 'atk' ? 0.05 : 0.03, tu[k])) * 1000) / 1000;
      lines.push(`${d.id.padEnd(16)} win ${(win * 100).toFixed(0).padStart(3)}% (t ${Math.round(T.win * 100)})  floorT ${nAvg.toFixed(1)}/${(T.normal * (tu.len || 1)).toFixed(1)}  bossT ${bAvg.toFixed(1)}/${(T.boss * (tu.len || 1)).toFixed(1)}  minHp ${minH.toFixed(2)}/${T.minHp}  dmg/turn ${(dmgNow * 100).toFixed(0)}%${T.dmg ? '/' + Math.round(T.dmg * 100) + '%' : T.dmgMax ? ' (max ' + Math.round(T.dmgMax * 100) + '%)' : ''}  -> hp ${tu.hp} boss ${tu.bossHp} atk ${tu.atk}`);
    }
    console.log(`── iteration ${it + 1}`);
    console.log(lines.join('\n'));
    fs.writeFileSync(new URL('../src/data/tuning.js', import.meta.url), `// Per-dungeon stat multipliers written by sim/calibrate.mjs (balanced for a 3–4 combo beginner; see BALANCE.md).\nexport const TUNING = ${JSON.stringify(TUNING, null, 1)};\n`);
  }
}
