// Albryn — entry point. Owns the save, the screen switch between the manuscript (meta) and the battle.
import { Audio } from './audio/audio.js';
import { newSave, migrate, grantRewards, partyEntries } from './core/progression.js';
import { DUNGEON_BY_ID, REGION_BY_ID } from './data/dungeons.js';
import { makeRng } from './core/rng.js';
import { Meta } from './ui/meta.js';
import { BattleScreen } from './battle/screen.js';
import { planMove } from './core/bot.js';
import { STORY, taleSeen } from './data/story.js';

const KEY = 'albryn.save.v1';
function loadSave() {
  try { const raw = localStorage.getItem(KEY); if (raw) return migrate(JSON.parse(raw)); } catch (e) { /* corrupt save: start anew */ }
  return newSave();
}

const app = {
  save: loadSave(),
  audio: Audio,
  persist() { try { localStorage.setItem(KEY, JSON.stringify(app.save)); } catch (e) { /* storage full or private mode */ } },
  resetSave() { app.save = newSave(); app.persist(); },
  haptic(ms = 10) { if (app.save.settings.haptics && navigator.vibrate) try { navigator.vibrate(ms); } catch (e) {} },
  applyVolumes() { Audio.setVolumes({ music: app.save.settings.music, sfx: app.save.settings.sfx }); },
  // Called by the meta screens when the player marches into a dungeon.
  startBattle(dungeonId, partyIds, opts = {}) {
    const dungeon = DUNGEON_BY_ID[dungeonId];
    // the first time a chapter is entered, its tale is told before the battle
    if (!opts.told && STORY[dungeonId]?.before && !taleSeen(app.save, dungeonId, 'before')) {
      meta.show('scene', { id: dungeonId, part: 'before', onDone: () => app.startBattle(dungeonId, partyIds, { told: true }) });
      return;
    }
    const party = partyEntries(app.save, partyIds);
    app.save.stats.battles++;
    app.persist();
    meta.hide();
    battle = app.__bs = new BattleScreen(document.getElementById('battle'), {
      app, dungeon, party, region: REGION_BY_ID[dungeon.region],
      onExit(result) {
        battle.destroy(); battle = app.__bs = null;
        let rewards = null;
        if (result.win) {
          rewards = grantRewards(app.save, dungeon, makeRng());
          app.save.stats.bestCombo = Math.max(app.save.stats.bestCombo, result.stats.maxCombo || 0);
        }
        app.persist();
        const toResults = (told) => meta.show('results', { dungeon, result, rewards, told });
        // the first victory earns the chapter's payoff before the spoils are counted
        if (result.win && rewards?.first && STORY[dungeon.id]?.after && !taleSeen(app.save, dungeon.id, 'after')) {
          meta.show('scene', { id: dungeon.id, part: 'after', onDone: () => toResults(true) });
        } else toResults(false);
      },
    });
  },
};

let battle = null;
const meta = new Meta(document.getElementById('meta'), app);
app.applyVolumes();

// Audio must be unlocked by a gesture; re-unlock on every one (resumes iOS after interruptions).
for (const ev of ['pointerup', 'touchend', 'keydown']) window.addEventListener(ev, () => { Audio.unlock(); }, { passive: true });
document.addEventListener('visibilitychange', () => { if (document.hidden) app.persist(); });

// Debug/playtest hooks
window.__albryn = app;
// playtest hook: the bot's chosen drag for the current board
app.__plan = (prof = 'expert') => { const bs = app.__bs, b = bs.board; const p = planMove(bs.battle, prof, bs.rng); return { path: p.path, x: b.x, y: b.y, c: b.cell }; };
meta.show('title');
