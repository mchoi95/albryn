// Small DOM kit for the manuscript screens: element builder, deferred painting, shared widgets.
import { HERO_BY_ID } from '../data/heroes.js';
import { ELEMENTS } from '../data/elements.js';
import { portrait, bust } from '../render/portraits.js';
import { MONSTERS } from '../data/monsters.js';
import { monsterRig, rigSnapshot } from '../render/monsters/index.js';
import { DPR, cachedURL, dropCapURL, shieldCanvas, roundelCanvas, itemURL, iconSVG, starSVG } from './art.js';

export function h(tag, attrs = {}, ...kids) {
  const [t, ...cls] = tag.split('.');
  const el = document.createElement(t || 'div');
  if (cls.length) el.className = cls.join(' ');
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className += (el.className ? ' ' : '') + v;
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else if (k === 'html') el.innerHTML = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat(Infinity)) {
    if (kid == null || kid === false) continue;
    el.append(kid instanceof Node ? kid : document.createTextNode(String(kid)));
  }
  return el;
}

// ───────── deferred painting: heavy canvases render a few per frame ─────────
const queue = [];
let pumping = false;
function pump() {
  const t0 = performance.now();
  while (queue.length && performance.now() - t0 < 10) {
    const job = queue.shift();
    if (job.el && !job.el.isConnected && job.requireConnected) continue;
    try { job.fn(); } catch (e) { console.error(e); }
  }
  if (queue.length) requestAnimationFrame(pump); else pumping = false;
}
export function defer(fn, el = null, priority = false) {
  const job = { fn, el, requireConnected: !!el };
  priority ? queue.unshift(job) : queue.push(job);
  if (!pumping) { pumping = true; requestAnimationFrame(pump); }
}
// Run fn on next frames; resolves when the queue has drained
export function idle() {
  return new Promise((res) => defer(res));
}

// An <img> whose dataURL is painted lazily (cached by key)
const ready = new Map();
export function lazyImg(key, paint, cls = '', alt = '') {
  const img = h('img.' + (cls || 'lazy'), { alt, draggable: 'false' });
  if (ready.has(key)) { img.src = ready.get(key); return img; }
  img.classList.add('loading');
  defer(() => {
    if (!ready.has(key)) {
      const c = paint();
      ready.set(key, typeof c === 'string' ? c : c.toDataURL('image/png'));
    }
    img.src = ready.get(key);
    img.classList.remove('loading');
  }, img);
  return img;
}
export function precache(key, paint) {
  if (ready.has(key)) return;
  defer(() => { if (!ready.has(key)) { const c = paint(); ready.set(key, typeof c === 'string' ? c : c.toDataURL('image/png')); } });
}

export const PORTRAIT_W = 180;
export function portraitImg(id, evolved, w = PORTRAIT_W, cls = 'portrait') {
  const px = Math.round(w * DPR);
  return lazyImg('p' + id + (evolved ? '+' : '') + px, () => portrait(HERO_BY_ID[id], evolved, px), cls, HERO_BY_ID[id].name);
}
export function precachePortrait(id, evolved, w = PORTRAIT_W) {
  const px = Math.round(w * DPR);
  precache('p' + id + (evolved ? '+' : '') + px, () => portrait(HERO_BY_ID[id], evolved, px));
}
export function bustImg(id, evolved, w = 64, cls = 'bust') {
  const px = Math.round(w * DPR);
  return lazyImg('b' + id + (evolved ? '+' : '') + px, () => bust(HERO_BY_ID[id], evolved, px), cls, HERO_BY_ID[id].name);
}
export function precacheBust(id, evolved, w = 64) {
  const px = Math.round(w * DPR);
  precache('b' + id + (evolved ? '+' : '') + px, () => bust(HERO_BY_ID[id], evolved, px));
}
export function monsterImg(id, h = 90, cls = 'mon') {
  const px = Math.round(h * DPR);
  return lazyImg('m' + id + px, () => {
    const tpl = MONSTERS[id];
    const rig = monsterRig(tpl, px <= 200 ? 0.6 : 1.0);
    const s = px / Math.max(rig.bounds.h, rig.bounds.w * 0.85);
    return rigSnapshot(rig, s, 0.4).canvas;
  }, cls, MONSTERS[id].name);
}
export function shieldImg(el, w = 28, cls = 'shield') {
  const px = Math.round(w * DPR);
  return h('img.' + cls, { src: cachedURL('shu' + el + px, () => shieldCanvas(el, px)), alt: ELEMENTS[el]?.name || '', draggable: 'false' });
}
export function roundelImg(el, w = 40, cls = 'roundel', dark = false) {
  const px = Math.round(w * DPR);
  return h('img.' + cls, { src: cachedURL('rnu' + el + px + dark, () => roundelCanvas(el, px, { dark })), alt: '', draggable: 'false' });
}
export function itemImg(key, w = 26, cls = 'item') {
  return h('img.' + cls, { src: itemURL(key, Math.round(w * DPR)), alt: key, draggable: 'false' });
}
export function icon(name, color) { return h('span.ico', { html: iconSVG(name, color) }); }
export function stars(n) { return h('span', { html: starSVG(n) }).firstChild; }

// Illuminated paragraph: a historiated initial floated into the text
export function illum(text, variant = 0, cls = '') {
  const first = text.trim()[0];
  const rest = text.trim().slice(1);
  const p = h('p.illum' + (cls ? '.' + cls : ''));
  const img = h('img.cap', { alt: first, draggable: 'false', src: dropCapURL(first.toUpperCase(), variant) });
  p.append(img, rest);
  return p;
}

// A sfx-clicking button
export function button(label, onClick, cls = '', app = null, sfx = 'click') {
  const b = h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { type: 'button' });
  if (typeof label === 'string') b.innerHTML = `<span>${label}</span>`; else b.append(label);
  b.addEventListener('click', (e) => {
    if (b.disabled) return;
    if (app && sfx) app.audio.sfx(sfx);
    if (app) app.haptic(8);
    onClick(e);
  });
  return b;
}

export function elName(el) { return ELEMENTS[el]?.name || 'Shadow'; }
export function elKey(el) { return ELEMENTS[el]?.key || 'none'; }

// Bottom sheet modal
export function sheet(root, content, { onClose, cls = '' } = {}) {
  const veil = h('div.veil');
  const box = h('div.sheet' + (cls ? '.' + cls : ''), {}, content);
  const close = () => {
    box.classList.add('out'); veil.classList.add('out');
    setTimeout(() => { veil.remove(); box.remove(); }, 260);
    onClose && onClose();
  };
  veil.addEventListener('click', close);
  root.append(veil, box);
  return { close, box };
}

export function toast(root, text) {
  const t = h('div.toast', {}, text);
  root.append(t);
  setTimeout(() => t.classList.add('out'), 1800);
  setTimeout(() => t.remove(), 2300);
}

export function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
