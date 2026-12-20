// Face gallery: every hero's bust side by side (window.SIZE px), optional expression.
import { HEROES } from '../../src/data/heroes.js';
import { drawBust, portrait } from '../../src/render/portraits.js';
const S = window.SIZE || 180, cols = window.COLS || 5;
const list = HEROES.slice(window.FROM || 0, (window.FROM || 0) + (window.N || 20));
const expr = window.EXPR || null;
const mode = window.MODE || 'bust';
const cw = mode === 'bust' ? S + 12 : S + 12, ch = mode === 'bust' ? S + 34 : S * 1.35 + 34;
const c = document.createElement('canvas'); c.width = cols * cw; c.height = Math.ceil(list.length / cols) * ch; document.body.appendChild(c);
const x = c.getContext('2d');
x.fillStyle = '#1a140e'; x.fillRect(0, 0, c.width, c.height);
list.forEach((h, i) => {
  const px = (i % cols) * cw + 6, py = Math.floor(i / cols) * ch + 6;
  if (mode === 'bust') drawBust(x, h, !!window.EVO, px, py, S, expr, S);
  else x.drawImage(portrait(h, !!window.EVO, S, expr), px, py);
  x.fillStyle = '#e8d8b0'; x.font = '14px Cinzel'; x.textAlign = 'center'; x.fillText(h.name.split(' ').slice(0, 2).join(' '), px + S / 2, py + ch - 16);
});
window.__done = true;
