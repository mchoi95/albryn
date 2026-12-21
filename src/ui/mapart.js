// The Mappa Albrynis: a tall illuminated map on vellum in the manner of the Hereford and Psalter
// world maps — a verdigris ocean ruled with wave-lines and haunted by a sea-serpent, wind-heads at
// the corners, a compass rose, rubricated names, little pictures of every place, the five
// Wellsprings' lands washed in their colours, and at the bottom of the world a smoking pit.
// journeyBase() is the unchanging leaf; journeyState() adds the road walked, the fog over places not
// yet reached, and the names of those already known.
import { makeCanvas, makeRng, mix, shade, rgba, sampleSpline } from '../render/util.js';
import { INK, VERMILION, AZURE, goldGrad, cachedCanvas } from './art.js';
import { MAP_W, MAP_H, PLACES, START, REGION_LABELS, road } from './mapdata.js';
import { DUNGEONS } from '../data/dungeons.js';

const W = MAP_W, H = MAP_H;
const TAU = Math.PI * 2;
const gauss = (v, c, w) => Math.exp(-Math.pow((v - c) / w, 2));
const VELLUM = '#ecdcb2', VELLUM_D = '#d9c391';
const SEA = '#5a8d7f', SEA_D = '#2f5f58';

// ───────── geography ─────────
export function leftCoast(y) { return 28 + 5 * Math.sin(y * 0.031) + 3 * Math.sin(y * 0.083 + 1) + 100 * gauss(y, 505, 100) - 6 * gauss(y, 1000, 60); }
export function rightCoast(y) { return 333 + 5 * Math.sin(y * 0.027) + 4 * Math.sin(y * 0.07 + 2) + 20 * gauss(y, 690, 110) - 16 * gauss(y, 1070, 36) - 10 * gauss(y, 240, 40); }
function topCoast(x) { return 86 + 6 * Math.sin(x * 0.05) + 3 * Math.sin(x * 0.13 + 2) + 10 * gauss(x, 300, 28) - 8 * gauss(x, 150, 40); }

let LAND = null;
function landPts() {
  if (LAND) return LAND;
  const pts = [];
  const x0 = leftCoast(90), x1 = rightCoast(90);
  for (let x = x0; x <= x1; x += 6) pts.push([x, topCoast(x)]);
  for (let y = topCoast(x1); y <= H + 20; y += 6) pts.push([rightCoast(y), y]);
  for (let y = H + 20; y >= topCoast(x0); y -= 6) pts.push([leftCoast(y), y]);
  LAND = pts;
  return pts;
}
function smoothPath(pts, p = new Path2D()) {
  const n = pts.length;
  p.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  p.closePath();
  return p;
}
function isLand(x, y) { return y > topCoast(x) + 2 && x > leftCoast(y) + 2 && x < rightCoast(y) - 2; }

// ───────── ink helpers ─────────
function ink(x, w = 1, a = 1) { x.strokeStyle = a < 1 ? rgba(INK, a) : INK; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; }
function wash(x, col, a) { x.fillStyle = rgba(col, a); }
function blot(x, cx, cy, r, col, a) {
  const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
  g.addColorStop(0, rgba(col, a)); g.addColorStop(0.6, rgba(col, a * 0.5)); g.addColorStop(1, rgba(col, 0));
  x.fillStyle = g; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill();
}
function poly(x, pts, close = true) { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); if (close) x.closePath(); }
function gold(x, x0, y0, x1, y1) { return goldGrad(x, x0, y0, x1, y1); }

// ───────── the quill: hand-drawn ink that swells and thins, with a slight tremor ─────────
function resample(pts, step, closed) {
  const out = [], P = closed ? pts.concat([pts[0]]) : pts;
  let carry = 0;
  out.push(P[0]);
  for (let i = 1; i < P.length; i++) {
    const [ax, ay] = P[i - 1], [bx, by] = P[i], L = Math.hypot(bx - ax, by - ay);
    let d = step - carry;
    while (d <= L) { out.push([ax + ((bx - ax) * d) / L, ay + ((by - ay) * d) / L]); d += step; }
    carry = L - (d - step);
  }
  if (!closed) out.push(P[P.length - 1]);
  return out;
}
function quill(x, pts, w = 1, { col = INK, a = 0.92, jit = 0.45, seed = 1, closed = false, step = 2.5, swell = 0.5 } = {}) {
  const r = makeRng(seed), P = resample(pts, step, closed);
  const ph = r() * 9, ph2 = r() * 9;
  x.save(); x.strokeStyle = rgba(col, a); x.lineCap = 'round'; x.lineJoin = 'round';
  let px = null, py = null;
  for (let i = 0; i < P.length; i++) {
    const ox = Math.sin(i * 0.29 + ph) * jit + Math.sin(i * 1.7 + ph2) * jit * 0.3;
    const oy = Math.cos(i * 0.23 + ph2) * jit + Math.cos(i * 1.3 + ph) * jit * 0.3;
    const qx = P[i][0] + ox, qy = P[i][1] + oy;
    if (px != null) {
      x.lineWidth = w * (1 - swell * 0.5 + swell * (0.5 + 0.5 * Math.sin(i * 0.17 + ph * 2)));
      x.beginPath(); x.moveTo(px, py); x.lineTo(qx, qy); x.stroke();
    }
    px = qx; py = qy;
  }
  x.restore();
}
function circlePts(cx, cy, rx, ry = rx, n = 24, a0 = 0, a1 = TAU) { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; o.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return o; }
// a wash laid on a little off the line, as a painter fills an inked drawing
function washPath(x, path, col, a = 0.8, dx = 0.7, dy = 0.5) { x.save(); x.translate(dx, dy); x.fillStyle = rgba(col, a); x.fill(path); x.restore(); }

// ───────── trees: stylised groves, lollipop and trefoil crowns ─────────
function tree(x, cx, cy, s, rng, col = '#5b8a38') {
  const seed = (cx * 13 + cy * 7) | 0;
  // trunk
  x.fillStyle = '#7a5530'; x.fillRect(cx - s * 0.06, cy - s * 0.5, s * 0.12, s * 0.5);
  quill(x, [[cx - s * 0.06, cy], [cx - s * 0.05, cy - s * 0.48]], 0.6, { seed, jit: 0.15 });
  quill(x, [[cx + s * 0.06, cy], [cx + s * 0.05, cy - s * 0.48]], 0.6, { seed: seed + 1, jit: 0.15 });
  const crown = new Path2D(), lobes = [];
  if (rng() < 0.5) lobes.push([cx, cy - s * 0.78, s * 0.36]);
  else lobes.push([cx - s * 0.2, cy - s * 0.66, s * 0.24], [cx + s * 0.2, cy - s * 0.66, s * 0.24], [cx, cy - s * 0.92, s * 0.25]);
  for (const [lx, ly, lr] of lobes) { crown.moveTo(lx + lr, ly); crown.arc(lx, ly, lr, 0, TAU); }
  const c = shade(col, (rng() - 0.5) * 0.22);
  washPath(x, crown, c, 0.9);
  // darker wash on the shaded side, a lighter touch where the light falls
  x.save(); x.clip(crown);
  x.fillStyle = rgba(shade(c, -0.45), 0.55); x.fillRect(cx, cy - s * 1.3, s, s);
  for (const [lx, ly, lr] of lobes) { x.fillStyle = 'rgba(240,250,200,0.28)'; x.beginPath(); x.arc(lx - lr * 0.35, ly - lr * 0.35, lr * 0.45, 0, TAU); x.fill(); }
  x.restore();
  for (const [lx, ly, lr] of lobes) {
    quill(x, circlePts(lx, ly, lr, lr, 16), 0.75, { seed: seed + lx, jit: 0.2, step: 1.6 });
    // leaf-strokes
    quill(x, circlePts(lx + lr * 0.1, ly + lr * 0.05, lr * 0.55, lr * 0.5, 6, 0.2, 1.4), 0.4, { seed: seed + 3, jit: 0.1, step: 1.4, a: 0.55 });
  }
}
function grove(x, cx, cy, n, rng, col) {
  const ts = [];
  for (let i = 0; i < n; i++) ts.push([cx + (rng() - 0.5) * 10 * Math.sqrt(n), cy + (rng() - 0.5) * 6 * Math.sqrt(n), 11 + rng() * 4]);
  ts.sort((a, b) => a[1] - b[1]);
  for (const [tx, ty, s] of ts) if (isLand(tx, ty)) tree(x, tx, ty, s, rng, col);
}
function deadTree(x, cx, cy, s, rng) {
  const seed = (cx * 3 + cy) | 0;
  x.strokeStyle = '#e8e2d6'; x.lineWidth = s * 0.1; x.lineCap = 'round';
  x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx, cy - s); x.stroke();
  quill(x, [[cx - s * 0.05, cy], [cx - s * 0.04, cy - s]], 0.7, { seed, jit: 0.2 });
  quill(x, [[cx + s * 0.05, cy], [cx + s * 0.04, cy - s * 0.95]], 0.5, { seed: seed + 1, jit: 0.2 });
  for (let i = 0; i < 4; i++) {
    const y = cy - s * (0.4 + i * 0.15), d = i % 2 ? 1 : -1;
    quill(x, [[cx, y], [cx + d * s * 0.2, y - s * 0.1], [cx + d * s * 0.35, y - s * 0.25]], 0.7, { seed: seed + i, jit: 0.15, step: 1.5 });
  }
}
// ───────── mountains: scalloped, terraced humps with hatching ─────────
function humpPts(cx, cy, w, h, n = 18) { const o = []; for (let i = 0; i <= n; i++) { const t = i / n, a = Math.PI * (1 - t); o.push([cx + Math.cos(a) * w / 2, cy - Math.pow(Math.sin(a), 0.55) * h]); } return o; }
function mountain(x, cx, cy, s, rng, opts = {}) {
  const w = s * (1.45 + rng() * 0.4), h = s * (0.72 + rng() * 0.3), seed = (cx * 11 + cy * 5) | 0;
  const col = opts.col || '#c9a066';
  const outline = humpPts(cx, cy, w, h);
  const p = new Path2D(); p.moveTo(outline[0][0], outline[0][1]); for (const q of outline) p.lineTo(q[0], q[1]); p.closePath();
  const g = x.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  g.addColorStop(0, shade(col, 0.25)); g.addColorStop(0.45, col); g.addColorStop(1, shade(col, -0.35));
  x.save(); x.translate(0.6, 0.4); x.fillStyle = g; x.fill(p); x.restore();
  x.save(); x.clip(p);
  // hatching down the shaded flank
  x.strokeStyle = rgba(INK, 0.5); x.lineWidth = 0.45;
  for (let k = 0; k < 9; k++) { const hx = cx + w * 0.05 + k * w * 0.055; x.beginPath(); x.moveTo(hx, cy - h); x.lineTo(hx - w * 0.12, cy); x.stroke(); }
  // a highlight on the lit flank
  x.strokeStyle = 'rgba(255,248,220,0.55)'; x.lineWidth = 1.1;
  x.beginPath(); const hl = humpPts(cx - 1.4, cy + 1, w * 0.84, h * 0.9, 10).slice(1, 6); x.moveTo(hl[0][0], hl[0][1]); for (const q of hl) x.lineTo(q[0], q[1]); x.stroke();
  x.restore();
  // terraces: smaller humps nested within, like carved scallops
  for (const f of [0.62, 0.34]) quill(x, humpPts(cx + (rng() - 0.5) * w * 0.08, cy, w * f, h * f, 10).slice(1, 10), 0.5, { seed: seed + f * 10, jit: 0.15, step: 1.8, a: 0.75 });
  quill(x, outline, 1.05, { seed, jit: 0.25, step: 1.8 });
  if (opts.snow) { x.save(); x.clip(p); x.fillStyle = 'rgba(252,248,238,0.92)'; x.beginPath(); x.ellipse(cx, cy - h, w * 0.22, h * 0.22, 0, 0, TAU); x.fill(); x.restore(); }
  if (opts.lava) {
    const tx = cx, ty = cy - h + 1;
    x.strokeStyle = '#d8401a'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(tx, ty); x.quadraticCurveTo(tx - w * 0.15, cy - h * 0.45, tx - w * 0.05, cy - 1); x.stroke();
    x.strokeStyle = '#ffb347'; x.lineWidth = 0.6; x.stroke();
    // smoke as an ink curl
    quill(x, [[tx, ty - 2], [tx - 3, ty - 7], [tx + 2, ty - 11], [tx - 1, ty - 16], [tx + 3, ty - 20]], 0.6, { seed: seed + 9, jit: 0.2, step: 1.5, a: 0.6 });
  }
}
// ───────── the sea's penwork ─────────
function waveRow(x, x0, x1, y, step = 7, a = 0.5, col = '#dfe9f2') {
  x.strokeStyle = rgba(col, a); x.lineWidth = 0.7;
  x.beginPath();
  for (let px = x0; px < x1; px += step) { x.moveTo(px, y); x.quadraticCurveTo(px + step * 0.25, y - 2.4, px + step * 0.5, y); x.quadraticCurveTo(px + step * 0.75, y - 2.4, px + step, y); }
  x.stroke();
}
function label(x, text, cx, cy, { size = 9, font = 'IM Fell English', weight = 400, color = '#4a2610', halo = VELLUM, align = 'center', italic = false, spacing = 0, initial = null } = {}) {
  x.save();
  x.font = `${italic ? 'italic ' : ''}${weight} ${size}px "${font}", serif`;
  x.textAlign = align; x.textBaseline = 'middle';
  if (spacing && 'letterSpacing' in x) x.letterSpacing = spacing + 'px';
  if (halo) { x.strokeStyle = rgba(halo, 0.85); x.lineWidth = size * 0.32; x.lineJoin = 'round'; x.strokeText(text, cx, cy); }
  if (initial && align === 'center') {
    // a rubricated initial: the first letter in vermilion, the rest in brown ink
    const wAll = x.measureText(text).width, w0 = x.measureText(text[0]).width;
    x.textAlign = 'left';
    x.fillStyle = initial; x.fillText(text[0], cx - wAll / 2, cy);
    x.fillStyle = color; x.fillText(text.slice(1), cx - wAll / 2 + w0, cy);
  } else { x.fillStyle = color; x.fillText(text, cx, cy); }
  x.restore();
}

