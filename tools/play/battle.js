// Battle harness: launches the battle screen directly with a stub app.
import { Audio } from '../../src/audio/audio.js';
import { BattleScreen } from '../../src/battle/screen.js';
import { DUNGEON_BY_ID, REGION_BY_ID } from '../../src/data/dungeons.js';
import { newSave, partyEntries, recruit, addXp } from '../../src/core/progression.js';
const q = new URLSearchParams(location.search);
const dId = q.get('d') || window.DUNGEON || "mossgate";
const save = newSave();
save.flags.tutDrag = !!window.NOTUT; save.items.sigil = 10;
for (const id of (window.EXTRA || [])) recruit(save, id);
for (const id of Object.keys(save.heroes)) addXp(save, id, window.XP || 0);
if (window.EVO) for (const id of Object.keys(save.heroes)) save.heroes[id].evolved = true;
const party = window.PARTY || save.party;
const root = document.createElement('div'); root.id = 'battle'; root.style.cssText = 'position:fixed;inset:0'; document.body.appendChild(root);
const app = { save, audio: Audio, persist() {}, haptic() {}, applyVolumes() {} };
const d = DUNGEON_BY_ID[dId];
window.__bs = new BattleScreen(root, { app, dungeon: d, party: partyEntries(save, party), region: REGION_BY_ID[d.region], onExit(r) { window.__exit = r; } });
window.addEventListener('pointerup', () => Audio.unlock());
setTimeout(() => { window.__done = true; }, 200);
import { planMove, chooseActives, PROFILES } from '../../src/core/bot.js';
import { makeRng } from '../../src/core/rng.js';
window.__bot = { planMove, chooseActives, PROFILES, rng: makeRng(5) };
// fps meter
window.__fps = []; let _f = 0, _t = performance.now();
(function tick(now) { _f++; if (now - _t >= 1000) { window.__fps.push(_f); _f = 0; _t = now; } requestAnimationFrame(tick); })(performance.now());
if (window.SKIP) window.__bs.battle.floor = window.SKIP - 1;
// frame recorder: grabs the battle canvas every `ms` for `n` frames (downscaled JPEGs)
window.__rec = (ms, n, scale = 0.5) => new Promise((res) => {
  const out = []; const c = window.__bs.canvas;
  const tmp = document.createElement('canvas'); tmp.width = c.width * scale; tmp.height = c.height * scale;
  const id = setInterval(() => { tmp.getContext('2d').drawImage(c, 0, 0, tmp.width, tmp.height); out.push(tmp.toDataURL('image/jpeg', 0.8)); if (out.length >= n) { clearInterval(id); res(out); } }, ms);
});
