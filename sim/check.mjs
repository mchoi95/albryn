// Quick check of one dungeon: win rate of the suggested team on arrival, across several campaign rosters.
// usage: node sim/check.mjs <dungeonId> [runs] [seeds...]
import { DUNGEON_BY_ID } from '../src/data/dungeons.js';
import { MONSTERS } from '../src/data/monsters.js';
import { partyEntries } from '../src/core/progression.js';
import { suggestParty } from '../src/core/autoparty.js';
import { campaign, runBattle } from './balance.mjs';
const [id, runs = 40, ...seeds] = process.argv.slice(2);
const d = DUNGEON_BY_ID[id];
let w = 0, n = 0, bt = 0, bn = 0, mh = 0;
for (const seed of (seeds.length ? seeds : [31, 32, 33, 11, 12, 13]).map(Number)) {
  const ss = {}; campaign('average', seed, false, null, ss);
  const save = ss[id]; if (!save) continue;
  const party = partyEntries(save, suggestParty(save, d));
  for (let r = 0; r < +runs; r++) {
    const res = runBattle(party, d, 'average', 777 + r * 31);
    n++; if (res.win) { w++; mh += res.minHp; }
    const bi = d.floors.findIndex((f) => f.some((m) => MONSTERS[m].boss));
    if (res.floorTurns[bi] !== undefined && (res.win || res.floorTurns.length - 1 > bi)) { bt += res.floorTurns[bi]; bn++; }
  }
}
console.log(id, 'win', Math.round((w / n) * 100) + '%', 'bossTurns', (bt / Math.max(1, bn)).toFixed(1), 'minHp', (mh / Math.max(1, w)).toFixed(2), 'n', n);