// ───────── vignettes: a little picture for each place ─────────
function church(x, cx, cy, s, { tower = true, col = '#efe4cc', roof = '#a8231a', rose = true } = {}) {
  // nave
  x.fillStyle = col; x.fillRect(cx - s * 0.5, cy - s * 0.42, s * 0.78, s * 0.42);
  ink(x, 0.9); x.strokeRect(cx - s * 0.5, cy - s * 0.42, s * 0.78, s * 0.42);
  x.fillStyle = roof; poly(x, [[cx - s * 0.56, cy - s * 0.42], [cx - s * 0.3, cy - s * 0.66], [cx + s * 0.06, cy - s * 0.66], [cx + s * 0.32, cy - s * 0.42]]); x.fill(); ink(x, 0.9); x.stroke();
  // arched windows
  x.fillStyle = '#2a4a8a';
  for (let i = 0; i < 3; i++) { const wx = cx - s * 0.42 + i * s * 0.18; x.beginPath(); x.moveTo(wx, cy - s * 0.08); x.lineTo(wx, cy - s * 0.26); x.arc(wx + s * 0.045, cy - s * 0.26, s * 0.045, Math.PI, 0); x.lineTo(wx + s * 0.09, cy - s * 0.08); x.fill(); }
  if (tower) {
    x.fillStyle = col; x.fillRect(cx + s * 0.22, cy - s * 0.78, s * 0.24, s * 0.78); ink(x, 0.9); x.strokeRect(cx + s * 0.22, cy - s * 0.78, s * 0.24, s * 0.78);
    x.fillStyle = roof; poly(x, [[cx + s * 0.18, cy - s * 0.78], [cx + s * 0.34, cy - s * 1.08], [cx + s * 0.5, cy - s * 0.78]]); x.fill(); ink(x, 0.9); x.stroke();
    if (rose) { x.fillStyle = '#c0281f'; x.beginPath(); x.arc(cx + s * 0.34, cy - s * 0.56, s * 0.07, 0, TAU); x.fill(); ink(x, 0.6); x.stroke(); }
    // a gilt cross
    x.strokeStyle = '#c99a2e'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx + s * 0.34, cy - s * 1.08); x.lineTo(cx + s * 0.34, cy - s * 1.2); x.moveTo(cx + s * 0.29, cy - s * 1.15); x.lineTo(cx + s * 0.39, cy - s * 1.15); x.stroke();
  }
}
function tower(x, cx, cy, w, h, col = '#ece2c8', roof = '#a8231a') {
  x.fillStyle = col; x.fillRect(cx - w / 2, cy - h, w, h); ink(x, 0.8); x.strokeRect(cx - w / 2, cy - h, w, h);
  // crenels
  x.fillStyle = col;
  for (let i = 0; i < 3; i++) { x.fillRect(cx - w / 2 + i * w * 0.38, cy - h - 2.5, w * 0.24, 2.5); x.strokeRect(cx - w / 2 + i * w * 0.38, cy - h - 2.5, w * 0.24, 2.5); }
  if (roof) { x.fillStyle = roof; poly(x, [[cx - w / 2 - 1, cy - h - 2.5], [cx, cy - h - w * 1.1], [cx + w / 2 + 1, cy - h - 2.5]]); x.fill(); ink(x, 0.8); x.stroke(); }
  x.fillStyle = '#2a1a0e'; x.fillRect(cx - w * 0.12, cy - h * 0.55, w * 0.24, h * 0.18);
}
function bell(x, cx, cy, s) {
  x.fillStyle = gold(x, cx - s, cy - s, cx + s, cy + s);
  x.beginPath(); x.moveTo(cx - s * 0.5, cy + s * 0.5); x.quadraticCurveTo(cx - s * 0.45, cy - s * 0.5, cx, cy - s * 0.55); x.quadraticCurveTo(cx + s * 0.45, cy - s * 0.5, cx + s * 0.5, cy + s * 0.5); x.closePath(); x.fill();
  ink(x, 0.7); x.stroke();
}

