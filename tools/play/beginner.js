// Beginner harness: the battle screen with an exact arrival save (window.SAVE) for window.DUNGEON,
// so the Squire's Counsel and fairness rules behave as they would for a new player.
import { Audio } from '../../src/audio/audio.js';
import { BattleScreen } from '../../src/battle/screen.js';
import { DUNGEON_BY_ID, REGION_BY_ID } from '../../src/data/dungeons.js';
import { partyEntries, migrate } from '../../src/core/progression.js';
import { planMove, chooseActives, PROFILES } from '../../src/core/bot.js';
import { makeRng } from '../../src/core/rng.js';
const save = migrate(window.SAVE);
const root = document.createElement('div'); root.id = 'battle'; root.style.cssText = 'position:fixed;inset:0'; document.body.appendChild(root);
const app = { save, audio: Audio, persist() {}, haptic() {}, applyVolumes() {} };
const d = DUNGEON_BY_ID[window.DUNGEON];
window.__bs = new BattleScreen(root, { app, dungeon: d, party: partyEntries(save), region: REGION_BY_ID[d.region], onExit(r) { window.__exit = r; } });
window.__bot = { planMove, chooseActives, PROFILES, rng: makeRng(window.SEED || 5) };
window.__fps = []; let _f = 0, _t = performance.now();
(function tick(now) { _f++; if (now - _t >= 1000) { window.__fps.push(_f); _f = 0; _t = now; } requestAnimationFrame(tick); })(performance.now());
setTimeout(() => { window.__done = true; }, 200);
