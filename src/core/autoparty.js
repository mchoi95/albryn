// Party-picking heuristic, used by the simulator and offered in-game as "Suggest a party".
import { HERO_BY_ID, heroStats } from '../data/heroes.js';
import { MONSTERS } from '../data/monsters.js';
import { elementMult } from '../data/elements.js';
import { guardMult } from './combat.js';

function enemyProfile(dungeon) {
  // weight each enemy element by HP share; bosses dominate
  const w = new Array(5).fill(0);
  for (const floor of dungeon.floors) for (const id of floor) {
    const m = MONSTERS[id];
    if (m.phases) for (const p of m.phases) w[p.element] += m.hp / m.phases.length;
    else w[m.element] += m.hp * (m.boss ? 1.5 : 1);
  }
  const tot = w.reduce((a, b) => a + b, 0) || 1;
  const prof = w.map((x) => x / tot);
  // foes that ward themselves against one element (e.g. a boss immune to Gloam) blunt that counter
  prof.warded = new Array(5).fill(0);
  for (const floor of dungeon.floors) for (const id of floor) {
    const m = MONSTERS[id], ai = m.ai || {};
    const acts = [ai.preempt, ...(ai.cycle || []), ...(ai.triggers || []).map((t) => t.act)].filter(Boolean);
    for (const a of acts) if (a.t === 'elemWard') prof.warded[a.elem] = Math.max(prof.warded[a.elem], (m.hp * (m.boss ? 1.5 : 1)) / tot);
  }
  return prof;
}

function adv(el, prof) {
  let s = 0;
  for (let d = 0; d < 5; d++) s += prof[d] * elementMult(el, d);
  return s;
}

function leaderMult(L, h, team) {
  let m = 1;
  const distinct = new Set(team.map((x) => x.def.element)).size;
  for (const c of L.atk || []) {
    const applies = !c.elems || c.elems === 'all' || c.elems.includes(h.def.element);
    if (!applies) continue;
    if (c.t === 'elem') m *= c.mult;
    else if (c.t === 'combo') m *= 1 + (Math.min(c.max, c.base + c.step) - 1) * 0.55;
    else if (c.t === 'colors') m *= distinct >= c.n ? 1 + (c.mult - 1) * 0.55 : c.n2 && distinct >= c.n2 ? 1 + (c.mult2 - 1) * 0.45 : 1;
    else if (c.t === 'hpBelow') m *= c.elseMult || 1;
    else if (c.t === 'groups') {
      const same = team.filter((x) => x.def.element === c.kind).length;
      m *= same >= 3 ? 1 + (c.mult - 1) * 0.5 : c.elseMult || 1;
    }
  }
  return m;
}

function teamScore(team, prof) {
  if (!team.length) return 0;
  const lead = team[0];
  const L = lead.e.evolved ? lead.def.evoLeader : lead.def.leader;
  let atk = 0, hp = 0, rcv = 0;
  const els = new Array(5).fill(0);
  for (const h of team) {
    const st = heroStats(h.def, h.e.lv, h.e.evolved);
    atk += st.atk * leaderMult(L, h, team) * adv(h.def.element, prof) * (1 - 0.6 * Math.min(1, prof.warded ? prof.warded[h.def.element] : 0));
    let hm = 1;
    if (L.hp && (L.hp.elems === 'all' || L.hp.elems.includes(h.def.element))) hm = L.hp.mult;
    hp += st.hp * hm;
    rcv += st.rcv * (L.rcv || 1);
    els[h.def.element]++;
  }
  // a party that only matches one or two colours wastes most of the board
  const coverage = els.filter((x) => x > 0).length;
  const stacking = Math.max(...els);
  const boardUse = 0.55 + 0.1 * coverage + 0.06 * stacking;
  let s = atk * boardUse + hp * 0.25 + rcv * 0.9;
  // elemental guard: foes bite harder into heroes of the element they beat (see combat FAIR.elemDef)
  let inc = 0;
  for (const h of team) for (let d = 0; d < 5; d++) inc += prof[d] * guardMult(d, h.def.element);
  s /= Math.pow(1 + 0.6 * (inc / team.length - 1), 0.8);
  s *= 1 + (L.dr || 0) * 0.8 + (L.time || 0) * 0.08 + (L.regen || 0) * 0.04;
  return s;
}

export function suggestParty(save, dungeon) {
  const prof = enemyProfile(dungeon);
  let pool = Object.keys(save.heroes).map((id) => ({ id, def: HERO_BY_ID[id], e: save.heroes[id] }));
  // never suggest a badly under-levelled hero while enough seasoned ones remain: a fresh summon at
  // level 1 drags the whole company down however well its element suits the road. (Judged on power,
  // not level — an evolved hero at level 1 is already stronger than it was at its old cap.)
  if (pool.length > 5) {
    const pow = (x) => { const st = heroStats(x.def, x.e.lv, x.e.evolved); return st.atk + st.hp * 0.3 + st.rcv * 1.5; };
    const ps = pool.map(pow).sort((a, b) => b - a);
    const ref = ps[4];                                       // the 5th-strongest hero in the roster
    const keep = pool.filter((x) => pow(x) >= ref * 0.72);
    if (keep.length >= 5) pool = keep;
  }
  let best = null, bestScore = -1;
  for (const lead of pool) {
    const team = [lead];
    while (team.length < Math.min(5, pool.length)) {
      let pick = null, ps = -1;
      for (const c of pool) {
        if (team.includes(c)) continue;
        const s = teamScore([...team, c], prof);
        if (s > ps) { ps = s; pick = c; }
      }
      team.push(pick);
    }
    const s = teamScore(team, prof);
    if (s > bestScore) { bestScore = s; best = team; }
  }
  return best.map((x) => x.id);
}

export { enemyProfile };