const VIGNETTE = {
  road(x, cx, cy, rng) {
    // milestones along a road, briars in rows, and a wayside cross
    ink(x, 1.1, 0.7);
    x.strokeStyle = 'rgba(120,80,40,0.65)'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx - 24, cy + 10); x.quadraticCurveTo(cx, cy, cx + 22, cy + 8); x.stroke();
    for (let i = 0; i < 3; i++) { const sx = cx - 16 + i * 14; x.fillStyle = '#cfc6b4'; x.fillRect(sx, cy - 6 + i, 4, 8); ink(x, 0.6); x.strokeRect(sx, cy - 6 + i, 4, 8); }
    for (let r = 0; r < 3; r++) for (let i = 0; i < 5; i++) { const bx = cx - 22 + i * 10, by = cy + 16 + r * 5; x.strokeStyle = '#2f6a28'; x.lineWidth = 1; x.beginPath(); x.arc(bx, by, 3, Math.PI, TAU); x.stroke(); x.fillStyle = '#a8231a'; x.fillRect(bx - 0.6, by - 3.6, 1.2, 1.2); }
    x.fillStyle = '#d8d0bc'; x.fillRect(cx + 14, cy - 20, 3, 18); x.fillRect(cx + 9, cy - 15, 13, 3); ink(x, 0.7); x.strokeRect(cx + 14, cy - 20, 3, 18); x.strokeRect(cx + 9, cy - 15, 13, 3);
  },
  hollow(x, cx, cy, rng) {
    // a great hollow oak with a wild man in it
    x.fillStyle = '#6a4220'; poly(x, [[cx - 9, cy + 8], [cx - 6, cy - 12], [cx + 6, cy - 12], [cx + 10, cy + 8]]); x.fill(); ink(x, 0.9); x.stroke();
    x.fillStyle = '#1a0f06'; x.beginPath(); x.ellipse(cx, cy - 1, 3.5, 6, 0, 0, TAU); x.fill();
    x.fillStyle = '#c8a070'; x.beginPath(); x.arc(cx, cy - 3, 1.8, 0, TAU); x.fill();
    for (const [dx, dy, r] of [[-12, -18, 10], [0, -24, 12], [12, -18, 10], [-6, -12, 8], [7, -12, 8]]) { x.fillStyle = '#3f7a2e'; x.beginPath(); x.arc(cx + dx, cy + dy, r, 0, TAU); x.fill(); }
    ink(x, 0.8);
    for (const [dx, dy, r] of [[-12, -18, 10], [0, -24, 12], [12, -18, 10]]) { x.beginPath(); x.arc(cx + dx, cy + dy, r, Math.PI * 0.9, Math.PI * 2.1); x.stroke(); }
    x.strokeStyle = 'rgba(255,250,210,0.45)'; x.lineWidth = 0.8; x.beginPath(); x.arc(cx - 3, cy - 27, 6, Math.PI * 1.1, Math.PI * 1.6); x.stroke();
    x.strokeStyle = '#6a4220'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 9, cy + 8); x.lineTo(cx - 16, cy + 11); x.moveTo(cx + 10, cy + 8); x.lineTo(cx + 17, cy + 12); x.stroke();
  },
  cathedral(x, cx, cy, rng) {
    church(x, cx + 3, cy + 8, 40, { col: '#e6dcc0' });
    // the wood has taken it back
    for (const [dx, dy, r] of [[-20, -10, 8], [-8, -22, 9], [16, -26, 7], [24, -6, 8], [-24, 4, 6]]) { x.fillStyle = 'rgba(63,122,46,0.85)'; x.beginPath(); x.arc(cx + dx, cy + dy, r, 0, TAU); x.fill(); ink(x, 0.6, 0.8); x.beginPath(); x.arc(cx + dx, cy + dy, r, Math.PI, TAU); x.stroke(); }
    x.strokeStyle = '#2f6a28'; x.lineWidth = 1;
    for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(cx - 18 + i * 7, cy + 8); x.bezierCurveTo(cx - 22 + i * 7, cy - 2, cx - 10 + i * 7, cy - 8, cx - 14 + i * 7, cy - 16); x.stroke(); }
    // a crown upon the altar
    x.fillStyle = gold(x, cx - 6, cy - 40, cx + 6, cy - 32);
    poly(x, [[cx - 6, cy - 31], [cx - 6, cy - 37], [cx - 3, cy - 34], [cx, cy - 39], [cx + 3, cy - 34], [cx + 6, cy - 37], [cx + 6, cy - 31]]); x.fill(); ink(x, 0.6); x.stroke();
  },
  strand(x, cx, cy, rng) {
    // a strand of fused glass, gulls, wrack
    x.fillStyle = 'rgba(200,225,235,0.8)'; x.beginPath(); x.ellipse(cx, cy + 4, 22, 9, -0.1, 0, TAU); x.fill(); ink(x, 0.7, 0.7); x.stroke();
    for (let i = 0; i < 9; i++) { const gx = cx - 16 + rng() * 32, gy = cy + rng() * 9; x.fillStyle = 'rgba(255,255,255,0.9)'; poly(x, [[gx, gy - 2], [gx + 1.2, gy], [gx, gy + 2], [gx - 1.2, gy]]); x.fill(); }
    ink(x, 0.8);
    for (const [gx, gy] of [[cx - 10, cy - 16], [cx + 4, cy - 22], [cx + 14, cy - 13]]) { x.beginPath(); x.moveTo(gx - 4, gy + 1); x.quadraticCurveTo(gx - 2, gy - 2, gx, gy); x.quadraticCurveTo(gx + 2, gy - 2, gx + 4, gy + 1); x.stroke(); }
    // a crab
    x.fillStyle = '#b8402a'; x.beginPath(); x.ellipse(cx + 12, cy + 12, 4, 2.6, 0, 0, TAU); x.fill(); ink(x, 0.5); x.stroke();
  },
  cloister(x, cx, cy, rng) {
    // an arcade standing in sea-water
    x.fillStyle = '#e6dcc0'; x.fillRect(cx - 22, cy - 18, 44, 20); ink(x, 0.9); x.strokeRect(cx - 22, cy - 18, 44, 20);
    x.fillStyle = '#a8231a'; poly(x, [[cx - 25, cy - 18], [cx - 18, cy - 26], [cx + 18, cy - 26], [cx + 25, cy - 18]]); x.fill(); ink(x, 0.9); x.stroke();
    x.fillStyle = '#26406e';
    for (let i = 0; i < 5; i++) { const ax = cx - 19 + i * 8.5; x.beginPath(); x.moveTo(ax, cy + 2); x.lineTo(ax, cy - 9); x.arc(ax + 2.8, cy - 9, 2.8, Math.PI, 0); x.lineTo(ax + 5.6, cy + 2); x.fill(); }
    x.fillStyle = 'rgba(70,130,150,0.7)'; x.fillRect(cx - 26, cy - 4, 52, 10);
    for (let i = 0; i < 3; i++) waveRow(x, cx - 26, cx + 26, cy - 1 + i * 3, 6, 0.6);
  },
  abbey(x, cx, cy, rng) {
    // an abbey tower rising out of the sea, its bell still hanging
    tower(x, cx, cy + 4, 14, 34, '#e0d8c4', '#7a1a14');
    x.fillStyle = '#1a2a3a'; x.beginPath(); x.moveTo(cx - 4, cy - 18); x.lineTo(cx - 4, cy - 23); x.arc(cx, cy - 23, 4, Math.PI, 0); x.lineTo(cx + 4, cy - 18); x.fill();
    bell(x, cx, cy - 20, 5);
    church(x, cx + 16, cy + 6, 22, { tower: false, col: '#d8d0bc', roof: '#7a1a14' });
    x.fillStyle = 'rgba(60,120,130,0.8)'; x.fillRect(cx - 18, cy - 2, 44, 12);
    for (let i = 0; i < 4; i++) waveRow(x, cx - 18, cx + 26, cy + 1 + i * 3, 6, 0.65);
  },
  pass(x, cx, cy, rng) {
    mountain(x, cx - 16, cy + 6, 22, rng, { col: '#a89a8a', snow: false });
    mountain(x, cx + 17, cy + 6, 24, rng, { col: '#a89a8a' });
    // the pass-gate
    x.fillStyle = '#c8bca4'; x.fillRect(cx - 7, cy - 10, 14, 16); ink(x, 0.9); x.strokeRect(cx - 7, cy - 10, 14, 16);
    x.fillStyle = '#1a0f06'; x.beginPath(); x.moveTo(cx - 3.5, cy + 6); x.lineTo(cx - 3.5, cy - 2); x.arc(cx, cy - 2, 3.5, Math.PI, 0); x.lineTo(cx + 3.5, cy + 6); x.fill();
    x.fillStyle = '#c0281f'; poly(x, [[cx, cy - 10], [cx, cy - 20], [cx + 8, cy - 17], [cx, cy - 14]]); x.fill(); ink(x, 0.6); x.beginPath(); x.moveTo(cx, cy - 10); x.lineTo(cx, cy - 21); x.stroke();
    for (let i = 0; i < 14; i++) { x.fillStyle = 'rgba(110,100,95,0.55)'; x.beginPath(); x.arc(cx - 24 + rng() * 48, cy - 26 + rng() * 30, 0.9, 0, TAU); x.fill(); }
  },
  bellows(x, cx, cy, rng) {
    // great bellows, chimneys and fire
    for (const dx of [-14, 0, 14]) {
      x.fillStyle = '#7a5434'; poly(x, [[cx + dx - 5, cy + 6], [cx + dx - 6, cy - 4], [cx + dx, cy - 9], [cx + dx + 6, cy - 4], [cx + dx + 5, cy + 6]]); x.fill(); ink(x, 0.8); x.stroke();
      ink(x, 0.5, 0.8); for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(cx + dx - 5, cy - 2 + k * 3); x.lineTo(cx + dx + 5, cy - 2 + k * 3); x.stroke(); }
    }
    for (const dx of [-8, 8]) {
      x.fillStyle = '#5a4a44'; x.fillRect(cx + dx - 2.5, cy - 26, 5, 18); ink(x, 0.7); x.strokeRect(cx + dx - 2.5, cy - 26, 5, 18);
      x.fillStyle = '#ff7a2a'; x.beginPath(); x.moveTo(cx + dx - 2.5, cy - 26); x.quadraticCurveTo(cx + dx - 3, cy - 33, cx + dx, cy - 37); x.quadraticCurveTo(cx + dx + 3, cy - 32, cx + dx + 2.5, cy - 26); x.fill();
      x.fillStyle = '#ffd36a'; x.beginPath(); x.arc(cx + dx, cy - 29, 1.4, 0, TAU); x.fill();
    }
  },
  forge(x, cx, cy, rng) {
    // the mountain-city of Kharnhold, the Forge's mouth aglow
    mountain(x, cx, cy + 8, 40, rng, { col: '#9a8a7a', lava: true });
    x.fillStyle = '#2a120a'; x.beginPath(); x.moveTo(cx - 8, cy + 8); x.lineTo(cx - 8, cy - 2); x.arc(cx, cy - 2, 8, Math.PI, 0); x.lineTo(cx + 8, cy + 8); x.fill();
    const g = x.createRadialGradient(cx, cy + 2, 0, cx, cy + 2, 12); g.addColorStop(0, 'rgba(255,220,120,1)'); g.addColorStop(0.5, 'rgba(255,110,30,0.85)'); g.addColorStop(1, 'rgba(160,30,10,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy + 2, 12, 0, TAU); x.fill();
    for (const dx of [-22, 20]) tower(x, cx + dx, cy + 12, 8, 16, '#c8bca4', '#7a1a14');
    // the anvil
    x.fillStyle = '#3a3a40'; poly(x, [[cx - 6, cy + 14], [cx + 6, cy + 14], [cx + 4, cy + 11], [cx + 8, cy + 9], [cx - 8, cy + 9], [cx - 4, cy + 11]]); x.fill(); ink(x, 0.5); x.stroke();
  },
  stair(x, cx, cy, rng) {
    // the Pilgrim Stair zig-zagging up, golden lions on the landings
    x.strokeStyle = '#f2ead6'; x.lineWidth = 5; x.lineJoin = 'round';
    const zz = [[cx - 18, cy + 14], [cx + 10, cy + 6], [cx - 12, cy - 4], [cx + 12, cy - 14], [cx - 2, cy - 22]];
    poly(x, zz, false); x.stroke();
    ink(x, 0.7); poly(x, zz, false); x.save(); x.lineWidth = 6.4; x.globalCompositeOperation = 'destination-over'; x.stroke(); x.restore();
    ink(x, 0.4, 0.7);
    for (let i = 0; i < zz.length - 1; i++) for (let k = 1; k < 6; k++) { const t = k / 6, px = zz[i][0] + (zz[i + 1][0] - zz[i][0]) * t, py = zz[i][1] + (zz[i + 1][1] - zz[i][1]) * t; x.beginPath(); x.moveTo(px - 1, py - 2.2); x.lineTo(px + 1, py + 2.2); x.stroke(); }
    for (const [lx, ly] of zz.slice(0, 4)) { x.fillStyle = gold(x, lx - 3, ly - 6, lx + 3, ly); x.beginPath(); x.ellipse(lx, ly - 3, 2.6, 3.2, 0, 0, TAU); x.fill(); ink(x, 0.5); x.stroke(); }
  },
  hall(x, cx, cy, rng) {
    // the long gallery of gilded saints
    x.fillStyle = '#ece2c8'; x.fillRect(cx - 22, cy - 14, 44, 18); ink(x, 0.9); x.strokeRect(cx - 22, cy - 14, 44, 18);
    x.fillStyle = '#2a4a8a'; poly(x, [[cx - 25, cy - 14], [cx - 20, cy - 22], [cx + 20, cy - 22], [cx + 25, cy - 14]]); x.fill(); ink(x, 0.9); x.stroke();
    for (let i = 0; i < 5; i++) {
      const sx = cx - 17 + i * 8.5;
      x.fillStyle = gold(x, sx - 3, cy - 12, sx + 3, cy + 2);
      x.beginPath(); x.moveTo(sx - 3, cy + 2); x.lineTo(sx - 3, cy - 7); x.arc(sx, cy - 7, 3, Math.PI, 0); x.lineTo(sx + 3, cy + 2); x.fill(); ink(x, 0.5); x.stroke();
      x.fillStyle = '#f6e2c0'; x.beginPath(); x.arc(sx, cy - 7, 1.3, 0, TAU); x.fill();
    }
  },
  spire(x, cx, cy, rng) {
    // the Sunspire: the tallest thing in Albryn, catching the first light
    const g = x.createRadialGradient(cx, cy - 46, 0, cx, cy - 46, 30);
    g.addColorStop(0, 'rgba(255,240,170,0.9)'); g.addColorStop(1, 'rgba(255,220,120,0)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, cy - 46, 30, 0, TAU); x.fill();
    x.strokeStyle = 'rgba(212,165,58,0.8)'; x.lineWidth = 0.8;
    for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * 8, cy - 46 + Math.sin(a) * 8); x.lineTo(cx + Math.cos(a) * (i % 2 ? 18 : 25), cy - 46 + Math.sin(a) * (i % 2 ? 18 : 25)); x.stroke(); }
    // tower in stages
    const st = [[14, 18], [11, 16], [8, 14]];
    let y = cy + 10;
    for (const [w, hh] of st) { x.fillStyle = '#f4ecd8'; x.fillRect(cx - w / 2, y - hh, w, hh); ink(x, 0.8); x.strokeRect(cx - w / 2, y - hh, w, hh); x.fillStyle = '#2a4a8a'; x.fillRect(cx - 1.5, y - hh * 0.75, 3, hh * 0.45); y -= hh; }
    x.fillStyle = gold(x, cx - 5, y - 24, cx + 5, y);
    poly(x, [[cx - 5, y], [cx, y - 26], [cx + 5, y]]); x.fill(); ink(x, 0.8); x.stroke();
    x.fillStyle = gold(x, cx - 4, y - 32, cx + 4, y - 26); x.beginPath(); x.arc(cx, y - 29, 3, 0, TAU); x.fill(); ink(x, 0.5); x.stroke();
    bell(x, cx, cy - 15, 4);
  },
  lake(x, cx, cy, rng) {
    // Wightmere: black water ringed with barrows, every door open
    x.fillStyle = '#1e2026'; x.beginPath(); x.ellipse(cx - 2, cy + 2, 18, 8, 0, 0, TAU); x.fill(); ink(x, 0.8); x.stroke();
    x.strokeStyle = 'rgba(160,170,200,0.35)'; x.lineWidth = 0.6; for (let i = 0; i < 3; i++) { x.beginPath(); x.moveTo(cx - 12 + i * 6, cy + i * 2); x.lineTo(cx - 6 + i * 6, cy + i * 2); x.stroke(); }
    for (const [dx, dy] of [[-20, -10], [0, -14], [20, -8], [22, 12]]) {
      x.fillStyle = '#7a8a5a'; x.beginPath(); x.ellipse(cx + dx, cy + dy, 9, 5, 0, Math.PI, TAU); x.fill(); ink(x, 0.7); x.stroke();
      x.fillStyle = '#120a06'; x.fillRect(cx + dx - 1.6, cy + dy - 3.2, 3.2, 3.2);
    }
  },
  deadwood(x, cx, cy, rng) {
    for (const [dx, dy, s] of [[-14, 6, 18], [-2, 2, 22], [12, 8, 17], [20, -2, 14]]) deadTree(x, cx + dx, cy + dy, s, rng);
    for (let i = 0; i < 12; i++) { const mx = cx - 22 + rng() * 44, my = cy - 24 + rng() * 26; x.fillStyle = 'rgba(250,248,240,0.95)'; x.beginPath(); x.ellipse(mx - 1.2, my, 1.4, 0.9, -0.5, 0, TAU); x.ellipse(mx + 1.2, my, 1.4, 0.9, 0.5, 0, TAU); x.fill(); ink(x, 0.3, 0.7); x.stroke(); }
  },
  barrow(x, cx, cy, rng) {
    // the Ashen Barrow: a great mound, standing stones, a dark door of wings
    x.fillStyle = '#7a7a62'; x.beginPath(); x.ellipse(cx, cy + 6, 24, 15, 0, Math.PI, TAU); x.fill(); ink(x, 1); x.stroke();
    ink(x, 0.4, 0.6); for (let i = 1; i < 4; i++) { x.beginPath(); x.ellipse(cx, cy + 6, 24 - i * 5, 15 - i * 3.6, 0, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
    x.fillStyle = '#0a0604'; x.beginPath(); x.moveTo(cx - 4.5, cy + 6); x.lineTo(cx - 4.5, cy - 1); x.arc(cx, cy - 1, 4.5, Math.PI, 0); x.lineTo(cx + 4.5, cy + 6); x.fill();
    x.fillStyle = 'rgba(200,180,255,0.8)'; for (const [mx, my] of [[cx - 1.5, cy], [cx + 1.8, cy + 2]]) { x.beginPath(); x.arc(mx, my, 0.8, 0, TAU); x.fill(); }
    for (const dx of [-30, -26, 26, 31]) { x.fillStyle = '#b8b0a0'; x.fillRect(cx + dx - 1.8, cy - 4, 3.6, 10); ink(x, 0.6); x.strokeRect(cx + dx - 1.8, cy - 4, 3.6, 10); }
  },
  chains(x, cx, cy, rng) {
    // five chains plunging into a crack in the earth
    x.fillStyle = '#120a0c'; poly(x, [[cx - 20, cy + 8], [cx - 8, cy + 2], [cx + 4, cy + 6], [cx + 20, cy + 1], [cx + 10, cy + 12], [cx - 10, cy + 13]]); x.fill(); ink(x, 0.8); x.stroke();
    for (let k = 0; k < 5; k++) {
      const sx = cx - 22 + k * 11, ex = cx - 8 + k * 4;
      for (let i = 0; i < 6; i++) {
        const t = i / 6, px = sx + (ex - sx) * t, py = cy - 26 + t * 32;
        x.strokeStyle = '#6a6470'; x.lineWidth = 1.4; x.beginPath(); x.ellipse(px, py, i % 2 ? 1.4 : 2.6, i % 2 ? 2.8 : 1.8, 0, 0, TAU); x.stroke();
      }
    }
  },
  tombs(x, cx, cy, rng) {
    // five effigies beneath an arcade
    x.fillStyle = '#3a3036'; x.fillRect(cx - 24, cy - 16, 48, 24); ink(x, 0.9); x.strokeRect(cx - 24, cy - 16, 48, 24);
    for (let i = 0; i < 5; i++) {
      const tx = cx - 19 + i * 9.5;
      x.fillStyle = '#5a4e56'; x.beginPath(); x.moveTo(tx - 4, cy - 16); x.lineTo(tx - 4, cy - 20); x.arc(tx, cy - 20, 4, Math.PI, 0); x.lineTo(tx + 4, cy - 16); x.fill(); ink(x, 0.6); x.stroke();
      x.fillStyle = '#cfc6b8'; x.fillRect(tx - 3, cy - 10, 6, 15); ink(x, 0.5); x.strokeRect(tx - 3, cy - 10, 6, 15);
      x.fillStyle = '#e8dfcf'; x.beginPath(); x.arc(tx, cy - 8, 2, 0, TAU); x.fill();
      x.strokeStyle = 'rgba(212,165,58,0.9)'; x.lineWidth = 0.7; x.beginPath(); x.arc(tx, cy - 8, 3, 0, TAU); x.stroke();
    }
  },
  abyss(x, cx, cy, rng) {
    // the pit at the bottom of the world, an eclipsed sun above it
    const g = x.createRadialGradient(cx, cy + 4, 4, cx, cy + 4, 46);
    g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(0.55, 'rgba(14,4,12,0.95)'); g.addColorStop(1, 'rgba(40,10,30,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy + 4, 46, 26, 0, 0, TAU); x.fill();
    ink(x, 1.1); x.beginPath(); x.ellipse(cx, cy + 4, 30, 15, 0, 0, TAU); x.stroke();
    ink(x, 0.5, 0.7);
    for (let i = 0; i < 18; i++) { const a = (i / 18) * TAU; x.beginPath(); x.moveTo(cx + Math.cos(a) * 30, cy + 4 + Math.sin(a) * 15); x.lineTo(cx + Math.cos(a) * (36 + rng() * 6), cy + 4 + Math.sin(a) * (19 + rng() * 4)); x.stroke(); }
    // five chains converging on the shackle
    for (let k = 0; k < 5; k++) {
      const a = Math.PI + (k / 4) * Math.PI, sx = cx + Math.cos(a) * 44, sy = cy + 4 + Math.sin(a) * 30;
      for (let i = 0; i < 7; i++) { const t = i / 7, px = sx + (cx - sx) * t, py = sy + (cy + 4 - sy) * t; x.strokeStyle = 'rgba(110,100,115,0.85)'; x.lineWidth = 1.1; x.beginPath(); x.ellipse(px, py, i % 2 ? 1.2 : 2.2, i % 2 ? 2.2 : 1.3, Math.atan2(cy - sy, cx - sx), 0, TAU); x.stroke(); }
    }
    // the eclipse
    const sy = cy - 30;
    const cg = x.createRadialGradient(cx, sy, 6, cx, sy, 20);
    cg.addColorStop(0, 'rgba(255,230,170,0.95)'); cg.addColorStop(0.45, 'rgba(255,150,80,0.55)'); cg.addColorStop(1, 'rgba(160,40,120,0)');
    x.fillStyle = cg; x.beginPath(); x.arc(cx, sy, 20, 0, TAU); x.fill();
    x.fillStyle = '#050205'; x.beginPath(); x.arc(cx, sy, 8, 0, TAU); x.fill();
    ink(x, 0.6); x.stroke();
  },
};

// ───────── marginalia ─────────
function windHead(x, cx, cy, dir, rng, name) {
  // a puffing wind-face among clouds, blowing across the sea
  x.save();
  x.translate(cx, cy); x.scale(1.35, 1.35); x.translate(-cx, -cy);
  for (const [dx, dy, r] of [[-8, -4, 7], [-2, -8, 8], [6, -5, 7], [-10, 3, 6]]) { x.fillStyle = '#eef0f2'; x.beginPath(); x.arc(cx + dx * dir, cy + dy, r, 0, TAU); x.fill(); ink(x, 0.6, 0.8); x.beginPath(); x.arc(cx + dx * dir, cy + dy, r, Math.PI * 0.9, Math.PI * 2.1); x.stroke(); }
  x.fillStyle = '#f0d0b0'; x.beginPath(); x.arc(cx, cy, 7, 0, TAU); x.fill(); ink(x, 0.8); x.stroke();
  // puffed cheeks, eye, pursed lips
  x.fillStyle = 'rgba(200,90,80,0.45)'; x.beginPath(); x.arc(cx + 3 * dir, cy + 2, 2.6, 0, TAU); x.fill();
  ink(x, 0.6); x.beginPath(); x.arc(cx + 2 * dir, cy - 2, 0.9, 0, TAU); x.stroke();
  x.beginPath(); x.moveTo(cx - 3 * dir, cy - 4); x.quadraticCurveTo(cx, cy - 6, cx + 4 * dir, cy - 4); x.stroke();
  x.fillStyle = '#7a1a14'; x.beginPath(); x.arc(cx + 6.5 * dir, cy + 2, 1.2, 0, TAU); x.fill();
  // the blowing
  ink(x, 0.5, 0.55);
  for (let i = -1; i <= 1; i++) { x.beginPath(); x.moveTo(cx + 8 * dir, cy + 2 + i * 2); x.quadraticCurveTo(cx + 22 * dir, cy + 2 + i * 5, cx + 36 * dir, cy + 4 + i * 8); x.stroke(); }
  if (name) label(x, name, cx, cy + 15, { size: 6.5, font: 'IM Fell English', weight: 400, color: VERMILION, italic: true, halo: null });
  x.restore();
}
// a ribbon around a centreline, widths from w0 to w1
function ribbon(pts, w0, w1) {
  const L = [], R = [], n = pts.length;
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let tx = b[0] - a[0], ty = b[1] - a[1]; const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l;
    const w = (w0 + (w1 - w0) * (i / (n - 1))) / 2;
    L.push([pts[i][0] - ty * w, pts[i][1] + tx * w]); R.push([pts[i][0] + ty * w, pts[i][1] - tx * w]);
  }
  return { L, R, poly: L.concat(R.slice().reverse()) };
}
function polyP(pts) { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (const q of pts) p.lineTo(q[0], q[1]); p.closePath(); return p; }
function scaledBody(x, rb, col, seed) {
  const p = polyP(rb.poly);
  washPath(x, p, col, 0.95, 0.5, 0.4);
  x.save(); x.clip(p);
  // pale belly along one edge, scales as little ink arcs
  x.strokeStyle = 'rgba(230,220,160,0.75)'; x.lineWidth = 1.4; x.beginPath(); rb.R.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.stroke();
  x.strokeStyle = rgba(INK, 0.55); x.lineWidth = 0.4;
  for (let i = 1; i < rb.L.length - 1; i += 1) { const m = [(rb.L[i][0] * 2 + rb.R[i][0]) / 3, (rb.L[i][1] * 2 + rb.R[i][1]) / 3]; x.beginPath(); x.arc(m[0], m[1], 1.3, 0.2, Math.PI - 0.2); x.stroke(); }
  x.restore();
  quill(x, rb.L, 0.9, { seed, jit: 0.12, step: 1.5 });
  quill(x, rb.R, 0.7, { seed: seed + 1, jit: 0.12, step: 1.5 });
}
// a sea-serpent coiling through the waves: neck rearing, humps, a tail curled into a knot
function serpent(x, x0, y0, L, rng) {
  const col = '#3d7a4a';
  // humps
  for (let k = 0; k < 3; k++) {
    const hx = x0 + L * (0.34 + k * 0.2), r = L * 0.075 * (1 - k * 0.12);
    const c = circlePts(hx, y0, r, r * 1.15, 12, Math.PI, TAU);
    scaledBody(x, ribbon(c, 5.2 - k * 0.8, 4.4 - k * 0.8), col, 40 + k);
    // a crest of red fins along the hump
    for (let i = 3; i < 11; i += 2) { const q = c[i], a = Math.atan2(q[1] - y0, q[0] - hx); x.fillStyle = VERMILION; x.beginPath(); x.moveTo(q[0] + Math.cos(a) * 2.5, q[1] + Math.sin(a) * 2.5); x.lineTo(q[0] + Math.cos(a - 0.3) * 6, q[1] + Math.sin(a - 0.3) * 6); x.lineTo(q[0] + Math.cos(a + 0.25) * 2.5, q[1] + Math.sin(a + 0.25) * 2.5); x.fill(); }
  }
  // the tail rises and curls into a knot
  const tx = x0 + L * 0.95, tail = [];
  for (let i = 0; i <= 26; i++) { const t = i / 26, a = Math.PI + t * TAU * 1.15, rr = 7 * (1 - t * 0.7); tail.push([tx + Math.cos(a) * rr + t * 2, y0 - 7 - Math.sin(a) * rr - t * 6]); }
  tail.unshift([tx - 7, y0]);
  scaledBody(x, ribbon(tail, 4.4, 0.8), col, 50);
  // the neck rears out of the water to a dragon's head
  const neck = [[x0 + L * 0.2, y0], [x0 + L * 0.16, y0 - 8], [x0 + L * 0.2, y0 - 16], [x0 + L * 0.13, y0 - 24], [x0 + L * 0.06, y0 - 26]];
  const nk = [];
  for (let i = 0; i < neck.length - 1; i++) for (let k = 0; k < 4; k++) { const t = k / 4; nk.push([neck[i][0] + (neck[i + 1][0] - neck[i][0]) * t, neck[i][1] + (neck[i + 1][1] - neck[i][1]) * t]); }
  nk.push(neck[neck.length - 1]);
  scaledBody(x, ribbon(nk, 6.4, 4.2), col, 60);
  const hx = x0 + L * 0.06, hy = y0 - 26;
  const head = [[hx + 3, hy - 3], [hx - 2, hy - 4.5], [hx - 9, hy - 3], [hx - 13, hy - 1.5], [hx - 7, hy - 0.6], [hx - 12, hy + 2.6], [hx - 6, hy + 2.4], [hx + 1, hy + 3]];
  washPath(x, polyP(head), col, 0.95, 0.4, 0.3);
  quill(x, head.concat([head[0]]), 0.9, { seed: 61, jit: 0.1, step: 1.2 });
  x.fillStyle = '#c0281f'; x.beginPath(); x.moveTo(hx - 9, hy + 0.8); x.lineTo(hx - 17, hy - 1); x.lineTo(hx - 15, hy + 0.8); x.lineTo(hx - 17, hy + 2.6); x.closePath(); x.fill();
  x.fillStyle = '#f2c94c'; x.beginPath(); x.arc(hx - 3, hy - 2, 1.1, 0, TAU); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(hx - 3, hy - 2, 0.45, 0, TAU); x.fill();
  // ear and horn
  x.fillStyle = VERMILION; poly(x, [[hx, hy - 4], [hx + 5, hy - 10], [hx + 3, hy - 3]]); x.fill(); quill(x, [[hx, hy - 4], [hx + 5, hy - 10], [hx + 3, hy - 3]], 0.5, { seed: 62, jit: 0.05, step: 1 });
  // waves breaking over the body at the waterline
  for (let px = x0 + 2; px < x0 + L + 6; px += 5) { x.strokeStyle = 'rgba(235,242,250,0.85)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(px, y0 + 1); x.quadraticCurveTo(px + 1.5, y0 - 2.2, px + 3, y0 + 0.2); x.quadraticCurveTo(px + 3.6, y0 + 1.4, px + 5, y0 + 1); x.stroke(); }
}
function ship(x, cx, cy, s) {
  // a cog under a cross-marked sail
  x.fillStyle = '#7a4a24'; poly(x, [[cx - s * 0.5, cy - s * 0.1], [cx + s * 0.5, cy - s * 0.1], [cx + s * 0.36, cy + s * 0.14], [cx - s * 0.36, cy + s * 0.14]]); x.fill(); ink(x, 0.8); x.stroke();
  ink(x, 0.9); x.beginPath(); x.moveTo(cx, cy - s * 0.1); x.lineTo(cx, cy - s * 0.85); x.stroke();
  x.fillStyle = '#f2ead6'; poly(x, [[cx - s * 0.3, cy - s * 0.78], [cx + s * 0.3, cy - s * 0.78], [cx + s * 0.34, cy - s * 0.24], [cx - s * 0.34, cy - s * 0.24]]); x.fill(); ink(x, 0.7); x.stroke();
  x.strokeStyle = VERMILION; x.lineWidth = 1.6; x.beginPath(); x.moveTo(cx, cy - s * 0.7); x.lineTo(cx, cy - s * 0.3); x.moveTo(cx - s * 0.18, cy - s * 0.52); x.lineTo(cx + s * 0.18, cy - s * 0.52); x.stroke();
  x.fillStyle = VERMILION; poly(x, [[cx, cy - s * 0.85], [cx + s * 0.22, cy - s * 0.8], [cx, cy - s * 0.74]]); x.fill();
}
function fish(x, cx, cy, s, dir = 1) {
  x.fillStyle = '#c8c0a8'; x.beginPath(); x.ellipse(cx, cy, s, s * 0.4, 0, 0, TAU); x.fill(); ink(x, 0.6); x.stroke();
  x.fillStyle = '#c8c0a8'; poly(x, [[cx - s * dir, cy], [cx - s * 1.5 * dir, cy - s * 0.45], [cx - s * 1.5 * dir, cy + s * 0.45]]); x.fill(); ink(x, 0.6); x.stroke();
  x.fillStyle = INK; x.beginPath(); x.arc(cx + s * 0.6 * dir, cy - s * 0.08, 0.7, 0, TAU); x.fill();
}
function compass(x, cx, cy, r) {
  x.save();
  x.fillStyle = 'rgba(236,220,178,0.85)'; x.beginPath(); x.arc(cx, cy, r * 1.08, 0, TAU); x.fill();
  ink(x, 0.7); x.beginPath(); x.arc(cx, cy, r * 1.08, 0, TAU); x.stroke(); x.beginPath(); x.arc(cx, cy, r * 0.98, 0, TAU); x.stroke();
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU - Math.PI / 2, long = i % 4 === 0 ? 1 : i % 2 === 0 ? 0.72 : 0.5, w = i % 4 === 0 ? 0.16 : 0.12;
    const tip = [cx + Math.cos(a) * r * long, cy + Math.sin(a) * r * long];
    const l = [cx + Math.cos(a - Math.PI / 2) * r * w, cy + Math.sin(a - Math.PI / 2) * r * w];
    const rr = [cx + Math.cos(a + Math.PI / 2) * r * w, cy + Math.sin(a + Math.PI / 2) * r * w];
    x.fillStyle = i % 4 === 0 ? gold(x, cx - r, cy - r, cx + r, cy + r) : i % 2 === 0 ? AZURE : VERMILION;
    poly(x, [l, tip, [cx, cy]]); x.fill();
    x.fillStyle = i % 4 === 0 ? '#8a5a14' : shade(i % 2 === 0 ? AZURE : VERMILION, -0.35);
    poly(x, [[cx, cy], tip, rr]); x.fill();
    ink(x, 0.5); poly(x, [l, tip, rr, [cx, cy]]); x.stroke();
  }
  x.fillStyle = gold(x, cx - 3, cy - 3, cx + 3, cy + 3); x.beginPath(); x.arc(cx, cy, r * 0.1, 0, TAU); x.fill(); ink(x, 0.5); x.stroke();
  // a fleur-de-lis at north
  const fy = cy - r * 1.22;
  x.fillStyle = VERMILION;
  x.beginPath(); x.moveTo(cx, fy - 6); x.quadraticCurveTo(cx + 3, fy - 2, cx, fy + 3); x.quadraticCurveTo(cx - 3, fy - 2, cx, fy - 6); x.fill();
  x.beginPath(); x.moveTo(cx - 1, fy + 1); x.quadraticCurveTo(cx - 7, fy - 4, cx - 5, fy + 3); x.quadraticCurveTo(cx - 3, fy + 3, cx - 1, fy + 2); x.fill();
  x.beginPath(); x.moveTo(cx + 1, fy + 1); x.quadraticCurveTo(cx + 7, fy - 4, cx + 5, fy + 3); x.quadraticCurveTo(cx + 3, fy + 3, cx + 1, fy + 2); x.fill();
  x.fillRect(cx - 4, fy + 2.5, 8, 1.6);
  x.restore();
}
// ───────── fixed placements of the gilded ornaments (shared with the gold mask) ─────────
const TITLE = { x: 154, y: 31, w: 128, h: 17 };
const COMPASS = { x: 60, y: 652, r: 16 };
const BW = 10; // border width
const BOSSES = [[BW / 2, BW / 2], [W - BW / 2, BW / 2], [BW / 2, H - BW / 2], [W - BW / 2, H - BW / 2]];
for (let y = 220; y < H - 100; y += 220) BOSSES.push([BW / 2, y], [W - BW / 2, y]);

function cartouche(x, text) {
  // a scroll with a ground of burnished gold, tooled with a dotted border, lettered in lapis
  const { x: cx, y: cy, w, h } = TITLE;
  x.save();
  x.fillStyle = '#c9b27a';
  for (const d of [-1, 1]) { const e = [[cx + d * (w / 2 - 6), cy - h / 2 + 4], [cx + d * (w / 2 + 13), cy - h / 2 + 4], [cx + d * (w / 2 + 7), cy + 2], [cx + d * (w / 2 + 13), cy + h / 2 + 4], [cx + d * (w / 2 - 6), cy + h / 2 + 4]]; poly(x, e); x.fill(); quill(x, e.concat([e[0]]), 0.8, { seed: 70 + d, jit: 0.1, step: 1.5 }); }
  const body = new Path2D(); body.moveTo(cx - w / 2, cy - h / 2); body.quadraticCurveTo(cx, cy - h / 2 - 5, cx + w / 2, cy - h / 2); body.lineTo(cx + w / 2, cy + h / 2); body.quadraticCurveTo(cx, cy + h / 2 - 5, cx - w / 2, cy + h / 2); body.closePath();
  x.fillStyle = gold(x, cx - w / 2, cy - h, cx + w / 2, cy + h); x.fill(body);
  x.save(); x.clip(body); x.fillStyle = 'rgba(120,70,10,0.45)'; for (let px = cx - w / 2 + 3; px < cx + w / 2 - 2; px += 2.6) { const top = cy - h / 2 - 5 * (1 - Math.pow((px - cx) / (w / 2), 2)) + 1.8; x.beginPath(); x.arc(px, top, 0.45, 0, TAU); x.arc(px, top + h - 3.4, 0.45, 0, TAU); x.fill(); } x.restore();
  x.lineWidth = 0.9; x.strokeStyle = INK; x.stroke(body);
  label(x, text, cx, cy - 1.4, { size: 11, font: 'Cinzel Decorative', weight: 900, color: AZURE, halo: null, spacing: 1.1 });
  x.restore();
}
function vellum(x, rng) {
  const g = x.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, H * 0.62);
  g.addColorStop(0, '#f2e4bf'); g.addColorStop(1, '#dbc28c');
  x.fillStyle = g; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 150; i++) blot(x, rng() * W, rng() * H, 12 + rng() * 46, rng() < 0.55 ? '#c4a062' : '#fff6dc', 0.05 + rng() * 0.06);
  // the fibres and hair-side flecks of the skin
  x.lineCap = 'round';
  for (let i = 0; i < 3200; i++) {
    const px = rng() * W, py = rng() * H, l = 3 + rng() * 10, a = (rng() - 0.5) * 1.1 + (rng() < 0.25 ? Math.PI / 2 : 0);
    x.strokeStyle = rng() < 0.6 ? 'rgba(125,90,42,0.09)' : 'rgba(255,252,236,0.15)'; x.lineWidth = 0.3 + rng() * 0.3;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + Math.cos(a) * l * 0.5 + (rng() - 0.5) * 2, py + Math.sin(a) * l * 0.5 + (rng() - 0.5) * 2, px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  for (let i = 0; i < 700; i++) { x.fillStyle = 'rgba(105,75,38,0.14)'; x.beginPath(); x.arc(rng() * W, rng() * H, 0.3 + rng() * 0.3, 0, TAU); x.fill(); }
  // ruling in faint plummet, with the prickings that guided it
  for (let y = 24; y < H - 14; y += 33) { x.strokeStyle = 'rgba(150,100,70,0.07)'; x.lineWidth = 0.5; x.beginPath(); x.moveTo(14, y); x.lineTo(W - 14, y); x.stroke(); x.fillStyle = 'rgba(90,60,30,0.3)'; x.beginPath(); x.arc(13, y, 0.5, 0, TAU); x.arc(W - 13, y, 0.5, 0, TAU); x.fill(); }
  for (const vx of [18, W - 18]) { x.strokeStyle = 'rgba(150,100,70,0.1)'; x.beginPath(); x.moveTo(vx, 12); x.lineTo(vx, H - 12); x.stroke(); }
}
function ageing(x, rng) {
  x.save(); x.globalCompositeOperation = 'multiply';
  // foxing
  for (let i = 0; i < 46; i++) { const fx = rng() * W, fy = rng() * H, r = 0.7 + rng() * 2.4; blot(x, fx, fy, r * 3.2, '#b07a40', 0.12); x.fillStyle = 'rgba(140,80,35,0.35)'; x.beginPath(); x.arc(fx, fy, r * 0.6, 0, TAU); x.fill(); }
  // tide-marks of old spills
  for (let i = 0; i < 5; i++) {
    const sx = 30 + rng() * (W - 60), sy = 40 + rng() * (H - 80), r = 10 + rng() * 22, pts = [];
    for (let k = 0; k < 28; k++) { const a = (k / 28) * TAU; pts.push([sx + Math.cos(a) * r * (0.8 + 0.3 * Math.sin(a * 3 + i)), sy + Math.sin(a) * r * (0.8 + 0.25 * Math.cos(a * 2 + i))]); }
    const p = polyP(pts); x.fillStyle = 'rgba(190,150,90,0.07)'; x.fill(p); x.strokeStyle = 'rgba(150,105,55,0.2)'; x.lineWidth = 1; x.stroke(p);
  }
  // the folds the leaf was kept in
  for (const fy of [H / 4, H / 2, (3 * H) / 4]) {
    const g = x.createLinearGradient(0, fy - 7, 0, fy + 7); g.addColorStop(0, 'rgba(120,85,40,0)'); g.addColorStop(0.5, 'rgba(120,85,40,0.12)'); g.addColorStop(1, 'rgba(120,85,40,0)');
    x.fillStyle = g; x.fillRect(0, fy - 7, W, 14);
    x.strokeStyle = 'rgba(90,60,25,0.16)'; x.lineWidth = 0.6; x.beginPath(); x.moveTo(0, fy); x.lineTo(W, fy + 1.5); x.stroke();
  }
  { const g = x.createLinearGradient(W / 2 - 6, 0, W / 2 + 6, 0); g.addColorStop(0, 'rgba(120,85,40,0)'); g.addColorStop(0.5, 'rgba(120,85,40,0.1)'); g.addColorStop(1, 'rgba(120,85,40,0)'); x.fillStyle = g; x.fillRect(W / 2 - 6, 0, 12, H); }
  const vg = x.createRadialGradient(W / 2, H / 2, W * 0.42, W / 2, H / 2, H * 0.6);
  vg.addColorStop(0, 'rgba(120,80,30,0)'); vg.addColorStop(1, 'rgba(120,80,30,0.35)');
  x.fillStyle = vg; x.fillRect(0, 0, W, H);
  x.restore();
  // a light crease beside each fold
  for (const fy of [H / 4, H / 2, (3 * H) / 4]) { x.strokeStyle = 'rgba(255,250,230,0.22)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(0, fy + 1.2); x.lineTo(W, fy + 2.7); x.stroke(); }
}
// ───────── the border: lapis and vermilion baguette, a gilded vine, bosses and marginal beasts ─────────
function border(x) {
  x.save();
  x.fillStyle = gold(x, 0, 0, W, H);
  x.fillRect(0, 0, W, 2.2); x.fillRect(0, H - 2.2, W, 2.2); x.fillRect(0, 0, 2.2, H); x.fillRect(W - 2.2, 0, 2.2, H);
  const b0 = 2.2, bw = BW - 3.2;
  const seg = 44;
  const bar = (horiz, fixed, len) => {
    for (let i = 0; i * seg < len; i++) {
      x.fillStyle = i % 2 ? '#8e1e17' : '#1f3a86';
      const a = i * seg, l = Math.min(seg, len - a);
      if (horiz) x.fillRect(a, fixed, l, bw); else x.fillRect(fixed, a, bw, l);
    }
    // a gilded vine winding along the bar, with trefoil leaves
    x.strokeStyle = '#e0b955'; x.lineWidth = 0.7; x.beginPath();
    const mid = fixed + bw / 2;
    for (let t = 0; t <= len; t += 2) { const o = Math.sin(t * 0.24) * bw * 0.3; horiz ? (t ? x.lineTo(t, mid + o) : x.moveTo(t, mid + o)) : (t ? x.lineTo(mid + o, t) : x.moveTo(mid + o, t)); }
    x.stroke();
    for (let t = 6.5; t < len; t += 13.1) {
      const o = Math.sin(t * 0.24) * bw * 0.3, side = Math.cos(t * 0.24) > 0 ? -1 : 1;
      const lx = horiz ? t : mid + o + side * 1.6, ly = horiz ? mid + o + side * 1.6 : t;
      x.fillStyle = (Math.round(t / 13.1) % 3) === 0 ? '#f4ecd8' : '#e0b955';
      for (const [dx, dy] of [[0, -0.9], [-0.8, 0.5], [0.8, 0.5]]) { x.beginPath(); x.arc(lx + dx, ly + dy, 0.75, 0, TAU); x.fill(); }
    }
  };
  bar(true, b0, W); bar(true, H - b0 - bw, W); bar(false, b0, H); bar(false, W - b0 - bw, H);
  x.fillStyle = gold(x, 0, 0, W, H);
  x.fillRect(BW - 1, BW - 1, W - 2 * BW + 2, 1); x.fillRect(BW - 1, H - BW, W - 2 * BW + 2, 1); x.fillRect(BW - 1, BW - 1, 1, H - 2 * BW + 2); x.fillRect(W - BW, BW - 1, 1, H - 2 * BW + 2);
  x.strokeStyle = INK; x.lineWidth = 0.7; x.strokeRect(BW - 0.5, BW - 0.5, W - 2 * BW + 1, H - 2 * BW + 1); x.strokeRect(0.4, 0.4, W - 0.8, H - 0.8);
  for (const [cx, cy] of BOSSES) {
    const big = cx < BW && cy < BW || cx > W - BW && cy < BW || cy > H - BW;
    const r = big ? 6.6 : 4.6;
    x.fillStyle = gold(x, cx - r, cy - r, cx + r, cy + r); x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); x.lineWidth = 0.7; x.strokeStyle = INK; x.stroke();
    x.fillStyle = VERMILION; for (let k = 0; k < 4; k++) { const a = (k / 4) * TAU + Math.PI / 4; x.beginPath(); x.arc(cx + Math.cos(a) * r * 0.36, cy + Math.sin(a) * r * 0.36, r * 0.3, 0, TAU); x.fill(); }
    x.fillStyle = '#fff3c0'; x.beginPath(); x.arc(cx, cy, r * 0.18, 0, TAU); x.fill();
  }
  x.restore();
  drolleries(x);
}
function drolleries(x) {
  // a wyvern clambering over the west border
  {
    const cx = 15, cy = 312;
    const body = ribbon([[cx - 4, cy + 14], [cx + 2, cy + 8], [cx + 6, cy + 2], [cx + 8, cy - 5], [cx + 13, cy - 9]], 5.5, 2.6);
    scaledBody(x, body, '#4f8a3b', 81);
    const tail = []; for (let i = 0; i <= 16; i++) { const t = i / 16, a = t * TAU * 1.1; tail.push([cx - 4 - t * 3 + Math.cos(a) * 4 * (1 - t * 0.5), cy + 18 + t * 6 + Math.sin(a) * 4 * (1 - t * 0.5)]); }
    tail.unshift([cx - 4, cy + 14]);
    scaledBody(x, ribbon(tail, 3.6, 0.6), '#4f8a3b', 82);
    const wing = [[cx + 4, cy + 3], [cx + 15, cy - 1], [cx + 19, cy + 6], [cx + 15, cy + 6], [cx + 16, cy + 11], [cx + 11, cy + 9], [cx + 8, cy + 12]];
    washPath(x, polyP(wing), '#b5281e', 0.9, 0.4, 0.3); quill(x, wing.concat([wing[0]]), 0.6, { seed: 83, jit: 0.08, step: 1.2 });
    const hx = cx + 14, hy = cy - 10, head = [[hx - 2, hy + 2], [hx + 3, hy - 2], [hx + 8, hy - 1], [hx + 4, hy + 1], [hx + 8, hy + 2.6], [hx + 2, hy + 3.4]];
    washPath(x, polyP(head), '#4f8a3b', 0.95, 0.3, 0.2); quill(x, head.concat([head[0]]), 0.6, { seed: 84, jit: 0.05, step: 1 });
    x.fillStyle = '#f2c94c'; x.beginPath(); x.arc(hx + 3, hy - 0.4, 0.6, 0, TAU); x.fill();
    quill(x, [[cx + 3, cy + 8], [cx - 1, cy + 9], [cx - 3, cy + 8]], 0.7, { seed: 85, jit: 0.05, step: 1 }); // a claw on the bar
  }
  // a snail with a fine coiled shell on the east border
  {
    const cx = W - 16, cy = 560;
    const foot = [[cx - 7, cy + 5], [cx + 9, cy + 5], [cx + 12, cy + 1], [cx + 11, cy - 4], [cx + 13, cy - 8], [cx + 10, cy - 3], [cx + 8, cy + 1], [cx - 7, cy + 3]];
    washPath(x, polyP(foot), '#d8c4a0', 0.95, 0.3, 0.3); quill(x, foot.concat([foot[0]]), 0.6, { seed: 86, jit: 0.06, step: 1 });
    const spiral = []; for (let i = 0; i <= 40; i++) { const t = i / 40, a = t * TAU * 2.3, r = 6.5 * (1 - t * 0.85); spiral.push([cx - 1 + Math.cos(a) * r, cy - 3 + Math.sin(a) * r]); }
    x.fillStyle = '#c98a3a'; x.beginPath(); x.arc(cx - 1, cy - 3, 6.6, 0, TAU); x.fill();
    x.fillStyle = 'rgba(255,240,200,0.4)'; x.beginPath(); x.arc(cx - 2.5, cy - 5, 3, 0, TAU); x.fill();
    quill(x, spiral, 0.7, { seed: 87, jit: 0.05, step: 1 });
  }
  // a hare sounding a horn, sitting on the foot of the page
  {
    const cx = 300, cy = H - 13;
    const body = circlePts(cx, cy - 4, 7, 5, 18);
    washPath(x, polyP(body), '#a9825a', 0.95, 0.3, 0.3); quill(x, body, 0.7, { seed: 88, jit: 0.1, step: 1.2 });
    const head = circlePts(cx - 7, cy - 9, 3.4, 3, 14); washPath(x, polyP(head), '#a9825a', 0.95, 0.3, 0.3); quill(x, head, 0.6, { seed: 89, jit: 0.06, step: 1 });
    for (const dx of [-1, 1.6]) { const ear = [[cx - 7 + dx, cy - 11], [cx - 6 + dx * 1.6, cy - 20], [cx - 5 + dx, cy - 11]]; washPath(x, polyP(ear), '#a9825a', 0.95, 0.2, 0.2); quill(x, ear, 0.55, { seed: 90 + dx, jit: 0.04, step: 1 }); }
    x.fillStyle = INK; x.beginPath(); x.arc(cx - 8.4, cy - 9.6, 0.5, 0, TAU); x.fill();
    const horn = [[cx - 10, cy - 8.5], [cx - 18, cy - 12], [cx - 21, cy - 16], [cx - 19, cy - 9], [cx - 10, cy - 7.5]];
    x.fillStyle = gold(x, cx - 21, cy - 16, cx - 10, cy - 7); poly(x, horn); x.fill(); quill(x, horn, 0.55, { seed: 92, jit: 0.04, step: 1 });
  }
}

