import { MONSTERS } from '../../src/data/monsters.js';
import { monsterRig, drawRig } from '../../src/render/monsters/index.js';
const ids = 'IDS'.split(',');
const W = 1500, cw = W / ids.length, H = 620;
const c = document.createElement('canvas'); c.width = W; c.height = H; document.body.appendChild(c);
const x = c.getContext('2d');
x.fillStyle = '#120e1c'; x.fillRect(0, 0, W, H);
ids.forEach((id, i) => {
  const tpl = MONSTERS[id];
  const s = 1.55;
  const rig = monsterRig(tpl, s * 1.5);
  const cx = i * cw + cw / 2, cy = H - 60;
  drawRig(x, rig, cx, cy, s, { t: 0.3 });
  x.fillStyle = '#e8d8b0'; x.font = '18px Cinzel'; x.textAlign = 'center'; x.fillText(tpl.name, cx, H - 20);
});
window.__done = true;
