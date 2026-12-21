// Archetype registry: template -> rig definition -> baked rig.
import { bakeRig } from './core.js';
import { beast } from './beasts.js';
import { plant, toad, crab, jelly, wisp, golem, spider, bat, owl } from './creatures.js';

import { humanoid, imp, knight, wraith, abbess, treant } from './figures.js';
import { serpent, dragon, griffin, seraph, moth, mothqueen, wyrm } from './dragons.js';
import * as BEASTS from './d_beasts.js';
import * as SERPENTS from './d_serpents.js';
import * as FIGURES from './d_figures.js';
import * as CREATURES from './d_creatures.js';

// New bestiary designs keyed by monster id (fall back to the old archetypes).
const DESIGNS = { ...BEASTS, ...SERPENTS, ...FIGURES, ...CREATURES };

export const ARCHETYPES = { beast, plant, toad, crab, jelly, wisp, golem, spider, bat, owl, humanoid, imp, knight, wraith, abbess, treant, serpent, dragon, griffin, seraph, moth, mothqueen, wyrm };

const cache = new Map();
import { MONSTERS as MONSTER_IDS } from '../../data/monsters.js';
export function monsterRig(tpl, bakeScale) {
  const key = (tpl.id || tpl.name) + ':' + bakeScale.toFixed(2);
  if (cache.has(key)) return cache.get(key);
  const id = tpl.id || Object.keys(MONSTER_IDS).find((k) => MONSTER_IDS[k] === tpl);
  const build = DESIGNS[id] || ARCHETYPES[tpl.art.arch] || ARCHETYPES.beast;
  const rig = bakeRig(build(tpl), bakeScale);
  cache.set(key, rig);
  return rig;
}
export { drawRig, rigSnapshot } from './core.js';