// ───────── the leaf itself ─────────
function riverInk(x, ctrl, w0, w1, seed) {
  const c = sampleSpline(ctrl, 10).map((p, i) => [p[0] + Math.sin(i * 0.55 + seed) * 1.3, p[1] + Math.cos(i * 0.4) * 0.6]);
  const rb = ribbon(c, w0, w1);
  x.fillStyle = 'rgba(78,138,140,0.78)'; x.fill(polyP(rb.poly));
  x.strokeStyle = 'rgba(225,240,235,0.5)'; x.lineWidth = 0.5; x.beginPath(); c.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]))); x.stroke();
  quill(x, rb.L, 0.6, { seed, jit: 0.12, step: 1.8, col: '#24403c' });
  quill(x, rb.R, 0.6, { seed: seed + 1, jit: 0.12, step: 1.8, col: '#24403c' });
}
const titleCase = (s) => s.toLowerCase().replace(/(^|[\s-])\w/g, (c) => c.toUpperCase());

export function journeyBase(dpr) {
  const fk = typeof document !== 'undefined' && document.fonts && document.fonts.check('12px "UnifrakturMaguntia"') ? 'f' : 'n';
  return cachedCanvas('journey@' + dpr + fk, () => {
    const c = makeCanvas(Math.round(W * dpr), Math.round(H * dpr)), x = c.getContext('2d');
    x.scale(dpr, dpr);
    const rng = makeRng(1107);
    const land = smoothPath(landPts());
    const sea = new Path2D(); sea.rect(0, 0, W, H); sea.addPath(land);
    vellum(x, rng);

    // ── the encircling Ocean, washed in lapis over the vellum, ruled with white penwork
    x.save(); x.clip(sea, 'evenodd');
    x.globalCompositeOperation = 'multiply';
    x.fillStyle = '#3f6fb4'; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 90; i++) blot(x, rng() * W, rng() * H, 14 + rng() * 40, rng() < 0.6 ? '#1d3a78' : '#9ab8c8', 0.12 + rng() * 0.08);
    x.globalCompositeOperation = 'source-over';
    for (let y = 16; y < H; y += 8) { waveRow(x, 2 + ((y / 8) % 2) * 3.5, W, y, 7, 0.34); }
    for (let y = 20; y < H; y += 8) { x.strokeStyle = 'rgba(18,34,80,0.14)'; x.lineWidth = 0.5; x.beginPath(); for (let px = 0; px <= W; px += 4) { const yy = y + Math.sin(px * 0.11 + y) * 0.8; px ? x.lineTo(px, yy) : x.moveTo(px, yy); } x.stroke(); }
    // shallows hug the shore
    x.strokeStyle = 'rgba(214,232,230,0.32)'; x.lineWidth = 14; x.stroke(land);
    x.strokeStyle = 'rgba(214,232,230,0.3)'; x.lineWidth = 6; x.stroke(land);
    x.restore();

    // ── the land, the five lands washed in their colours
    x.save(); x.clip(land);
    x.globalCompositeOperation = 'multiply';
    const tint = (cx, cy, r, col, a) => blot(x, cx, cy, r, col, a);
    tint(175, 230, 175, '#88b070', 0.42);
    tint(120, 480, 120, '#a8c4cc', 0.35);
    tint(255, 690, 150, '#c08a64', 0.4);
    tint(150, 890, 120, '#e6c05a', 0.36);
    tint(265, 1060, 135, '#9a86b0', 0.38);
    const ug = x.createLinearGradient(0, 1110, 0, H);
    ug.addColorStop(0, 'rgba(60,30,50,0)'); ug.addColorStop(0.5, 'rgba(60,30,50,0.4)'); ug.addColorStop(1, 'rgba(30,8,20,0.75)');
    x.fillStyle = ug; x.fillRect(0, 1110, W, H - 1110);
    x.restore();

    // ── the coast: hatching out into the sea, then a doubled shoreline in brown-black ink
    const coast = resample(landPts(), 2.2, true).filter((q) => q[1] < H - 6);
    for (let i = 0; i < coast.length; i++) {
      const a = coast[Math.max(0, i - 1)], b = coast[Math.min(coast.length - 1, i + 1)];
      let nx = -(b[1] - a[1]), ny = b[0] - a[0]; const l = Math.hypot(nx, ny) || 1; nx /= l; ny /= l;
      if (isLand(coast[i][0] + nx * 5, coast[i][1] + ny * 5)) { nx = -nx; ny = -ny; }
      coast[i].n = [nx, ny];
      if (i % 2 === 0) { const L0 = 4.2, L1 = 6 + rng() * 3.5; x.strokeStyle = rgba(INK, 0.45); x.lineWidth = 0.45; x.beginPath(); x.moveTo(coast[i][0] + nx * L0, coast[i][1] + ny * L0); x.lineTo(coast[i][0] + nx * L1, coast[i][1] + ny * L1); x.stroke(); }
    }
    const runs = []; let run = [];
    for (const q of coast) { if (q.n) run.push(q); }
    runs.push(run);
    for (const r of runs) {
      quill(x, r, 1.7, { seed: 5, jit: 0.35, step: 2.2, swell: 0.6 });
      quill(x, r.map((q) => [q[0] + q.n[0] * 3, q[1] + q.n[1] * 3]), 0.55, { seed: 6, jit: 0.3, step: 2.2 });
    }
    for (const q of coast) if (rng() < 0.4) { x.fillStyle = 'rgba(90,60,30,0.5)'; x.beginPath(); x.arc(q[0] - q.n[0] * (2 + rng() * 3), q[1] - q.n[1] * (2 + rng() * 3), 0.5, 0, TAU); x.fill(); }

    // ── rivers, as wavy double lines in blue-green
    riverInk(x, [[190, 172], [150, 255], [104, 300], [60, 330], [leftCoast(345) - 2, 345]], 1.2, 4, 3);
    riverInk(x, [[300, 556], [262, 610], [226, 700], [190, 780], [170, 860], [210, 960], [250, 1010], [rightCoast(1070) + 2, 1070]], 1.2, 4.6, 7);

    const clear = (px, py, r) => { for (const p of Object.values(PLACES)) if (Math.hypot(p.x - px, p.y - py) < r) return false; for (const rl of REGION_LABELS) if (Math.abs(rl.x - px) < 40 && Math.abs(rl.y + 4 - py) < 14 && !rl.anchor) return false; return true; };
    // ── the Greenmarch: groves of the old wood
    const groves = [];
    for (let i = 0; i < 400 && groves.length < 34; i++) {
      const px = 48 + rng() * 280, py = 112 + rng() * 236;
      if (!isLand(px, py) || !clear(px, py, 34) || py > 350 - (px < 120 ? 40 : 0) || groves.some((g) => Math.hypot(g[0] - px, g[1] - py) < 24)) continue;
      groves.push([px, py]);
    }
    groves.sort((a, b) => a[1] - b[1]);
    for (const [gx, gy] of groves) grove(x, gx, gy, 2 + Math.floor(rng() * 3), rng, rng() < 0.5 ? '#4f8a36' : '#5f9440');
    for (const [gx, gy] of [[200, 590], [120, 650], [96, 745], [120, 790], [60, 860], [240, 860], [262, 905], [150, 700]]) if (clear(gx, gy, 24)) grove(x, gx, gy, 3, rng, '#6a9244');
    // low brown hills across the western downs
    for (const [hx, hy] of [[70, 700], [104, 712], [58, 770], [140, 742], [90, 820], [60, 1040], [110, 1060], [80, 1110]]) if (clear(hx, hy, 22) && isLand(hx - 10, hy) && isLand(hx + 10, hy)) mountain(x, hx, hy, 10, rng, { col: '#b8a070' });
    // ── the Saltglass: dunes stippled along the shore, glints of fused glass
    for (let i = 0; i < 46; i++) {
      const py = 370 + rng() * 220, px = leftCoast(py) + 8 + rng() * 30;
      if (!clear(px, py, 22)) continue;
      quill(x, circlePts(px, py, 5, 2.6, 8, Math.PI * 1.1, Math.PI * 1.9), 0.55, { seed: i, jit: 0.1, step: 1.2, a: 0.7 });
      for (let k = 0; k < 4; k++) { x.fillStyle = 'rgba(90,60,30,0.5)'; x.beginPath(); x.arc(px - 3 + rng() * 6, py + 0.5 + rng() * 2, 0.35, 0, TAU); x.fill(); }
      if (rng() < 0.5) { x.fillStyle = 'rgba(255,255,255,0.85)'; poly(x, [[px + 3, py - 2], [px + 4, py], [px + 3, py + 2], [px + 2, py]]); x.fill(); }
    }
    // ── the Cinder Marches: ranges of terraced peaks, some burning
    const peaks = [];
    for (let i = 0; i < 160 && peaks.length < 30; i++) {
      const px = 196 + rng() * 150, py = 560 + rng() * 250;
      if (!isLand(px - 10, py - 8) || !isLand(px + 10, py - 8) || !clear(px, py, 27) || peaks.some((p) => Math.hypot(p[0] - px, p[1] - py) < 12)) continue;
      peaks.push([px, py]);
    }
    peaks.sort((a, b) => a[1] - b[1]);
    for (const [px, py] of peaks) mountain(x, px, py, 13 + rng() * 8, rng, { lava: rng() < 0.2, snow: rng() < 0.12, col: mix('#c9a066', '#a07a62', rng()) });
    for (let i = 0; i < 90; i++) { x.fillStyle = 'rgba(90,70,60,0.35)'; x.beginPath(); x.arc(180 + rng() * 170, 560 + rng() * 240, 0.6, 0, TAU); x.fill(); }
    // ── Aurel: the holy city within its walls
    {
      const cx = 140, cy = 916, rx = 82, ry = 46;
      x.fillStyle = 'rgba(250,238,200,0.5)'; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.fill();
      x.strokeStyle = '#d6c8a8'; x.lineWidth = 3.4; x.beginPath(); x.ellipse(cx, cy, rx, ry, 0, 0, TAU); x.stroke();
      quill(x, circlePts(cx, cy, rx + 1.8, ry + 1.8, 60), 0.9, { seed: 21, jit: 0.25, step: 2 });
      quill(x, circlePts(cx, cy, rx - 1.8, ry - 1.8, 60), 0.6, { seed: 22, jit: 0.25, step: 2 });
      for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; const tx = cx + Math.cos(a) * rx, ty = cy + Math.sin(a) * ry; if (Math.hypot(tx - 190, ty - 924) < 24 || Math.hypot(tx - 82, ty - 906) < 22) continue; tower(x, tx, ty + 5, 6, 10, '#ece2c8', i % 3 ? '#a8231a' : '#1f3f94'); }
      for (let i = 0; i < 30; i++) {
        const a = rng() * TAU, r = Math.sqrt(rng()), hx = cx + Math.cos(a) * rx * 0.8 * r, hy = cy + Math.sin(a) * ry * 0.75 * r;
        if (!clear(hx, hy, 22)) continue;
        x.fillStyle = '#f3e9d0'; x.fillRect(hx - 3, hy - 3, 6, 5);
        x.fillStyle = rng() < 0.6 ? '#b02a1c' : '#7a4a24'; poly(x, [[hx - 3.6, hy - 3], [hx, hy - 6.5], [hx + 3.6, hy - 3]]); x.fill();
        quill(x, [[hx - 3, hy + 2], [hx - 3, hy - 3], [hx - 3.6, hy - 3], [hx, hy - 6.5], [hx + 3.6, hy - 3], [hx + 3, hy - 3], [hx + 3, hy + 2]], 0.5, { seed: i, jit: 0.08, step: 1.2 });
      }
    }
    // ── the Barrow-Fens: reeds, pools and long mounds
    for (let i = 0; i < 80; i++) {
      const px = 196 + rng() * 144, py = 960 + rng() * 200;
      if (!isLand(px, py) || !clear(px, py, 24)) continue;
      const k = rng();
      if (k < 0.22) { x.fillStyle = 'rgba(46,58,70,0.5)'; x.beginPath(); x.ellipse(px, py, 7, 2.4, 0, 0, TAU); x.fill(); quill(x, circlePts(px, py, 7, 2.4, 14), 0.4, { seed: i, jit: 0.1, step: 1.2, a: 0.7 }); }
      else if (k < 0.36) { x.fillStyle = '#8a9a62'; x.beginPath(); x.ellipse(px, py, 8, 4, 0, Math.PI, TAU); x.fill(); quill(x, circlePts(px, py, 8, 4, 12, Math.PI, TAU), 0.7, { seed: i, jit: 0.1, step: 1.2 }); }
      else for (let r = -2; r <= 2; r++) quill(x, [[px + r * 1.5, py], [px + r * 2.4, py - 5 - rng() * 3]], 0.45, { seed: i * 7 + r, jit: 0.1, step: 1.2, col: '#3a4428' });
    }
    // ── the Undercroft: crags and cracks running to the pit
    for (let i = 0; i < 14; i++) {
      const a = Math.PI * (0.95 + rng() * 1.1), L = 50 + rng() * 80, ax = 196, ay = 1262, pts = [];
      let px = ax + Math.cos(a) * 40, py = ay + Math.sin(a) * 22; pts.push([px, py]);
      for (let k = 0; k < 5; k++) { px += Math.cos(a + (rng() - 0.5)) * L / 5; py += Math.sin(a + (rng() - 0.5)) * L / 5 * 0.6; pts.push([px, py]); }
      quill(x, pts, 1.1, { seed: 30 + i, jit: 0.3, step: 2, col: '#140810', a: 0.7, swell: 0.8 });
    }
    for (let i = 0; i < 24; i++) { const px = 40 + rng() * 280, py = 1150 + rng() * 150; if (!isLand(px, py) || !clear(px, py, 30)) continue; mountain(x, px, py, 9 + rng() * 6, rng, { col: '#7a6670' }); }

    // ── the places
    for (const d of DUNGEONS) { const p = PLACES[d.id]; VIGNETTE[p.kind](x, p.x, p.y, makeRng(p.x * 31 + p.y)); }

    // ── the sea's inhabitants and the ornaments of the page
    serpent(x, 16, 488, 92, rng);
    label(x, 'Hic sunt dracones', 16, 444, { size: 8, italic: true, color: '#f3dfa8', halo: null, align: 'left' });
    ship(x, START.x + 14, START.y - 8, 26);
    fish(x, 16, 620, 5, 1); fish(x, 20, 860, 4, -1); fish(x, 348, 460, 4, -1); fish(x, 350, 1180, 4, 1);
    x.save(); x.translate(18, 960); x.rotate(-Math.PI / 2); label(x, 'Mare Occidentale', 0, 0, { size: 8, italic: true, color: '#f3dfa8', halo: null }); x.restore();
    x.save(); x.translate(347, 820); x.rotate(Math.PI / 2); label(x, 'Mare Orientis', 0, 0, { size: 8, italic: true, color: '#f3dfa8', halo: null }); x.restore();
    windHead(x, 32, 40, 1, rng, 'Boreas');
    windHead(x, 258, 36, 1, rng, 'Eurus');
    windHead(x, 28, 1080, 1, rng, 'Zephyrus');
    compass(x, COMPASS.x, COMPASS.y, COMPASS.r);
    cartouche(x, 'MAPPA ALBRYNIS');
    label(x, 'Here beginneth the road', START.x - 4, START.y + 22, { size: 7.5, italic: true, color: '#3e200c', align: 'right' });
    for (const r of REGION_LABELS) {
      label(x, titleCase(r.text), r.x, r.y, { size: r.id === 'aurel' ? 17 : 15, font: 'UnifrakturMaguntia', color: VERMILION, align: r.anchor || 'center', halo: VELLUM });
      label(x, r.sub, r.x, r.y + 11, { size: 7.5, italic: true, color: '#3e200c', align: r.anchor || 'center' });
    }
    ageing(x, rng);
    border(x);
    return c;
  });
}

