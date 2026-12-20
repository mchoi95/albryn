import { MONSTERS } from '../../src/data/monsters.js';
import { monsterRig, drawRig } from '../../src/render/monsters/index.js';
const ids = (new URLSearchParams(location.search).get('ids') || window.IDS || 'hollin_wolf,cinder_hound,antlered,gilded_lion').split(',');
const W = 1200, cols = Math.min(4, ids.length), rows = Math.ceil(ids.length / cols), cw = W / cols, ch = 330;
const c = document.createElement('canvas'); c.width = W; c.height = rows * ch; document.body.appendChild(c);
const x = c.getContext('2d');
const g = x.createLinearGradient(0, 0, 0, c.height); g.addColorStop(0, '#1d1830'); g.addColorStop(1, '#0c0a08');
x.fillStyle = g; x.fillRect(0, 0, c.width, c.height);
ids.forEach((id, i) => {
  const tpl = MONSTERS[id];
  const s = 1.25;
  const rig = monsterRig(tpl, s * 1.5);
  const cx = (i % cols) * cw + cw / 2, cy = Math.floor(i / cols) * ch + ch - 40;
  x.fillStyle = 'rgba(0,0,0,0.4)'; x.beginPath(); x.ellipse(cx, cy, 70, 10, 0, 0, 7); x.fill();
  drawRig(x, rig, cx, cy, s, { t: +(window.T || 0) });
  x.fillStyle = '#e8d8b0'; x.font = '16px Cinzel'; x.textAlign = 'center'; x.fillText(tpl.name, cx, cy + 30);
});
window.__done = true;
