// Harness: the manuscript screens with a fake app (no battle). ?s=screen&p=json&save=fresh|mid|late
import { Meta } from '../../src/ui/meta.js';
import { Audio } from '../../src/audio/audio.js';
import { newSave, grantRewards, recruit, addXp } from '../../src/core/progression.js';
import { DUNGEONS, DUNGEON_BY_ID } from '../../src/data/dungeons.js';
import { makeRng } from '../../src/core/rng.js';
const q = new URLSearchParams(location.search);
const save = newSave();
const stage = q.get('save') || 'mid';
const rng = makeRng(5);
const upto = stage === 'fresh' ? 0 : stage === 'mid' ? 7 : 17;
for (let i = 0; i < upto; i++) { grantRewards(save, DUNGEONS[i], rng); for (const id of DUNGEONS[i].floors.flat()) save.seen[id] = true; }
if (stage !== 'fresh') { save.flags.prologue = true; save.items.sigil = 15; save.items.tome = 3; save.items.heart = 2; save.items.shard_ember = 7; }
if (stage === 'late') { for (const id of ['ysolde', 'isolt']) recruit(save, id); save.heroes.caddoc.lv = 30; }
if (q.get('mapseen') != null) save.flags.mapSeen = +q.get('mapseen');
else if (stage !== 'fresh') save.flags.mapSeen = upto;
const log = [];
const audio = new Proxy(Audio, { get(t, k) { if (['music', 'sfx', 'duck', 'setIntensity'].includes(k)) return (...a) => log.push(k + ':' + a[0]); return t[k]; } });
const app = {
  save, audio, persist() {}, resetSave() { app.save = newSave(); }, haptic() {}, applyVolumes() {},
  startBattle(d, ids) { log.push('battle:' + d + ':' + ids.join(',')); },
};
const meta = new Meta(document.getElementById('meta'), app);
window.__meta = meta; window.__log = log; window.__app = app;
const s = q.get('s') || 'title';
let p = JSON.parse(q.get('p') || '{}');
if (s === 'results') { p.dungeon = DUNGEON_BY_ID[p.dungeon || 'drowned_abbey']; if (p.result?.win) p.rewards = grantRewards(save, p.dungeon, rng); if (p.fake) p.rewards = { first: true, xp: 6800, levelUps: [{ id: 'caddoc', from: 21, to: 23 }, { id: 'maelis', from: 20, to: 22 }], items: { shard_tide: 3, heart: 1, sigil: 10 }, recruit: 'dunmore' }; }
meta.show(s, p).then(() => setTimeout(() => { window.__done = true; }, +(q.get('wait') || 1800)));
