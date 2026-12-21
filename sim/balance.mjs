// Headless balance simulator. Plays whole campaigns and per-dungeon sweeps with bot players.
// usage: node sim/balance.mjs [campaign|sweep|party] [profile] [runs]
import { makeRng } from '../src/core/rng.js';
import { Battle } from '../src/core/combat.js';
import { resolveBoard, findMatches } from '../src/core/board.js';
import { planMove, chooseActives, applyPath, PROFILES } from '../src/core/bot.js';
import { DUNGEONS } from '../src/data/dungeons.js';
import { HERO_BY_ID } from '../src/data/heroes.js';
import { newSave, grantRewards, partyEntries, canEvolve, evolve, readTome, summon, isUnlocked } from '../src/core/progression.js';
import { suggestParty } from '../src/core/autoparty.js';

export function runBattle(party, dungeon, profile, seed, opts = {}) {
  const rng = makeRng(seed);
  const b = new Battle({ party, dungeon, rng });
  b.startFloor();
  b._dud = 0;
  let guard = 0;
  const floorTurns = [];
  let ft = 0;
  while (!b.over && guard++ < 300) {
    if (b.aliveEnemies().length === 0) { floorTurns.push(ft); ft = 0; b.startFloor(); if (b.over) break; continue; }
    // target the boss / lowest-HP enemy like a person would (beginners just hit whatever is first)
    const alive = b.aliveEnemies();
    const boss = alive.find((e) => e.boss);
    const P = PROFILES[profile] || {};
    if (P.smartTarget !== false) b.target = boss ? boss.idx : alive.reduce((a, z) => (z.hp < a.hp ? z : a)).idx;
    b.ensurePlayable();
    for (const i of chooseActives(b, profile, rng)) { b.useActive(i); if (b.over) break; }
    if (b.over || b.aliveEnemies().length === 0) continue;
    const plan = planMove(b, profile, rng);
    applyPath(b.board, plan.path);
    const { groups } = resolveBoard(b.board, rng, b.skyWeights(), true);
    // as in the game, a drag that makes no match costs nothing: the player simply tries again
    if (!groups.length) { if (++b._dud > 3) { b._dud = 0; } else continue; }
    b.playerAttack(groups);
    ft++;
    if (b.over) break;
    if (b.aliveEnemies().length === 0) continue;
    b.enemyPhase();
  }
  floorTurns.push(ft);
  const c = b.stats.combos;
  return {
    steadfast: b.stats.steadfast, combos: c,
    dmgRound: b.stats.rounds ? b.stats.dmgTaken / b.maxHp / b.stats.rounds : 0, maxHit: b.stats.maxHit, maxHitU: b.stats.maxHitU || 0, maxRound: b.stats.maxRound,
    win: b.over === 'win', floor: b.floor, minHp: b.stats.minHp, turns: b.stats.turns, hpLeft: b.hpNow / b.maxHp,
    avgCombo: c.reduce((a, z) => a + z, 0) / Math.max(1, c.length), maxCombo: b.stats.maxCombo, floorTurns,
  };
}

function prep(save, rng) {
  // spend resources the way an engaged player would
  for (let k = 0; k < 4; k++) if (save.items.sigil >= 5) summon(save, rng);
  for (const id of Object.keys(save.heroes)) if (canEvolve(save, id)) evolve(save, id);
}

function useTomes(save) {
  while (save.items.tome > 0) {
    const ids = save.party.filter((id) => save.heroes[id]);
    ids.sort((a, b) => save.heroes[a].lv - save.heroes[b].lv);
    readTome(save, ids[0]);
  }
}

export function campaign(profile, seed, log = false, snaps = null, saveSnaps = null) {
  const rng = makeRng(seed);
  const save = newSave();
  const report = [];
  let battles = 0;
  for (let di = 0; di < DUNGEONS.length; di++) {
    const d = DUNGEONS[di];
    let attempts = 0, grind = 0, won = false;
    while (!won && attempts < 40) {
      prep(save, rng);
      save.party = suggestParty(save, d);
      useTomes(save);
      const party = partyEntries(save);
      if (snaps && attempts === 0) (snaps[d.id] = snaps[d.id] || []).push(JSON.parse(JSON.stringify(party)));
      if (saveSnaps && attempts === 0 && !saveSnaps[d.id]) saveSnaps[d.id] = JSON.parse(JSON.stringify(save));
      const r = runBattle(party, d, profile, (rng() * 2 ** 32) >>> 0);
      battles++;
      attempts++;
      if (r.win) {
        won = true;
        const rew = grantRewards(save, d, rng);
        report.push({ d: d.id, attempts, grind, turns: r.turns, hp: r.hpLeft.toFixed(2), avgCombo: r.avgCombo.toFixed(1), party: party.map((p) => `${p.id}${p.evolved ? '+' : ''}${p.lv}`).join(' ') });
      } else {
        // grind: replay the best previous dungeon twice (or this one isn't winnable yet)
        for (let g = 0; g < 2 && di > 0; g++) {
          const prev = DUNGEONS[Math.max(0, di - 1 - (g % 2))];
          prep(save, rng);
          save.party = suggestParty(save, prev);
          useTomes(save);
          const rr = runBattle(partyEntries(save), prev, profile, (rng() * 2 ** 32) >>> 0);
          battles++;
          grind++;
          if (rr.win) grantRewards(save, prev, rng);
        }
      }
    }
    if (!won) { report.push({ d: d.id, attempts, grind, stuck: true }); break; }
  }
  return { report, battles, save };
}

