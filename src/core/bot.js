// AI players used by the balance simulator (and the in-browser autoplay test).
// A bot plans one drag path with a beam search, limited by how far a human finger
// can travel in the move timer. Skill profiles model novice / average / expert players.
import { N, COLS, ROWS, GRACE, BLIGHT, GLOAM, EMPTY, dragNeighbors, swap, resolveBoard, findMatches } from './board.js';
import { elementMult } from '../data/elements.js';

// aim: [[combos, weight], ...] — a person settles for a number of matches they can see and
// stops dragging once they have set it up; the bot samples that intention each turn.
// smartTarget: picks the boss / weakest foe; otherwise hits whatever is first in line.
export const PROFILES = {
  // The player this game is balanced for: 3–4 combos a turn, slow finger, sloppy with skills.
  beginner: { beam: 6, speed: 1.5, noise: 0.35, react: 1.2, skillSense: 0.35, skillRandom: 0.25, aim: [[2, 0.13], [3, 0.7], [4, 0.17]], smartTarget: false },
  // A player a few hours in: 4–5 combos.
  learner: { beam: 8, speed: 2.0, noise: 0.25, react: 0.9, skillSense: 0.7, skillRandom: 0.1, aim: [[3, 0.2], [4, 0.45], [5, 0.3], [6, 0.05]], smartTarget: true },
  novice: { beam: 2, speed: 1.6, noise: 0.6, react: 1.0, skillSense: 0.5 },
  average: { beam: 5, speed: 2.3, noise: 0.3, react: 0.7, skillSense: 0.85 },
  expert: { beam: 30, speed: 3.8, noise: 0.05, react: 0.35, skillSense: 1 },
};

function evalBoard(b, ctx) {
  const tmp = Int8Array.from(b);
  const { groups } = resolveBoard(tmp, null, undefined, false);
  let combos = 0;
  for (const g of groups) if (g.kind !== BLIGHT) combos++;
  if (!combos) return { score: 0, combos: 0 };
  const cm = 1 + 0.25 * (combos - 1);
  let dmg = 0, heal = 0;
  const colors = new Set();
  const byKind = new Array(7).fill(0);
  for (const g of groups) {
    if (g.kind === BLIGHT) continue;
    byKind[g.kind]++;
    const sz = 1 + 0.25 * (g.count - 3);
    if (g.kind === GRACE) heal += ctx.rcv * sz;
    else { colors.add(g.kind); dmg += ctx.kindVal[g.kind] * sz * (g.count >= 5 ? ctx.aoeBonus : 1); }
  }
  let lead = 1;
  for (const c of ctx.leaderAtk || []) {
    if (c.t === 'combo' && combos >= c.min) lead *= Math.min(c.max, c.base + c.step * (combos - c.min));
    else if (c.t === 'colors') lead *= colors.size >= c.n ? c.mult : c.n2 && colors.size >= c.n2 ? c.mult2 : 1;
    else if (c.t === 'groups') lead *= byKind[c.kind] >= c.n ? c.mult : 1;
  }
  dmg *= cm * lead;
  heal *= cm;
  let score = dmg + Math.min(heal, ctx.missing) * ctx.healW + combos * ctx.comboW;
  if (ctx.ward && combos < ctx.ward) score *= 0.05;
  return { score, combos };
}

export function makeContext(battle) {
  const target = battle.pickTarget();
  const kindVal = new Array(7).fill(0);
  for (const h of battle.heroes) {
    if (h.bound) continue;
    const em = target ? elementMult(h.element, target.element) : 1;
    let immune = target && target.elemWard && target.elemWard.elem === h.element;
    kindVal[h.element] += immune ? 0 : h.atk * em * battle.leaderAtk(h, { combos: 0, colors: 0, byKind: new Array(7).fill(0), hpPct: battle.hpNow / battle.maxHp, _static: true });
  }
  const hpPct = battle.hpNow / battle.maxHp;
  const avgAtk = battle.heroes.reduce((s, h) => s + h.atk, 0) / Math.max(1, battle.heroes.length);
  return {
    kindVal,
    rcv: battle.totalRcv,
    missing: battle.maxHp - battle.hpNow,
    healW: hpPct < 0.35 ? 3 : hpPct < 0.6 ? 1.2 : 0.25,
    comboW: avgAtk * 0.6,
    aoeBonus: battle.aliveEnemies().length > 1 ? 1.6 : 1,
    leaderAtk: (battle.leader.atk || []).filter((c) => c.t !== 'elem' && c.t !== 'hpBelow'),
    ward: battle.aliveEnemies().reduce((m, e) => Math.max(m, e.ward ? e.ward.combos : 0), 0),
  };
}

