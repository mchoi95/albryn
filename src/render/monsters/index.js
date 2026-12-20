// Archetype registry: template -> rig definition -> baked rig.
import { bakeRig } from './core.js';
import { beast } from './beasts.js';
import { plant, toad, crab, jelly, wisp, golem, spider, bat, owl } from './creatures.js';

import { humanoid, imp, knight, wraith, abbess, treant } from './figures.js';
import { serpent, dragon, griffin, seraph, moth, mothqueen, wyrm } from './dragons.js';

export const ARCHETYPES = { beast, plant, toad, crab, jelly, wisp, golem, spider, bat, owl, humanoid, imp, knight, wraith, abbess, treant, serpent, dragon, griffin, seraph, moth, mothqueen, wyrm };

const cache = new Map();
export function monsterRig(tpl, bakeScale) {
  const key = tpl.id + ':' + bakeScale.toFixed(2);
  if (cache.has(key)) return cache.get(key);
  const build = ARCHETYPES[tpl.art.arch] || ARCHETYPES.beast;
  const rig = bakeRig(build(tpl), bakeScale);
  cache.set(key, rig);
  return rig;
}
export { drawRig, rigSnapshot } from './core.js';
