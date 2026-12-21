// Save data and progression rules (pure; persistence lives in the UI layer).
import { HEROES, HERO_BY_ID, BASE_MAX_LV, EVO_MAX_LV, xpToNext, evoCost, SHARD_KEYS } from '../data/heroes.js';
import { DUNGEONS, DUNGEON_BY_ID } from '../data/dungeons.js';
import { MONSTERS } from '../data/monsters.js';

export const SAVE_VERSION = 1;

export function newSave() {
  const s = {
    v: SAVE_VERSION,
    heroes: {},
    party: ['caddoc', 'wren', 'maelis', 'anselm'],
    items: { shard_ember: 0, shard_tide: 0, shard_thorn: 0, shard_radiance: 0, shard_gloam: 0, heart: 0, tome: 0, sigil: 0 },
    cleared: {},
    seen: {},
    summons: 0,
    flags: { prologue: false },
    settings: { music: 0.7, sfx: 0.9, haptics: true },
    stats: { battles: 0, wins: 0, bestCombo: 0 },
  };
  for (const h of HEROES) if (h.starter) s.heroes[h.id] = { lv: 1, xp: 0, evolved: false, skillLv: 0 };
  return s;
}

export function maxLevel(entry) { return entry.evolved ? EVO_MAX_LV : BASE_MAX_LV; }

export function addXp(save, id, amount) {
  const e = save.heroes[id];
  if (!e) return { levels: 0 };
  const start = e.lv;
  e.xp += amount;
  while (e.lv < maxLevel(e) && e.xp >= xpToNext(e.lv)) {
    e.xp -= xpToNext(e.lv);
    e.lv++;
  }
  if (e.lv >= maxLevel(e)) e.xp = 0;
  return { levels: e.lv - start, from: start, to: e.lv };
}

export function isUnlocked(save, dungeon) {
  const i = DUNGEONS.indexOf(dungeon);
  return i === 0 || !!save.cleared[DUNGEONS[i - 1].id];
}

// New companions arrive seasoned: they join near the level of your current band.
export function recruitLevel(save) {
  const lv = Object.values(save.heroes).map((e) => e.lv + (e.evolved ? BASE_MAX_LV : 0));
  if (!lv.length) return 1;
  lv.sort((a, b) => b - a);
  const top = lv.slice(0, 4);
  const avg = top.reduce((a, b) => a + b, 0) / top.length;
  return Math.max(1, Math.min(BASE_MAX_LV, Math.floor(avg * 0.8)));
}

export function recruit(save, id) {
  if (save.heroes[id]) return false;
  save.heroes[id] = { lv: recruitLevel(save), xp: 0, evolved: false, skillLv: 0 };
  // auto-slot into party if there is room
  if (save.party.length < 5) save.party.push(id);
  return true;
}

// Rewards for winning a dungeon. Returns a summary for the victory screen.
export const BENCH_XP = 0.5;

export function grantRewards(save, dungeon, rng) {
  const first = !save.cleared[dungeon.id];
  const R = dungeon.rewards;
  const out = { first, xp: 0, levelUps: [], items: {}, recruit: null };
  const give = (k, n = 1) => { save.items[k] = (save.items[k] || 0) + n; out.items[k] = (out.items[k] || 0) + n; };
  const xp = Math.round(R.xp * (first ? 1 : 0.8));
  out.xp = xp;
  for (const id of save.party) {
    const r = addXp(save, id, xp);
    if (r.levels > 0) out.levelUps.push({ id, ...r });
  }
  // heroes left at the Abbey train while the company is away (half the experience), so following
  // the Abbey's counsel and changing the team for each road never leaves the new faces far behind
  out.benchXp = Math.round(xp * BENCH_XP);
  out.benchUps = [];
  for (const id of Object.keys(save.heroes)) if (!save.party.includes(id)) {
    const r = addXp(save, id, out.benchXp);
    if (r.levels > 0) out.benchUps.push({ id, ...r });
  }
  // shards: first clear gives the listed shards; repeats give each with 60% chance plus one random enemy shard
  for (const s of R.shards || []) if (first || rng() < 0.6) give(s);
  if (!first) {
    const els = dungeon.floors.flat().map((m) => MONSTERS[m].element);
    give(SHARD_KEYS[els[Math.floor(rng() * els.length)]]);
  }
  if (R.hearts && (first || rng() < 0.4)) give('heart', first ? R.hearts : 1);
  if (R.tomes) give('tome', first ? R.tomes : rng() < 0.5 ? 1 : 0);
  give('sigil', first ? R.sigils || 0 : 1);
  if (first && R.recruit && recruit(save, R.recruit)) out.recruit = R.recruit;
  for (const k of Object.keys(out.items)) if (!out.items[k]) delete out.items[k];
  save.cleared[dungeon.id] = (save.cleared[dungeon.id] || 0) + 1;
  save.stats.wins++;
  return out;
}

