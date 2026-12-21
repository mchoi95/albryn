// Bestiary gallery: each monster in its medallion. window.IDS, S (px/unit), COLS, T, L (lunge), R (recoil), FRAME
import { MONSTERS } from '../../src/data/monsters.js';
import { monsterRig, drawRig } from '../../src/render/monsters/index.js';
const ids = (window.IDS || 'hollin_wolf').split(',');
const S = window.S || 1.2, cols = Math.min(window.COLS || 4, ids.length);
const rigs = ids.map((id) => monsterRig(MONSTERS[id], S * (window.DPR || 1.5)));
const CELL = window.CELL || 0;
const cw = CELL ? CELL * S + 20 : Math.max(...rigs.map((r) => r.fbounds.w)) * S + 20, ch = CELL ? CELL * S + 46 : Math.max(...rigs.map((r) => r.fbounds.h)) * S + 46;
const c = document.createElement('canvas'); c.width = cols * cw; c.height = Math.ceil(ids.length / cols) * ch; document.body.appendChild(c);
const x = c.getContext('2d');
const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#221c18'); g.addColorStop(1, '#0c0a08');
x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
ids.forEach((id, i) => {
  const rig = rigs[i], b = rig.fbounds;
  const ox = (i % cols) * cw + 10, oy = Math.floor(i / cols) * ch + 8;
  let px = ox + (100 - b.x) * S + (cw - 20 - b.w * S) / 2, py = oy + (rig.ground - b.y) * S;
  if (CELL && rig.frame) { px = ox + (cw - 20) / 2 + (100 - rig.frame.cx) * S; py = oy + (CELL / 2) * S + (rig.ground - rig.frame.cy) * S; }
  drawRig(x, rig, px, py, S, { t: +(window.T || 0), lunge: +(window.L || 0), recoil: +(window.R || 0), frame: window.FRAME !== 0 });
  x.fillStyle = '#e8d8b0'; x.font = '15px Cinzel'; x.textAlign = 'center'; x.fillText(MONSTERS[id].name, ox + (cw - 20) / 2, oy + ch - 18);
});
window.__done = true;
