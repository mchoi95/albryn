// First-attempt win rates per dungeon. usage: node sim/first.mjs <profile> <naive|engaged> [runs] [fromIdx] [toIdx]
import { DUNGEONS } from '../src/data/dungeons.js';
import { firstAttempt } from './balance.mjs';
const [prof = 'beginner', mode = 'naive', runs = 60, from = 0, to = 18] = process.argv.slice(2);
const ids = DUNGEONS.slice(+from, +to).map((d) => d.id);
const r = firstAttempt(prof, mode, +runs, [1, 2, 3], ids);
for (const id of ids) { const x = r[id]; console.log(id.padEnd(16), 'win', (x.win * 100).toFixed(0).padStart(3) + '%', 'turns', x.turns.toFixed(1).padStart(5), 'minHp', x.minHp.toFixed(2), 'combo', x.combo.toFixed(2), 'steadfast', (x.stead * 100).toFixed(0) + '%', '| enemy turn', (x.dmgRound * 100).toFixed(0) + '%', 'worst turn', (x.maxRound * 100).toFixed(0) + '%', 'biggest hit', (x.maxHit * 100).toFixed(0) + '%'); }
