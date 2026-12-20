import { HEROES } from '../../src/data/heroes.js';
import { portrait } from '../../src/render/portraits.js';
const EVO = window.EVO || false;
const list = HEROES.slice(+(window.FROM || 0), +(window.FROM || 0) + 10);
const c = document.createElement('canvas'); c.width = 1250; c.height = 720; document.body.appendChild(c);
const x = c.getContext('2d');
x.fillStyle = '#1a140e'; x.fillRect(0, 0, c.width, c.height);
list.forEach((h, i) => {
  const p = portrait(h, EVO, 220);
  const px = 15 + (i % 5) * 245, py = 10 + Math.floor(i / 5) * 355;
  x.drawImage(p, px, py);
  x.fillStyle = '#e8d8b0'; x.font = '15px Cinzel'; x.textAlign = 'center'; x.fillText(h.name, px + 110, py + 318);
});
window.__done = true;