// ───────── the state of the journey: road, fog, names ─────────
function cloud(x, cx, cy, rx, ry, rng) {
  // a heraldic cloud (nebuly), filled with fog-coloured vellum
  const n = 11, pts = [];
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); }
  x.beginPath();
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const ox = (mx - cx) * 0.28, oy = (my - cy) * 0.28;
    if (i === 0) x.moveTo(a[0], a[1]);
    x.quadraticCurveTo(mx + ox, my + oy, b[0], b[1]);
  }
  x.closePath();
  x.fillStyle = '#e4d3a8'; x.fill();
  x.strokeStyle = 'rgba(60,80,120,0.55)'; x.lineWidth = 1; x.stroke();
  x.strokeStyle = 'rgba(60,80,120,0.22)'; x.lineWidth = 0.6;
  for (let i = 0; i < 3; i++) { const yy = cy - ry * 0.35 + i * ry * 0.35; x.beginPath(); for (let px = cx - rx * 0.6; px < cx + rx * 0.6; px += 6) { x.moveTo(px, yy); x.quadraticCurveTo(px + 1.5, yy - 2, px + 3, yy); x.quadraticCurveTo(px + 4.5, yy + 2, px + 6, yy); } x.stroke(); }
}

// n: index (in DUNGEONS order) of the chapter now before the company; 18 when all are written.
function roadGeom(n) {
  const R = road(), last = DUNGEONS.length - 1, here = Math.min(n, last);
  const end = n < 0 ? 0 : R.at[here];
  const clip = new Path2D(); clip.rect(0, 0, W, H);
  for (const d of DUNGEONS) { const p = PLACES[d.id], rx = d.final ? 26 : 17; clip.moveTo(p.x + rx, p.y - 4); clip.ellipse(p.x, p.y - 4, rx, d.final ? 18 : 15, 0, 0, TAU); }
  const path = (a, b) => { const p = new Path2D(); p.moveTo(R.pts[a][0], R.pts[a][1]); for (let k = a + 1; k <= b; k++) p.lineTo(R.pts[k][0], R.pts[k][1]); return p; };
  return { R, last, here, end, clip, path };
}
function goldPattern(x) {
  const pc = makeCanvas(24, 24), g = pc.getContext('2d');
  g.fillStyle = goldGrad(g, 0, 0, 24, 24); g.fillRect(0, 0, 24, 24);
  return x.createPattern(pc, 'repeat');
}
function numeral(x, i, p, fill) {
  x.save();
  x.font = '700 8px "Cinzel", serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  if (fill === 'mask') { x.fillStyle = '#fff'; x.fillText(ROMANS[i], p.x, p.y + 35); x.restore(); return; }
  x.strokeStyle = INK; x.lineWidth = 1.8; x.lineJoin = 'round'; x.strokeText(ROMANS[i], p.x, p.y + 35);
  x.fillStyle = gold(x, p.x - 8, p.y + 31, p.x + 8, p.y + 39); x.fillText(ROMANS[i], p.x, p.y + 35);
  x.restore();
}
function crossPattee(x, cx, cy, s) {
  x.save(); x.translate(cx, cy);
  const arm = [[-s * 0.22, -s * 0.2], [-s * 0.42, -s], [s * 0.42, -s], [s * 0.22, -s * 0.2]];
  x.fillStyle = VERMILION; x.strokeStyle = INK; x.lineWidth = 0.5;
  for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); poly(x, arm); x.fill(); x.stroke(); }
  x.restore();
}
export function journeyState(n, dpr) {
  const c = makeCanvas(Math.round(W * dpr), Math.round(H * dpr)), x = c.getContext('2d');
  x.drawImage(journeyBase(dpr), 0, 0);
  x.scale(dpr, dpr);
  const { R, last, here, end, clip, path } = roadGeom(n);
  // ── fog over the lands not yet reached
  const f = makeCanvas(Math.round(W * dpr), Math.round(H * dpr)), fx = f.getContext('2d');
  fx.scale(dpr, dpr);
  fx.fillStyle = '#e4d2a4'; fx.fillRect(0, 0, W, H);
  const rng = makeRng(77 + n);
  for (let i = 0; i < 90; i++) blot(fx, rng() * W, rng() * H, 20 + rng() * 50, rng() < 0.5 ? '#cdb47e' : '#f3e6c4', 0.18);
  for (let i = 0; i < 900; i++) { const px = rng() * W, py = rng() * H, a = (rng() - 0.5) * 1.2, l = 3 + rng() * 8; fx.strokeStyle = 'rgba(125,90,42,0.08)'; fx.lineWidth = 0.4; fx.beginPath(); fx.moveTo(px, py); fx.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); fx.stroke(); }
  fx.globalCompositeOperation = 'destination-out';
  let front = START.y + 90;
  for (let i = 0; i <= here && n >= 0; i++) front = Math.max(front, PLACES[DUNGEONS[i].id].y + 60);
  { const g = fx.createLinearGradient(0, front - 10, 0, front + 70); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)'); fx.fillStyle = g; fx.fillRect(0, 0, W, front + 70); }
  const clearDisc = (cx, cy, r, a = 1) => { const g = fx.createRadialGradient(cx, cy, r * 0.45, cx, cy, r); g.addColorStop(0, `rgba(0,0,0,${a})`); g.addColorStop(1, 'rgba(0,0,0,0)'); fx.fillStyle = g; fx.beginPath(); fx.arc(cx, cy, r, 0, TAU); fx.fill(); };
  clearDisc(START.x, START.y, 120);
  for (let k = 0; k <= end; k += 3) clearDisc(R.pts[k][0], R.pts[k][1], 92);
  for (let i = 0; i <= here && n >= 0; i++) { const p = PLACES[DUNGEONS[i].id]; clearDisc(p.x, p.y, 120); }
  const dark = PLACES.eclipse_throne;
  clearDisc(dark.x, dark.y - 6, 96, 0.62);
  if (n <= last - 1) { const nx = R.pts[Math.min(R.pts.length - 1, end + 10)]; clearDisc(nx[0], nx[1], 60, 0.55); }
  fx.globalCompositeOperation = 'source-over';
  if (n <= last) {
    const land = smoothPath(landPts());
    x.save(); x.clip(land); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 0.95; x.drawImage(f, 0, 0); x.restore();
    const sea = new Path2D(); sea.rect(0, 0, W, H); sea.addPath(land);
    x.save(); x.clip(sea, 'evenodd'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 0.6; x.drawImage(f, 0, 0); x.restore();
  }
  // ── heraldic clouds over each place still unknown, the dark place excepted
  for (let i = n + 1; i < last; i++) {
    const p = PLACES[DUNGEONS[i].id];
    cloud(x, p.x, p.y - 6, 30, 19, rng);
    label(x, '?', p.x, p.y - 6, { size: 15, font: 'UnifrakturMaguntia', color: 'rgba(168,35,26,0.8)', halo: null });
  }
  if (n < last) {
    const fogTop = PLACES[DUNGEONS[Math.min(last, n + 1)].id].y;
    label(x, 'Terra incognita', W / 2, Math.min(H - 150, fogTop + 64), { size: 15, font: 'UnifrakturMaguntia', color: 'rgba(120,70,30,0.6)', halo: null });
  }
  // ── the pilgrim road: walked, a double ink line laid with burnished gold; ahead, vermilion dashes
  x.save(); x.clip(clip, 'evenodd');
  x.lineCap = 'round'; x.lineJoin = 'round';
  if (end > 0) {
    const p = path(0, end);
    x.strokeStyle = 'rgba(43,26,14,0.92)'; x.lineWidth = 4.8; x.stroke(p);
    x.strokeStyle = goldPattern(x); x.lineWidth = 2.9; x.stroke(p);
    x.strokeStyle = 'rgba(120,70,10,0.55)'; x.lineWidth = 0.5; x.setLineDash([0.6, 2.4]); x.stroke(p); x.setLineDash([]);
  }
  if (n <= last) {
    const b = Math.min(R.pts.length - 1, end + (n < last ? 14 : 0));
    x.setLineDash([3.2, 3.2]); x.strokeStyle = rgba(VERMILION, 0.9); x.lineWidth = 1.5; x.stroke(path(end, b)); x.setLineDash([]);
  }
  x.restore();
  // a small red cross at every stage the pilgrim has passed
  for (let i = 0; i < here || (n > last && i <= last); i++) { const k = Math.max(1, R.at[i] - 7), q = R.pts[k]; crossPattee(x, q[0], q[1], 3.2); }
  // ── the names of places reached, in brown ink with a rubricated initial, and a gilded numeral
  for (let i = 0; i <= here && n >= 0; i++) {
    const d = DUNGEONS[i], p = PLACES[d.id];
    const nm = d.name.replace(/^The /, '').replace(/ of Saint Mere$/, '');
    label(x, nm, p.x, p.y + 25, { size: i === n ? 10 : 9.2, color: '#3a1d0a', initial: VERMILION, weight: 400 });
    numeral(x, i, p);
  }
  if (n < last) label(x, 'Here lieth the Dark', dark.x, dark.y + 30, { size: 9, italic: true, color: 'rgba(190,50,36,0.9)', halo: null });
  return c;
}
const ROMANS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII'];