// Returns {path:[cells], combos, score}
export function planMove(battle, profile, rng) {
  const P = PROFILES[profile] || profile;
  const ctx = makeContext(battle);
  let time = battle.moveTime() - P.react;
  if (battle.debuffs.veil > 0) time *= 0.55;
  const maxLen = Math.max(2, Math.floor(time * P.speed));
  const beamW = battle.debuffs.veil > 0 ? Math.max(1, P.beam >> 2) : P.beam;
  const noisy = (s) => s * (1 + (rng() * 2 - 1) * P.noise);

  let best = { score: -1, path: null, combos: 0 };
  const bestBy = P.aim ? new Map() : null;
  // seed: every start cell
  let beam = [];
  for (let s = 0; s < N; s++) {
    if (battle.board[s] === EMPTY) continue;
    beam.push({ b: battle.board, pos: s, prev: -1, path: [s], score: 0 });
  }
  if (beamW < N) { rng.shuffle(beam); beam = beam.slice(0, Math.max(beamW * 2, 6)); }
  for (let depth = 0; depth < maxLen; depth++) {
    const next = [];
    for (const st of beam) {
      for (const nb of dragNeighbors(st.pos)) {
        if (nb === st.prev) continue;
        const b = Int8Array.from(st.b);
        swap(b, st.pos, nb);
        const r = evalBoard(b, ctx);
        const sc = noisy(r.score);
        const node = { b, pos: nb, prev: st.pos, path: st.path.concat(nb), score: sc, combos: r.combos };
        next.push(node);
        if (sc > best.score) best = node;
        if (bestBy && r.combos) {
          const o = bestBy.get(r.combos);
          // shortest: the coach wants the simplest drag that makes the matches (and no doubling back)
          if (P.shortest) { if (!st.path.includes(nb) && (!o || node.path.length < o.path.length || (node.path.length === o.path.length && sc > o.score))) bestBy.set(r.combos, node); }
          else if (!o || sc > o.score) bestBy.set(r.combos, node);
        }
      }
    }
    // keep top beamW, plus a few random explorers so the beam does not collapse
    next.sort((a, z) => z.score - a.score);
    beam = next.slice(0, beamW);
    for (let k = 0; k < Math.ceil(beamW / 4) && next.length > beamW; k++) beam.push(next[beamW + rng.int(next.length - beamW)]);
  }
  if (bestBy && bestBy.size) {
    // settle for the intended number of matches (or the most the player could see below it)
    let x = rng() * P.aim.reduce((a, [, w]) => a + w, 0), want = P.aim[0][0];
    for (const [c, w] of P.aim) { x -= w; if (x < 0) { want = c; break; } }
    let pick = null;
    for (let c = want; c >= 1 && !pick; c--) pick = bestBy.get(c);
    if (!pick) pick = bestBy.get(Math.min(...bestBy.keys()));
    best = pick;
  }
  if (!best.path) {
    const s = rng.int(N);
    best = { path: [s, dragNeighbors(s)[0]], score: 0, combos: 0 };
  }
  return best;
}

// Simple, sensible active-skill policy.
export function chooseActives(battle, profile, rng) {
  const P = PROFILES[profile] || profile;
  const uses = [];
  const hpPct = battle.hpNow / battle.maxHp;
  const alive = battle.aliveEnemies();
  const boss = alive.some((e) => e.boss);
  const imminent = alive.some((e) => e.cdLeft <= 1);
  const anyWard = alive.some((e) => e.ward || e.elemWard);
  const anyBound = battle.heroes.some((h) => h.bound > 0);
  const partyEls = new Set(battle.heroes.map((h) => h.element));
  battle.heroes.forEach((h, i) => {
    if (!battle.canUseActive(i)) return;
    if (rng() > P.skillSense) return;
    let use = false;
    for (const fx of h.active.fx) {
      if (fx.t === 'heal' && hpPct < 0.5) use = true;
      if (fx.t === 'unbind' && anyBound) use = true;
      if (fx.t === 'shield' && imminent && (boss || hpPct < 0.6)) use = true;
      if (fx.t === 'delay' && imminent && (boss || hpPct < 0.5)) use = true;
      if (fx.t === 'breakWard' && anyWard) use = true;
      if (fx.t === 'nuke' || fx.t === 'gravity') use = use || boss || alive.length >= 2 || alive.some((e) => e.hp > e.maxHp * 0.5 && e.maxHp > 3 * battle.maxHp);
      if (fx.t === 'boost' || fx.t === 'time') use = use || boss;
      if (fx.t === 'convert') {
        let n = 0;
        for (let c = 0; c < N; c++) if (fx.from.includes(battle.board[c])) n++;
        if ((partyEls.has(fx.to) || fx.to === GRACE) && n >= 5) use = true;
        if (fx.from.includes(BLIGHT) && n >= 3) use = true;
      }
      if (fx.t === 'board' || fx.t === 'shuffle') use = use || boss || battle.board.filter((k) => k === BLIGHT).length >= 4;
    }
    if (!use && P.skillRandom && rng() < P.skillRandom) use = true;
    if (use) uses.push(i);
  });
  return uses;
}

// Apply a drag path to a board in place.
export function applyPath(board, path) {
  for (let i = 1; i < path.length; i++) swap(board, path[i - 1], path[i]);
}