// The roster a player has on first reaching each dungeon, having won every earlier dungeon once.
// mode 'naive': never visits the Chapel, never reads tomes, keeps the default party (recruits
// auto-join) — the least-prepared beginner. mode 'engaged': summons, evolves, reads tomes and
// takes the Abbey's counsel for the party.
export function arrivalSaves(mode, seed = 1) {
  const rng = makeRng(seed);
  const save = newSave();
  const out = {};
  for (const d of DUNGEONS) {
    if (mode === 'engaged') { prep(save, rng); useTomes(save); save.party = suggestParty(save, d); }
    out[d.id] = JSON.parse(JSON.stringify(save));
    grantRewards(save, d, rng);
  }
  return out;
}

// First-attempt win rate at each dungeon for a profile with arrival saves.
export function firstAttempt(profile, mode, runs, seeds = [1, 2, 3], ids = DUNGEONS.map((d) => d.id)) {
  const res = {};
  const saves = seeds.map((s) => arrivalSaves(mode, s));
  for (const id of ids) {
    const d = DUNGEONS.find((x) => x.id === id);
    let w = 0, n = 0, turns = 0, minHp = 0, combos = 0, cn = 0, stead = 0, dr = 0, drn = 0, mh = 0, mr = 0;
    for (let r = 0; r < runs; r++) {
      const sv = saves[r % saves.length][id];
      const out = runBattle(partyEntries(sv), d, profile, 7000 + r * 31);
      n++; if (out.win) { w++; turns += out.turns; minHp += out.minHp; }
      combos += out.combos.reduce((a, z) => a + z, 0); cn += out.combos.length; stead += out.steadfast ? 1 : 0;
      if (out.dmgRound) { dr += out.dmgRound; drn++; } mh = Math.max(mh, out.maxHit); mr = Math.max(mr, out.maxRound);
    }
    res[id] = { win: w / n, turns: w ? turns / w : 0, minHp: w ? minHp / w : 0, combo: combos / Math.max(1, cn), stead: stead / n, dmgRound: drn ? dr / drn : 0, maxHit: mh, maxRound: mr };
  }
  return res;
}

// Win rate for each dungeon given the party a campaign player would have at that point.
export function sweep(profile, runs, seed = 7) {
  const base = campaign('average', seed);
  return base;
}

const mode = import.meta.url.endsWith(process.argv[1]?.split('/').pop()) ? process.argv[2] || 'campaign' : null;
const profile = process.argv[3] || 'average';
const runs = +(process.argv[4] || 3);
if (mode === 'campaign') {
  const all = [];
  let total = 0;
  for (let r = 0; r < runs; r++) {
    const c = campaign(profile, 1000 + r);
    total += c.battles;
    all.push(c.report);
  }
  console.log(`profile=${profile} runs=${runs} battles=${total}`);
  for (let i = 0; i < DUNGEONS.length; i++) {
    const rows = all.map((rep) => rep[i]).filter(Boolean);
    if (!rows.length) continue;
    const att = rows.map((r) => r.attempts);
    const stuck = rows.filter((r) => r.stuck).length;
    console.log(
      DUNGEONS[i].id.padEnd(16),
      'attempts', (att.reduce((a, z) => a + z, 0) / att.length).toFixed(1).padStart(5),
      'max', String(Math.max(...att)).padStart(3),
      'turns', (rows.filter((r) => r.turns).reduce((a, r) => a + r.turns, 0) / Math.max(1, rows.filter((r) => r.turns).length)).toFixed(1).padStart(5),
      'hp', rows[0].hp ?? '-', 'combo', rows[0].avgCombo ?? '-', stuck ? `STUCK×${stuck}` : '', '|', rows[0].party || ''
    );
  }
}
