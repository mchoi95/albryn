import { runeSprite } from '../../src/render/runes.js';
const c = document.createElement('canvas'); c.width = 900; c.height = 300; document.body.appendChild(c);
const x = c.getContext('2d');
x.fillStyle = '#231a12'; x.fillRect(0, 0, 900, 300);
for (let k = 0; k < 7; k++) { x.drawImage(runeSprite(k, 112), 10 + k * 125, 20); x.drawImage(runeSprite(k, 56), 40 + k * 125, 170); }
window.__done = true;
