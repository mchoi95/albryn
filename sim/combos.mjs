// Measured combos/turn per bot profile over real battles (first five stages, naive arrival rosters).
// usage: node sim/combos.mjs [profiles...]
import { DUNGEONS } from '../src/data/dungeons.js';
import { partyEntries } from '../src/core/progression.js';
import { runBattle, arrivalSaves } from './balance.mjs';
export function comboStats(prof, runs = 40) {
  const saves = [1, 2].map((s) => arrivalSaves('naive', s));
  const hist = {}; let n = 0, sum = 0;
  for (const d of DUNGEONS.slice(0, 5)) for (let r = 0; r < runs; r++) {
    const out = runBattle(partyEntries(saves[r % 2][d.id]), d, prof, 900 + r * 17);
    for (const c of out.combos) { const k = Math.min(c, 7); hist[k] = (hist[k] || 0) + 1; n++; sum += c; }
  }
  return { avg: sum / n, n, dist: Object.fromEntries(Object.entries(hist).map(([k, v]) => [k, v / n])) };
}
if (import.meta.url.endsWith(process.argv[1]?.split('/').pop())) {
  for (const p of (process.argv.slice(2).length ? process.argv.slice(2) : ['beginner', 'learner', 'novice', 'average', 'expert'])) {
    const s = comboStats(p);
    console.log(p.padEnd(9), 'avg', s.avg.toFixed(2), 'turns', s.n, Object.entries(s.dist).map(([k, v]) => `${k}${k === '7' ? '+' : ''}:${(v * 100).toFixed(0)}%`).join(' '));
  }
}