// The gilded parts of the leaf in white, for the light that moves across the gold
export function journeyGold(n, dpr) {
  const c = makeCanvas(Math.round(W * dpr), Math.round(H * dpr)), x = c.getContext('2d');
  x.scale(dpr, dpr); x.fillStyle = '#fff'; x.strokeStyle = '#fff';
  const { here, end, clip, path } = roadGeom(n);
  const { x: tx, y: ty, w: tw, h: th } = TITLE;
  x.beginPath(); x.moveTo(tx - tw / 2, ty - th / 2); x.quadraticCurveTo(tx, ty - th / 2 - 5, tx + tw / 2, ty - th / 2); x.lineTo(tx + tw / 2, ty + th / 2); x.quadraticCurveTo(tx, ty + th / 2 - 5, tx - tw / 2, ty + th / 2); x.closePath(); x.fill();
  x.beginPath(); x.arc(COMPASS.x, COMPASS.y, COMPASS.r * 0.9, 0, TAU); x.fill();
  for (const [bx, by] of BOSSES) { x.beginPath(); x.arc(bx, by, 6, 0, TAU); x.fill(); }
  x.fillRect(0, 0, W, 2.2); x.fillRect(0, H - 2.2, W, 2.2); x.fillRect(0, 0, 2.2, H); x.fillRect(W - 2.2, 0, 2.2, H);
  if (end > 0) { x.save(); x.clip(clip, 'evenodd'); x.lineWidth = 2.9; x.lineCap = 'round'; x.lineJoin = 'round'; x.stroke(path(0, end)); x.restore(); }
  for (let i = 0; i <= here && n >= 0; i++) numeral(x, i, PLACES[DUNGEONS[i].id], 'mask');
  return c;
}