export function canEvolve(save, id) {
  const e = save.heroes[id];
  if (!e || e.evolved || e.lv < BASE_MAX_LV) return false;
  const cost = evoCost(HERO_BY_ID[id]);
  return Object.entries(cost).every(([k, n]) => (save.items[k] || 0) >= n);
}

export function evolve(save, id) {
  if (!canEvolve(save, id)) return false;
  const cost = evoCost(HERO_BY_ID[id]);
  for (const [k, n] of Object.entries(cost)) save.items[k] -= n;
  const e = save.heroes[id];
  e.evolved = true;
  e.lv = 1;
  e.xp = 0;
  return true;
}

// A tome is worth half of the best dungeon you have cleared, so it stays useful all game.
export function tomeXp(save) {
  let best = 700;
  for (const d of DUNGEONS) if (save.cleared[d.id]) best = Math.max(best, d.rewards.xp);
  return Math.round(best * 0.5);
}

export function readTome(save, id) {
  if (!save.items.tome || !save.heroes[id]) return null;
  save.items.tome--;
  return addXp(save, id, tomeXp(save));
}

export const SUMMON_COST = 5;

// The Chapel's windows light as Wellsprings are restored: the greatest heroes answer only later.
export function summonPool(save) {
  const bosses = ['briar_cathedral', 'drowned_abbey', 'great_forge', 'ashen_barrow', 'belfry'].filter((d) => save.cleared[d]).length;
  return HEROES.filter((h) => {
    if (h.starter) return false;
    if (h.summon) return h.rarity < 5 ? true : bosses >= 2;
    // story heroes appear in the Chapel once they have joined you (for skill-ups)
    return !!save.heroes[h.id];
  });
}
const RARITY_WEIGHT = { 3: 3, 4: 2.4, 5: 1 };

export function summon(save, rng) {
  if ((save.items.sigil || 0) < SUMMON_COST) return null;
  save.items.sigil -= SUMMON_COST;
  save.summons++;
  const pool = summonPool(save);
  const roll = () => {
    let tot = 0;
    for (const h of pool) tot += RARITY_WEIGHT[h.rarity];
    let x = rng() * tot;
    for (const h of pool) { x -= RARITY_WEIGHT[h.rarity]; if (x < 0) return h; }
    return pool[0];
  };
  let h = roll();
  // two rerolls toward heroes you do not have yet; the Chapel favours new faces
  for (let i = 0; i < 2 && save.heroes[h.id]; i++) h = roll();
  if (!save.heroes[h.id]) {
    recruit(save, h.id);
    return { id: h.id, isNew: true };
  }
  const e = save.heroes[h.id];
  if ((e.skillLv || 0) < 3) { e.skillLv = (e.skillLv || 0) + 1; return { id: h.id, isNew: false, skillUp: e.skillLv }; }
  save.items.tome = (save.items.tome || 0) + 2;
  return { id: h.id, isNew: false, tomes: 2 };
}

export function partyEntries(save, ids = save.party) {
  return ids.filter((id) => save.heroes[id]).map((id) => ({ id, ...save.heroes[id] }));
}

export function migrate(save) {
  if (!save || save.v !== SAVE_VERSION) return newSave();
  const base = newSave();
  for (const k of Object.keys(base)) if (save[k] === undefined) save[k] = base[k];
  for (const k of Object.keys(base.items)) if (save.items[k] === undefined) save.items[k] = 0;
  return save;
}

export { DUNGEON_BY_ID };
