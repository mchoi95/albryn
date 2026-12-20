// Headless balance simulator. Plays whole campaigns and per-dungeon sweeps with bot players.
// usage: node sim/balance.mjs [campaign|sweep|party] [profile] [runs]
import { makeRng } from '../src/core/rng.js';
import { Battle } from '../src/core/combat.js';
import { resolveBoard, findMatches } from '../src/core/board.js';
import { planMove, chooseActives, applyPath } from '../src/core/bot.js';
import { DUNGEONS } from '../src/data/dungeons.js';
import { HERO_BY_ID } from '../src/data/heroes.js';
import { newSave, grantRewards, partyEntries, canEvolve, evolve, readTome, summon, isUnlocked } from '../src/core/progression.js';
import { suggestParty } from '../src/core/autoparty.js';

export function runBattle(party, dungeon, profile, seed, opts = {}) {
  const rng = makeRng(seed);
  const b = new Battle({ party, dungeon, rng });
  b.startFloor();
  let guard = 0;
  const floorTurns = [];
  let ft = 0;
  while (!b.over && guard++ < 300) {
    if (b.aliveEnemies().length === 0) { floorTurns.push(ft); ft = 0; b.startFloor(); if (b.over) break; continue; }
    // target the boss / lowest-HP enemy like a person would
    const alive = b.aliveEnemies();
    const boss = alive.find((e) => e.boss);
    b.target = boss ? boss.idx : alive.reduce((a, z) => (z.hp < a.hp ? z : a)).idx;
    for (const i of chooseActives(b, profile, rng)) { b.useActive(i); if (b.over) break; }
    if (b.over || b.aliveEnemies().length === 0) continue;
    const plan = planMove(b, profile, rng);
    applyPath(b.board, plan.path);
    const { groups } = resolveBoard(b.board, rng, b.weights, true);
    b.playerAttack(groups);
    ft++;
    if (b.over) break;
    if (b.aliveEnemies().length === 0) continue;
    b.enemyPhase();
  }
  floorTurns.push(ft);
  const c = b.stats.combos;
  return {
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
