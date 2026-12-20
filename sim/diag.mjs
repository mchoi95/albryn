import { campaign, runBattle } from './balance.mjs';
import { DUNGEONS } from '../src/data/dungeons.js';
import { Battle, scaleMonster } from '../src/core/combat.js';
import { MONSTERS } from '../src/data/monsters.js';
import { makeRng } from '../src/core/rng.js';
const snaps = {};
campaign('average', 11, false, snaps);
for (const d of DUNGEONS) {
  const p = snaps[d.id]?.[0]; if (!p) continue;
  const b = new Battle({ party: p, dungeon: d, rng: makeRng(1) });
  const atk = b.heroes.reduce((s, h) => s + h.atk, 0);
  const m = MONSTERS[d.floors[0][0]];
  const s = scaleMonster(m, d.tier, { dungeon: d.id });
  console.log(d.id.padEnd(16), 'lv', p.map(x => (x.evolved ? '+' : '') + x.lv).join(','), 'sumATK', atk, 'maxHP', b.maxHp, 'RCV', b.totalRcv, '| first mob', m.name, 'hp', s.hp, 'atk', s.atk, 'def', s.def, '| leader', b.leader.name);
}