// The pilgrim who stands for the company: hooded, staff and scallop-shell, a red pennon
export function pilgrimSprite(px) {
  return cachedCanvas('pilgrim' + px, () => {
    const c = makeCanvas(px, Math.round(px * 1.3)), x = c.getContext('2d');
    const s = px / 30;
    x.scale(s, s);
    // shadow
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.beginPath(); x.ellipse(15, 37, 8, 2.2, 0, 0, TAU); x.fill();
    // staff and pennon
    x.strokeStyle = '#5a3a1c'; x.lineWidth = 1.6; x.beginPath(); x.moveTo(22, 37); x.lineTo(22, 4); x.stroke();
    x.fillStyle = VERMILION; poly(x, [[22, 4], [29, 6.5], [22, 9]]); x.fill(); ink(x, 0.6); x.stroke();
    // cloak
    x.fillStyle = '#5a4a3a'; poly(x, [[9, 36], [11, 16], [15, 12], [19, 16], [21, 36]]); x.fill(); ink(x, 0.9); x.stroke();
    x.fillStyle = '#7a1a14'; poly(x, [[11, 22], [15, 20], [19, 22], [18, 26], [12, 26]]); x.fill(); ink(x, 0.6); x.stroke();
    // hood and face
    x.fillStyle = '#4a3a2c'; x.beginPath(); x.arc(15, 12, 5, 0, TAU); x.fill(); ink(x, 0.8); x.stroke();
    x.fillStyle = '#f0d0b0'; x.beginPath(); x.arc(15.6, 12.8, 2.6, 0, TAU); x.fill();
    // scallop shell
    x.fillStyle = '#f4ecd8'; x.beginPath(); x.arc(15, 24, 2.4, Math.PI, TAU); x.lineTo(15, 26); x.closePath(); x.fill(); ink(x, 0.4); x.stroke();
    // hand on staff
    x.fillStyle = '#f0d0b0'; x.beginPath(); x.arc(21.4, 20, 1.4, 0, TAU); x.fill();
    return c;
  });
}

// kept for the warm-up call in meta
export function mapCanvas() { return journeyBase(Math.min(window.devicePixelRatio || 1, 2)); }
