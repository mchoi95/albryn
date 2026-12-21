// The glass-painter's kit for the bestiary.
//
// Medieval glass is built from single pieces of pot-metal glass, one colour each, cut along the
// anatomy and joined with lead cames of uneven, hand-cut width. Everything else is paint: a smoky
// matt badgered into the shadows, dark trace lines for eyes, teeth, scales and feathers, and
// highlights scratched back out of the matt with a stick. This kit paints exactly that.
//
// Shapes here are dense point loops (not just Path2D), so the lead came can swell and thin along
// the outline. Every drawing call also grows a bounding box, which the rig baker uses to trim parts
// without reading pixels back.
import { glass } from '../glass.js';
import { makeCanvas, mix, shade, rgba, hue, makeRng, polyPath } from '../util.js';

export { mix, shade, rgba, hue, makeRng };
export const TAU = Math.PI * 2;
export const LEADC = '#15100c';
export const TRACE = 'rgba(26,12,5,0.94)';
export const TRACE_S = 'rgba(30,14,6,0.6)';
export const MATT = '38,18,8';
export const SCRAPE = 'rgba(255,248,226,0.55)';

// ───────── jewel glass ─────────
// Creature palettes by element (Ember, Tide, Thorn, Radiance, Gloam). Deep pot-metal colours, a
// greenish "white" glass and silver-stain yellow, as on 13th–15th c. windows.
export const JEWEL = [
  { a: '#9c101b', a2: '#c3261f', b: '#d4840f', b2: '#efb52a', c: '#e7dcbd', d: '#2b1f22', e: '#1d6a35', f: '#5a1a12', eye: '#f7d64a', tooth: '#efe6cc', tongue: '#c81e1c', glow: '#ffb347', flame: ['#f39b18', '#d2401a', '#f8d84a'] },
  { a: '#173f9e', a2: '#2c66be', b: '#167a82', b2: '#4fb0b0', c: '#dde6d4', d: '#0b1f4a', e: '#c99620', f: '#7a1420', eye: '#d0ff8c', tooth: '#efe8d4', tongue: '#b81e2a', glow: '#9ee7ff', flame: ['#6fd0f0', '#2a7ac0', '#d0f4ff'] },
  { a: '#17672f', a2: '#3a8a2a', b: '#76861f', b2: '#a8b83a', c: '#e2e0c2', d: '#10361a', e: '#a3121d', f: '#5c3a1c', wood: '#6b4321', wood2: '#8a5a2c', eye: '#f2c230', tooth: '#ece4c8', tongue: '#b81e22', glow: '#c9ff7a', flame: ['#a8e04a', '#3a8a2a', '#e8f8a0'] },
  { a: '#d2930f', a2: '#ebba28', b: '#ede2c0', b2: '#fff2cf', c: '#fff6dc', d: '#76480a', e: '#1a46a6', f: '#a3121d', eye: '#bfe8ff', tooth: '#fffaea', tongue: '#c81e1c', glow: '#fff4c2', flame: ['#fff0a0', '#f0c030', '#ffffff'] },
  { a: '#472881', a2: '#673a9e', b: '#5a1d48', b2: '#8a3a72', c: '#d6d0bf', d: '#1a0f26', e: '#36a079', f: '#2a4a3a', eye: '#a4ffb4', tooth: '#e2dccb', tongue: '#7a1a3a', glow: '#dfb8ff', flame: ['#b6ffcf', '#3aa47a', '#f0fff4'] },
];
export const jewel = (el) => JEWEL[el ?? 4];

// Medallion frames by element: the ground glass contrasts with the creature (green and gold beasts
// on ruby or cobalt grounds; blue beasts on ruby), the border band carries the other colour.
export const FRAMES = [
  { bg: '#163c94', bg2: '#0f2d75', band: '#a5121e', band2: '#7c0c16', pearl: '#efe6c8', ground: '#5d3d1c', ground2: '#7a5426', diaper: 'scroll' },
  { bg: '#8e1422', bg2: '#6c0e1a', band: '#cf9a1e', band2: '#9c6e10', pearl: '#efe6c8', ground: '#1f5e62', ground2: '#2f7a76', diaper: 'lattice' },
  { bg: '#8e1422', bg2: '#6c0e1a', band: '#173f9e', band2: '#0e2c74', pearl: '#efe6c8', ground: '#3b561b', ground2: '#56732a', diaper: 'rinceau' },
  { bg: '#163c94', bg2: '#0f2d75', band: '#a5121e', band2: '#7c0c16', pearl: '#f4d468', ground: '#6e4e1c', ground2: '#8e6a2a', diaper: 'stars' },
  { bg: '#163a2c', bg2: '#0c271d', band: '#5b1c48', band2: '#3c1030', pearl: '#d9d1c0', ground: '#2a2232', ground2: '#3a3044', diaper: 'lattice' },
];

// Ground-and-border "looks" for medallions, chosen per creature so it contrasts with its ground.
export const LOOKS = {
  cobalt: { bg: '#1a44a6', bg2: '#10307e', diaper: 'vine', band: '#a5121e', band2: '#7c0c16', pearl: '#efe6c8', border: 'pearls' },
  ruby: { bg: '#a0162a', bg2: '#74101e', diaper: 'quatrefoil', band: '#1a46a6', band2: '#d6a01e', pearl: '#efe6c8', border: 'chevron' },
  emerald: { bg: '#18703a', bg2: '#0f4e26', diaper: 'crosshatch', band: '#d29a1e', band2: '#9c6e10', pearl: '#f4ecd4', border: 'fillet' },
  amber: { bg: '#d29a1e', bg2: '#a8740f', diaper: 'foliage', band: '#173f9e', band2: '#0e2c74', pearl: '#efe6c8', border: 'foliage' },
  quarries: { bg: '#d6dccb', bg2: '#bcc4b0', diaper: 'quarries', band: '#a5121e', band2: '#1a46a6', pearl: '#f2d468', border: 'chevron' },
  murrey: { bg: '#4a1e5e', bg2: '#33124a', diaper: 'stars', band: '#1f6a42', band2: '#134a2c', pearl: '#e8dcc0', border: 'fillet' },
};
export const LOOK_OF = {
  briarling: 'cobalt', hollin_wolf: 'amber', mossback: 'quarries', wodewose: 'cobalt', antlered: 'emerald', briar_king: 'ruby',
  wrack_crab: 'cobalt', merrow: 'ruby', lamprey: 'amber', bell_jelly: 'murrey', drowned_monk: 'ruby', abbess: 'quarries',
  cinder_hound: 'cobalt', salamander: 'emerald', slag_golem: 'amber', ember_wisp: 'cobalt', forge_imp: 'emerald', ignavar: 'cobalt',
  gilded_lion: 'cobalt', griffin: 'ruby', candlewing: 'quarries', censer_knight: 'emerald', choir_owl: 'ruby', seraph: 'cobalt', hollow_saint: 'cobalt',
  barrow_wight: 'murrey', fen_bat: 'amber', mothling: 'cobalt', bog_lantern: 'murrey', grave_spider: 'quarries', moth_queen: 'murrey', chain_warden: 'ruby',
  eclipse_wyrmling: 'murrey', vharos: 'murrey',
};

// ───────── bounding box of everything drawn (for trimming baked parts) ─────────
export const BB = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
export function resetBB() { BB.x0 = BB.y0 = Infinity; BB.x1 = BB.y1 = -Infinity; }
function grow(b, pad = 0) {
  if (b.x - pad < BB.x0) BB.x0 = b.x - pad; if (b.y - pad < BB.y0) BB.y0 = b.y - pad;
  if (b.x + b.w + pad > BB.x1) BB.x1 = b.x + b.w + pad; if (b.y + b.h + pad > BB.y1) BB.y1 = b.y + b.h + pad;
}
export function growPts(pts, pad = 0) { grow(boundsOf(pts), pad); }

// ───────── geometry ─────────
export function boundsOf(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}
// Catmull-Rom through points, open or closed, k samples per segment
export function spline(pts, k = 8, closed = false) {
  const n = pts.length;
  if (n < 2) return pts.slice();
  const out = [];
  const P = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  if (!closed) out.push(pts[n - 1].slice());
  return out;
}
export function lengthOf(q) { let L = 0; for (let i = 1; i < q.length; i++) L += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]); return L; }
// resample a polyline to points at even arc-length spacing
export function resample(q, n) {
  const L = lengthOf(q), out = [q[0]];
  let acc = 0, i = 1, target = L / (n - 1);
  let prev = q[0];
  while (out.length < n - 1 && i < q.length) {
    const d = Math.hypot(q[i][0] - prev[0], q[i][1] - prev[1]);
    if (acc + d >= target) {
      const r = (target - acc) / d;
      prev = [prev[0] + (q[i][0] - prev[0]) * r, prev[1] + (q[i][1] - prev[1]) * r];
      out.push(prev); acc = 0;
    } else { acc += d; prev = q[i]; i++; }
  }
  out.push(q[q.length - 1]);
  return out;
}
export function tangentAt(q, i) {
  const a = q[Math.max(0, i - 1)], b = q[Math.min(q.length - 1, i + 1)];
  const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
  return [dx / L, dy / L];
}

// Shapes: { pts (dense loop), path, bounds }
export function shape(pts) { return { pts, path: polyPath(pts), bounds: boundsOf(pts) }; }
export function smooth(pts, k = 7) { return shape(spline(pts, k, true)); }
export function poly(pts) { return shape(pts.map((p) => p.slice())); }
export function ellipse(cx, cy, rx, ry, rot = 0, n = 40) {
  const pts = [];
  const c = Math.cos(rot), s = Math.sin(rot);
  for (let i = 0; i < n; i++) { const a = (i / n) * TAU; const x = Math.cos(a) * rx, y = Math.sin(a) * ry; pts.push([cx + x * c - y * s, cy + x * s + y * c]); }
  return shape(pts);
}
// a tapered ribbon around a centreline. widths: number | [w0,w1] | fn(t) (full width)
export function taper(center, widths, k = 7, capped = true) {
  const q = spline(center, k);
  const W = typeof widths === 'function' ? widths : Array.isArray(widths) ? (t) => widths[0] + (widths[1] - widths[0]) * t : () => widths;
  const L = [], R = [];
  for (let i = 0; i < q.length; i++) {
    const [tx, ty] = tangentAt(q, i), w = W(i / (q.length - 1)) / 2;
    L.push([q[i][0] - ty * w, q[i][1] + tx * w]);
    R.push([q[i][0] + ty * w, q[i][1] - tx * w]);
  }
  if (capped) {
    // round caps: end cap sweeps left→tip→right, start cap right→behind→left
    const e = q[q.length - 1], te = tangentAt(q, q.length - 1), we = W(1) / 2;
    const st = q[0], ts = tangentAt(q, 0), ws = W(0) / 2;
    const endCap = [], startCap = [];
    for (let j = 1; j < 6; j++) {
      const a = (j / 6) * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
      endCap.push([e[0] - te[1] * we * ca + te[0] * we * sa, e[1] + te[0] * we * ca + te[1] * we * sa]);
      startCap.push([st[0] + ts[1] * ws * ca - ts[0] * ws * sa, st[1] - ts[0] * ws * ca - ts[1] * ws * sa]);
    }
    return shape(L.concat(endCap, R.reverse(), startCap));
  }
  return shape(L.concat(R.reverse()));
}
export function translateShape(s, dx, dy) { return shape(s.pts.map(([x, y]) => [x + dx, y + dy])); }

// ───────── texture of the brushes ─────────
let MATT_TEX = null;
function mattTex() {
  if (MATT_TEX) return MATT_TEX;
  const N = 256, t = makeCanvas(N, N), x = t.getContext('2d'), r = makeRng(717);
  for (let i = 0; i < 220; i++) {
    const px = r() * N, py = r() * N, L = 8 + r() * 28;
    x.strokeStyle = `rgba(${MATT},${0.05 + r() * 0.1})`; x.lineWidth = 0.7 + r() * 1.6;
    x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (r() - 0.5) * 5, py + L / 2, px + (r() - 0.5) * 7, py + L); x.stroke();
  }
  for (let i = 0; i < 3800; i++) { x.fillStyle = `rgba(${MATT},${0.05 + r() * 0.12})`; x.beginPath(); x.arc(r() * N, r() * N, 0.4 + r() * 0.9, 0, TAU); x.fill(); }
  for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(255,248,230,${0.08 + r() * 0.16})`; x.beginPath(); x.arc(r() * N, r() * N, 0.4 + r() * 0.6, 0, TAU); x.fill(); }
  MATT_TEX = t;
  return t;
}
export function texture(c, b, alpha = 0.7, scale = 0.35) {
  const pat = c.createPattern(mattTex(), 'repeat');
  if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(scale));
  c.save(); c.globalAlpha = alpha; c.fillStyle = pat; c.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8); c.restore();
}

// ───────── paint ─────────
// smoky matt wash darkening toward a direction (dx,dy) across the bounds
export function matt(c, b, dir = [0.3, 1], amt = 0.35, from = 0.25) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, L = Math.hypot(dir[0], dir[1]) || 1, dx = dir[0] / L, dy = dir[1] / L;
  const R = Math.max(b.w, b.h) * 0.55;
  const g = c.createLinearGradient(cx - dx * R, cy - dy * R, cx + dx * R, cy + dy * R);
  g.addColorStop(0, `rgba(${MATT},0)`); g.addColorStop(from, `rgba(${MATT},${amt * 0.15})`); g.addColorStop(1, `rgba(${MATT},${amt})`);
  c.fillStyle = g; c.fillRect(b.x - 4, b.y - 4, b.w + 8, b.h + 8);
}
// a soft radial cloud of matt (hollows) or of scraped light
export function smudge(c, x, y, rx, ry, a, col = MATT) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(0.6, `rgba(${col},${a * 0.5})`); g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill(); c.restore();
}
export const glow = (c, x, y, rx, ry, a) => smudge(c, x, y, rx, ry, a, '255,248,226');

// tapered brush stroke (trace line)
export function brush(c, pts, w, col = TRACE, taperMode = 'both', k = 6) {
  if (pts.length < 2) return;
  const fn = taperMode === 'both' ? (t) => w * (0.22 + 0.78 * Math.sin(Math.PI * t)) : taperMode === 'start' ? (t) => w * (0.2 + 0.8 * t) : taperMode === 'end' ? (t) => w * (1 - 0.8 * t) : () => w;
  const s = taper(pts, fn, k, false);
  c.fillStyle = col; c.fill(s.path);
}
export function line(c, pts, w, col = TRACE_S, k = 5) {
  const q = pts.length > 2 ? spline(pts, k) : pts;
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(q[0][0], q[0][1]); for (let i = 1; i < q.length; i++) c.lineTo(q[i][0], q[i][1]); c.stroke();
}
export const scrape = (c, pts, w = 0.9, a = 0.55) => line(c, pts, w, `rgba(255,248,226,${a})`);
export function dot(c, x, y, r, col = TRACE) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
// parallel hatching across the current clip
export function hatch(c, b, angle = 0.6, gap = 3, w = 0.6, col = TRACE_S) {
  c.save(); c.strokeStyle = col; c.lineWidth = w;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, R = Math.hypot(b.w, b.h) / 2 + 2;
  c.translate(cx, cy); c.rotate(angle); c.beginPath();
  for (let y = -R; y < R; y += gap) { c.moveTo(-R, y); c.lineTo(R, y); }
  c.stroke(); c.restore();
}

// ───────── ornament ─────────
// Scales laid like roof-tiles along a direction: each scale a trace arc with a matt hollow at its
// root and a scratched highlight on its rim. angle = direction the scales point (toward the tail).
export function scales(c, b, size = 8, angle = 0, o = {}) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, R = Math.hypot(b.w, b.h) / 2 + size;
  c.save(); c.translate(cx, cy); c.rotate(angle);
  const wv = o.w ?? Math.max(0.6, size * 0.12);
  for (let row = 0, x = -R; x < R; x += size * 0.62, row++) {
    for (let y = -R + (row % 2) * size * 0.5; y < R; y += size) {
      // a scale: arc bulging toward +x
      if (o.hollow !== false) smudge(c, x - size * 0.1, y, size * 0.42, size * 0.42, o.mattA ?? 0.32);
      c.strokeStyle = o.col || TRACE; c.lineWidth = wv;
      c.beginPath(); c.arc(x - size * 0.25, y, size * 0.5, -1.15, 1.15); c.stroke();
      if (o.scrape !== false) { c.strokeStyle = 'rgba(255,248,226,0.4)'; c.lineWidth = wv * 0.7; c.beginPath(); c.arc(x - size * 0.37, y, size * 0.38, -0.7, 0.4); c.stroke(); }
      if (o.dot) dot(c, x - size * 0.05, y, size * 0.08, o.col || TRACE);
    }
  }
  c.restore();
}
// rows of feathers (on a body): overlapping tongues with a quill line
export function plumage(c, b, size = 9, angle = Math.PI / 2, o = {}) {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2, R = Math.hypot(b.w, b.h) / 2 + size;
  c.save(); c.translate(cx, cy); c.rotate(angle - Math.PI / 2);
  for (let row = 0, y = -R; y < R; y += size * 0.7, row++) {
    for (let x = -R + (row % 2) * size * 0.45; x < R; x += size * 0.9) {
      smudge(c, x, y - size * 0.15, size * 0.38, size * 0.3, o.mattA ?? 0.25);
      c.strokeStyle = o.col || TRACE; c.lineWidth = o.w ?? Math.max(0.6, size * 0.1);
      c.beginPath(); c.moveTo(x - size * 0.42, y - size * 0.4); c.quadraticCurveTo(x - size * 0.45, y + size * 0.45, x, y + size * 0.55); c.quadraticCurveTo(x + size * 0.45, y + size * 0.45, x + size * 0.42, y - size * 0.4); c.stroke();
      c.lineWidth *= 0.6; c.beginPath(); c.moveTo(x, y - size * 0.3); c.lineTo(x, y + size * 0.4); c.stroke();
      c.strokeStyle = 'rgba(255,248,226,0.35)'; c.beginPath(); c.moveTo(x - size * 0.3, y - size * 0.2); c.quadraticCurveTo(x - size * 0.3, y + size * 0.3, x - size * 0.05, y + size * 0.4); c.stroke();
    }
  }
  c.restore();
}
// flame-like locks of hair or fur (a carved mane): tapered S tongues with a curl at the tip
export function lock(c, base, tip, w, curl = 1, col = TRACE) {
  const mx = (base[0] + tip[0]) / 2, my = (base[1] + tip[1]) / 2;
  const dx = tip[0] - base[0], dy = tip[1] - base[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const p1 = [base[0] + dx * 0.33 + nx * w * 0.6 * curl, base[1] + dy * 0.33 + ny * w * 0.6 * curl];
  const p2 = [mx + dx * 0.2 - nx * w * 0.5 * curl, my + dy * 0.2 - ny * w * 0.5 * curl];
  brush(c, [base, p1, p2, tip], w * 0.32, col, 'both');
  brush(c, [[base[0] + nx * w * 0.45, base[1] + ny * w * 0.45], [p1[0] + nx * w * 0.4, p1[1] + ny * w * 0.4], [p2[0] + nx * w * 0.3, p2[1] + ny * w * 0.3], tip], w * 0.18, TRACE_S, 'both');
  // the curl
  const r = w * 0.32;
  c.strokeStyle = col; c.lineWidth = w * 0.16; c.lineCap = 'round';
  c.beginPath(); c.arc(tip[0] + nx * r * curl, tip[1] + ny * r * curl, r, Math.atan2(-ny * curl, -nx * curl), Math.atan2(-ny * curl, -nx * curl) + 4.2 * curl, curl < 0); c.stroke();
}
// eyes: menacing medieval eyes — glass of a glowing colour, heavy trace lid and brow, pupil
export function eyeG(c, x, y, r, o = {}) {
  const ang = o.angle || 0, col = o.color || '#f7d64a', open = o.open ?? 0.75;
  c.save(); c.translate(x, y); c.rotate(ang);
  const p = new Path2D();
  if (o.round) p.arc(0, 0, r, 0, TAU);
  else { p.moveTo(-r, 0.1 * r); p.quadraticCurveTo(-r * 0.1, -r * open * 1.25, r, -r * 0.08); p.quadraticCurveTo(r * 0.05, r * open * 0.95, -r, 0.1 * r); p.closePath(); }
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, mix(col, '#ffffff', 0.55)); g.addColorStop(0.6, col); g.addColorStop(1, shade(col, -0.25));
  c.fillStyle = g; c.fill(p);
  // pupil
  if (o.pupil !== false) {
    c.fillStyle = '#0c0604'; c.beginPath();
    const px = (o.look || 0) * r * 0.35;
    if (o.slit) c.ellipse(px, 0, r * 0.13, r * 0.62 * open, 0, 0, TAU);
    else c.arc(px, 0, r * (o.pupilR || 0.36), 0, TAU);
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(px - r * 0.18, -r * 0.18, r * 0.11, 0, TAU); c.fill();
  }
  c.strokeStyle = LEADC; c.lineWidth = Math.max(0.9, r * 0.26); c.lineJoin = 'round'; c.stroke(p);
  // the brow: a heavy trace bar angled into a frown
  if (o.brow !== false && !o.round) brush(c, [[-r * 1.25, -r * 0.55 + (o.browTilt ?? -0.5) * r * 0.5], [0, -r * 1.05], [r * 1.25, -r * 0.6 - (o.browTilt ?? -0.5) * r * 0.5]], r * 0.55, TRACE, 'both');
  c.restore();
  growPts([[x - r * 1.5, y - r * 1.6], [x + r * 1.5, y + r * 1.2]]);
}
// pearls along a line: white glass beads, each leaded, with a highlight
export function pearls(c, q, r, color = '#efe6c8', gap = 1.2) {
  const pts = resample(q, Math.max(2, Math.round(lengthOf(q) / (r * 2 * gap)) + 1));
  for (const [x, y] of pts) {
    const g = c.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, color); g.addColorStop(1, shade(color, -0.3));
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
    c.strokeStyle = LEADC; c.lineWidth = r * 0.42; c.stroke();
  }
  growPts(pts, r * 1.3);
}

// ───────── lead ─────────
// A came along a closed (or open) dense polyline, swelling and thinning like hand-cut lead.
function noise1(seed) { const r = makeRng(seed); const a = [r() * 6, r() * 6, r() * 6], f = [1 + r() * 2, 3 + r() * 3, 7 + r() * 5]; return (t) => (Math.sin(t * f[0] + a[0]) * 0.5 + Math.sin(t * f[1] + a[1]) * 0.33 + Math.sin(t * f[2] + a[2]) * 0.17); }
export function leadCame(c, q, w, closed = true, seed = 1, vary = 0.32) {
  if (w <= 0 || q.length < 2) return;
  const n = q.length, N = noise1(seed);
  const L = [], R = [];
  const total = lengthOf(closed ? q.concat([q[0]]) : q);
  let acc = 0;
  for (let i = 0; i < n; i++) {
    if (i) acc += Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]);
    const a = closed ? q[(i - 1 + n) % n] : q[Math.max(0, i - 1)], b = closed ? q[(i + 1) % n] : q[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1]; const len = Math.hypot(dx, dy) || 1; dx /= len; dy /= len;
    const t = acc / Math.max(1, total);
    let ww = w * (1 + vary * N(t * TAU * Math.max(1, total / 60)));
    if (!closed) ww *= 0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, Math.max(0, t)) ) ** 0.35;
    ww /= 2;
    L.push([q[i][0] - dy * ww, q[i][1] + dx * ww]);
    R.push([q[i][0] + dy * ww, q[i][1] - dx * ww]);
  }
  c.save();
  c.fillStyle = LEADC;
  const p = new Path2D();
  if (closed) {
    p.moveTo(L[0][0], L[0][1]); for (const v of L) p.lineTo(v[0], v[1]); p.closePath();
    p.moveTo(R[0][0], R[0][1]); for (const v of R) p.lineTo(v[0], v[1]); p.closePath();
    c.fill(p, 'evenodd');
  } else {
    p.moveTo(L[0][0], L[0][1]); for (const v of L) p.lineTo(v[0], v[1]); for (let i = R.length - 1; i >= 0; i--) p.lineTo(R[i][0], R[i][1]); p.closePath();
    c.fill(p);
    // rounded ends
    for (const e of [q[0], q[n - 1]]) { c.beginPath(); c.arc(e[0], e[1], w * 0.3, 0, TAU); c.fill(); }
  }
  // a dull sheen on the lead
  c.strokeStyle = 'rgba(160,150,136,0.22)'; c.lineWidth = Math.max(0.4, w * 0.16); c.lineJoin = 'round';
  c.beginPath(); c.moveTo(q[0][0] - w * 0.12, q[0][1] - w * 0.12); for (const v of q) c.lineTo(v[0] - w * 0.12, v[1] - w * 0.12); if (closed) c.closePath(); c.stroke();
  c.restore();
  growPts(q, w);
}

// ───────── a pane of glass ─────────
// One piece (or a few leaded pieces) of backlit pot-metal glass: saturated colour that glows where the
// light passes and darkens toward the thick edges, streaked and seeded, each piece a slightly different
// depth and hue; then matt, paint, scratched highlights, and a lead came.
// o: { lead, cuts (auto), cutLead, light (glow amount), edge, lightAt, mattDir, mattAmt, paint(c, b), tex,
//      seed, vary (tone variation), contour, glow }
let paneSeed = 1;
let GLASS_TEX = null;
function glassTex() {
  if (GLASS_TEX) return GLASS_TEX;
  const N = 256, t = makeCanvas(N, N), x = t.getContext('2d'), r = makeRng(4242);
  // striations: long wavy streaks, light and dark, as in hand-blown muff glass
  for (let i = 0; i < 46; i++) {
    const y0 = r() * N, a = 0.04 + r() * 0.1, light = r() < 0.5;
    x.strokeStyle = light ? `rgba(255,250,235,${a})` : `rgba(0,0,0,${a})`; x.lineWidth = 1 + r() * 5;
    x.beginPath(); x.moveTo(-10, y0);
    for (let k = 1; k <= 6; k++) x.quadraticCurveTo(k * N / 6 - N / 12, y0 + (r() - 0.5) * 14, k * N / 6, y0 + (r() - 0.5) * 6);
    x.stroke();
  }
  // seeds: little trapped bubbles
  for (let i = 0; i < 70; i++) { const px = r() * N, py = r() * N, rr = 0.5 + r() * 1.6; x.strokeStyle = 'rgba(0,0,0,0.22)'; x.lineWidth = 0.5; x.beginPath(); x.ellipse(px, py, rr * 1.6, rr, 0, 0, TAU); x.stroke(); x.fillStyle = 'rgba(255,255,255,0.35)'; x.beginPath(); x.arc(px - rr * 0.4, py - rr * 0.3, rr * 0.45, 0, TAU); x.fill(); }
  GLASS_TEX = t;
  return t;
}
let HATCH = null;
function hatchTex() {
  if (HATCH) return HATCH;
  const N = 12, t = makeCanvas(N, N), x = t.getContext('2d');
  x.strokeStyle = 'rgba(26,12,5,0.55)'; x.lineWidth = 1.1;
  for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(k * N, N); x.lineTo(k * N + N, 0); x.stroke(); }
  HATCH = t; return t;
}
// the same hue, as bright as the glass can carry it (light through pot-metal glass stays saturated)
function bright(col, k = 1) { const m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})/i.exec(col); if (!m) return col; const v = [1, 2, 3].map((i) => parseInt(m[i], 16)); const mx = Math.max(...v, 1); const f = 1 + (Math.min(2.4, 255 / mx) - 1) * k; return '#' + v.map((x) => Math.min(255, Math.round(x * f + 18 * k)).toString(16).padStart(2, '0')).join(''); }
const toneVary = (col, r, k = 1) => { let c = shade(col, (r() - 0.5) * 0.22 * k); return hue(c, (r() - 0.5) * 12 * k); };
// cut curves across a shape's bounds (across its long axis), for leading one colour into several pieces
function cutCurves(b, n, r) {
  const out = [], vert = b.w >= b.h;
  for (let k = 1; k <= n; k++) {
    const t = k / (n + 1) + (r() - 0.5) * 0.18 / (n + 1);
    const pts = [];
    for (let i = 0; i <= 4; i++) {
      const u = -0.1 + i * 0.3;
      const wob = (r() - 0.5) * 0.12;
      pts.push(vert ? [b.x + b.w * (t + wob * 0.6 + (u - 0.5) * 0.12 * (k % 2 ? 1 : -1)), b.y + b.h * u] : [b.x + b.w * u, b.y + b.h * (t + wob * 0.6 + (u - 0.5) * 0.12 * (k % 2 ? 1 : -1))]);
    }
    out.push(spline(pts, 6));
  }
  return { curves: out, vert };
}
export function pane(c, s, color, o = {}) {
  const seed = o.seed ?? paneSeed++;
  const r = makeRng(seed * 7 + 3);
  const b = s.bounds, area = b.w * b.h, md = Math.min(b.w, b.h);
  const base = toneVary(color, r, o.vary ?? 1);
  const nc = o.cuts ?? (md >= 16 && area > 1000 ? Math.max(1, Math.min(4, Math.round(Math.sqrt(area) / 28))) : 0);
  const cc0 = nc ? cutCurves(b, nc, r) : null;
  c.save();
  c.clip(s.path);
  c.fillStyle = base; c.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
  // the pieces: each a different depth/hue of the same pot-metal colour
  if (cc0) {
    const { curves, vert } = cc0;
    const edges = [vert ? [[b.x - 4, b.y - 10], [b.x - 4, b.y + b.h + 10]] : [[b.x - 10, b.y - 4], [b.x + b.w + 10, b.y - 4]], ...curves, vert ? [[b.x + b.w + 4, b.y - 10], [b.x + b.w + 4, b.y + b.h + 10]] : [[b.x - 10, b.y + b.h + 4], [b.x + b.w + 10, b.y + b.h + 4]]];
    for (let k = 0; k < edges.length - 1; k++) {
      const p = new Path2D(), A = edges[k], B = edges[k + 1];
      p.moveTo(A[0][0], A[0][1]); for (const v of A) p.lineTo(v[0], v[1]); for (let i = B.length - 1; i >= 0; i--) p.lineTo(B[i][0], B[i][1]); p.closePath();
      c.fillStyle = toneVary(color, r, 1.3); c.globalAlpha = 0.85; c.fill(p); c.globalAlpha = 1;
      // each piece is thinner (lighter) in its middle
      const am = A[A.length >> 1], bm = B[B.length >> 1], ax = (am[0] + bm[0]) / 2, ay = (am[1] + bm[1]) / 2, rad = Math.max(8, Math.sqrt(area / (nc + 1)) * 0.75);
      const g = c.createRadialGradient(ax, ay, 0, ax, ay, rad);
      g.addColorStop(0, rgba(bright(color), 0.2)); g.addColorStop(1, 'rgba(0,0,0,0.16)');
      c.fillStyle = g; c.fill(p);
    }
  }
  // backlight: brightest where the light passes, deep toward the edges
  const lx = b.x + b.w * (o.lightAt?.[0] ?? 0.4), ly = b.y + b.h * (o.lightAt?.[1] ?? 0.34);
  const lr = Math.max(b.w, b.h) * 0.8 + 4;
  const lg = c.createRadialGradient(lx, ly, 0, lx, ly, lr);
  const lum = o.light ?? 0.65, lc = mix(bright(color), '#fff8e4', 0.12);
  lg.addColorStop(0, rgba(lc, lum)); lg.addColorStop(0.4, rgba(lc, lum * 0.25)); lg.addColorStop(0.75, 'rgba(0,0,0,0)'); lg.addColorStop(1, `rgba(0,0,0,${o.edge ?? 0.5})`);
  c.fillStyle = lg; c.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
  // streaks and seeds
  if (o.grain !== false && md > 5) {
    const pat = c.createPattern(glassTex(), 'repeat');
    if (pat.setTransform) pat.setTransform(new DOMMatrix().translate(r() * 200, r() * 200).rotate((r() - 0.5) * 50).scale(0.42 + r() * 0.2));
    c.globalAlpha = 0.75; c.fillStyle = pat; c.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4); c.globalAlpha = 1;
  }
  // paint: a smoky matt, then modelling — matt and stickwork hatching build up along the shadow side,
  // highlights are scraped back along the lit side
  if (o.mattAmt !== 0) matt(c, b, o.mattDir || [0.35, 1], (o.mattAmt ?? 0.36) * 1.0);
  if (o.tex !== false) texture(c, b, o.tex ?? 0.6);
  if (o.model !== 0 && md > 9) {
    const dv = o.mattDir || [0.35, 1], L = Math.hypot(dv[0], dv[1]) || 1, dx = dv[0] / L, dy = dv[1] / L;
    c.lineJoin = 'round';
    c.save(); c.translate(-dx * md * 0.14, -dy * md * 0.14);
    c.lineWidth = md * 0.42; c.strokeStyle = `rgba(${MATT},${0.44 * (o.model ?? 1)})`; c.stroke(s.path);
    const hp = c.createPattern(hatchTex(), 'repeat'); if (hp.setTransform) hp.setTransform(new DOMMatrix().rotate(Math.atan2(dy, dx) * 57.3 + 90).scale(0.5 + md * 0.006));
    c.lineWidth = md * 0.24; c.strokeStyle = hp; c.globalAlpha = 0.8 * (o.model ?? 1); c.stroke(s.path); c.globalAlpha = 1;
    c.restore();
    c.save(); c.translate(dx * md * 0.1, dy * md * 0.1);
    c.lineWidth = Math.max(1, md * 0.08); c.strokeStyle = 'rgba(255,250,232,0.4)'; c.stroke(s.path);
    c.restore();
  }
  if (o.paint) o.paint(c, b);
  // a soft glow where the light is strongest (the glass sings through the paint)
  if (o.glow !== 0 && md > 8) {
    c.globalCompositeOperation = 'lighter';
    const gg = c.createRadialGradient(lx, ly, 0, lx, ly, md * 0.5);
    gg.addColorStop(0, rgba(bright(color, 0.8), (o.glow ?? 0.28))); gg.addColorStop(1, rgba(color, 0));
    c.fillStyle = gg; c.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    c.globalCompositeOperation = 'source-over';
  }
  // painters reinforced every edge with a trace contour just inside the lead
  if (o.contour !== 0) { c.strokeStyle = 'rgba(26,12,5,0.7)'; c.lineWidth = o.contour ?? Math.min(2.6, 1.1 + md * 0.045); c.lineJoin = 'round'; c.stroke(s.path); }
  // thin leads between the pieces
  if (cc0) for (let k = 0; k < cc0.curves.length; k++) leadCame(c, cc0.curves[k], o.cutLead ?? Math.max(1.1, (o.lead ?? 2.6) * 0.55), false, seed + k * 11, 0.4);
  c.restore();
  leadCame(c, s.pts, (o.lead ?? 2.6) * (o.leadK ?? 1.15), true, seed, o.vary ?? 0.32);
  growPts(s.pts, 2);
}
// a lead line painted across glass (a leaded cut inside a larger shape)
export function cut(c, pts, w = 1.8, seed = 3) { leadCame(c, spline(pts, 6), w, false, seed); }

// ───────── composite parts ─────────
// A long sinuous body (neck, tail, serpent): cut into pieces along its length, each piece
// leaded, scaled like ornament, with a pale belly band. Returns the sampled spine.
// o: { color, color2 (alternate pieces), belly (colour or null), bellySide (1|-1), pieces, scale (size), lead, paint }
export function tube(c, center, widths, o = {}) {
  const q = spline(center, 10);
  const W = typeof widths === 'function' ? widths : Array.isArray(widths) ? (t) => widths[0] + (widths[1] - widths[0]) * t : () => widths;
  const n = o.pieces || Math.max(2, Math.round(lengthOf(q) / 26));
  const idx = (k) => Math.round((k / n) * (q.length - 1));
  const order = o.order || [...Array(n).keys()];
  for (const k of order) {
    const i0 = idx(k), i1 = Math.min(q.length - 1, idx(k + 1) + 1);
    const seg = q.slice(i0, i1 + 1);
    if (seg.length < 2) continue;
    const t0 = i0 / (q.length - 1), t1 = i1 / (q.length - 1);
    const s = taper(seg, (t) => W(t0 + (t1 - t0) * t), 2, k === 0 || k === n - 1);
    const col = o.color2 && k % 2 ? o.color2 : o.color;
    const [tx, ty] = tangentAt(seg, Math.floor(seg.length / 2));
    const ang = Math.atan2(ty, tx);
    pane(c, s, col, {
      lead: o.lead ?? 2.4, mattDir: [-ty * (o.bellySide || 1), tx * (o.bellySide || 1)], mattAmt: o.mattAmt ?? 0.32, seed: (o.seed || 9) + k,
      paint: (cc, b) => {
        if (o.scale) scales(cc, b, o.scale, ang + (o.reverse ? Math.PI : 0), { mattA: 0.26 });
        if (o.paint) o.paint(cc, b, k, seg);
      },
    });
  }
  return q;
}

// A medallion: the round (or foiled) window each creature lives in. Drawn in monster units.
// m: { cx, cy, r, kind: 'round'|'quatre'|'foil', frame (FRAMES entry), ground: bool, seed,
//      gaps: [[a0,a1], …] (broken where a boss bursts through), only: [a0,a1] (draw just this arc of the rim) }
export function medallionOutline(m, R, n = 96) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    let rr = R;
    if (m.kind === 'quatre' || m.kind === 'foil') {
      const lobes = m.kind === 'quatre' ? 4 : 6, d = R * (lobes === 4 ? 0.38 : 0.26), rl = R - d;
      let best = 0;
      for (let k = 0; k < lobes; k++) {
        const phi = (k / lobes) * TAU + (lobes === 4 ? 0 : Math.PI / 6) - Math.PI / 2;
        const ca = Math.cos(a - phi), sa = Math.sin(a - phi);
        const disc = rl * rl - d * d * sa * sa;
        if (disc >= 0) best = Math.max(best, d * ca + Math.sqrt(disc));
      }
      rr = best;
    }
    pts.push([m.cx + Math.cos(a) * rr, m.cy + Math.sin(a) * rr]);
  }
  return pts;
}
const inGap = (a, gaps) => { if (!gaps) return false; a = ((a % TAU) + TAU) % TAU; for (const [g0, g1] of gaps) { const A = ((g0 % TAU) + TAU) % TAU, B = ((g1 % TAU) + TAU) % TAU; if (A <= B ? a >= A && a <= B : a >= A || a <= B) return true; } return false; };
function arcRuns(m, pts, gaps, only) {
  // split a closed outline into runs of points outside the gaps (and inside `only`)
  const n = pts.length, runs = [];
  let cur = null;
  for (let i = 0; i <= n; i++) {
    const p = pts[i % n], a = Math.atan2(p[1] - m.cy, p[0] - m.cx);
    const ok = !inGap(a, gaps) && (!only || inGap(a, [only]));
    if (ok) { if (!cur) { cur = []; runs.push(cur); } cur.push(p); } else cur = null;
  }
  if (runs.length > 1 && !gaps?.length && !only) { /* full ring */ }
  return runs;
}
export function medallion(c, m) {
  const F = m.frame, rng = makeRng(m.seed || 7);
  const gaps = m.gaps || null, only = m.only || null;
  const R = m.r;
  if (!only) {
    // the ground glass, cut into a few irregular panes
    const disc = shape(medallionOutline(m, R - 2));
    glass(c, disc, { color: F.bg, pieces: 1, lead: 0, lightAmt: 0.1, edgeDark: 0.5, grainAmt: 0.3, streakAmt: 0.2, light: [0.45, 0.35] });
    c.save(); c.clip(disc.path);
    { // backlight through the ground glass
      const lg = c.createRadialGradient(m.cx - R * 0.15, m.cy - R * 0.25, 0, m.cx, m.cy, R);
      lg.addColorStop(0, rgba(bright(F.bg), 0.42)); lg.addColorStop(0.55, rgba(bright(F.bg), 0.1)); lg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = lg; c.fillRect(m.cx - R, m.cy - R, R * 2, R * 2);
      const pat = c.createPattern(glassTex(), 'repeat'); c.globalAlpha = 0.6; c.fillStyle = pat; c.fillRect(m.cx - R, m.cy - R, R * 2, R * 2); c.globalAlpha = 1;
    }
    // pot-metal varies piece to piece: alternate panes a shade darker
    const cuts = 5 + Math.floor(rng() * 3), base = rng() * TAU;
    for (let k = 0; k < cuts; k++) {
      if (k % 2) continue;
      const a0 = base + (k / cuts) * TAU, a1 = base + ((k + 1) / cuts) * TAU;
      c.fillStyle = rgba(F.bg2, 0.55); c.beginPath(); c.moveTo(m.cx, m.cy);
      for (let j = 0; j <= 8; j++) { const a = a0 + (a1 - a0) * (j / 8); c.lineTo(m.cx + Math.cos(a) * R * 1.2, m.cy + Math.sin(a) * R * 1.2); }
      c.closePath(); c.fill();
    }
    diaper(c, disc.bounds, F.diaper, rng, F);
    texture(c, disc.bounds, 0.5, 0.45);
    // a halo of matt toward the rim, light at the heart
    const g = c.createRadialGradient(m.cx, m.cy - R * 0.1, R * 0.2, m.cx, m.cy, R);
    g.addColorStop(0, 'rgba(255,255,240,0.04)'); g.addColorStop(0.7, `rgba(${MATT},0.05)`); g.addColorStop(1, `rgba(${MATT},0.5)`);
    c.fillStyle = g; c.fillRect(m.cx - R, m.cy - R, R * 2, R * 2);
    // ground: a strip of hills, painted with tufts
    if (m.ground) {
      const gy = m.groundY ?? (m.cy + R * 0.78);
      const hill = [[m.cx - R * 1.1, gy + 4]];
      for (let i = 0; i <= 8; i++) { const x = m.cx - R * 1.1 + (i / 8) * R * 2.2; hill.push([x, gy - 4 - Math.sin(i * 1.7 + rng() * 2) * 5 - rng() * 3]); }
      hill.push([m.cx + R * 1.1, gy + 40], [m.cx - R * 1.1, gy + 40]);
      const hs = smooth(hill, 4);
      pane(c, hs, F.ground, { lead: 2.2, mattDir: [0, 1], mattAmt: 0.4, paint: (cc, b) => {
        for (let i = 0; i < 14; i++) { const x = b.x + 6 + rng() * (b.w - 12), y = gy + rng() * 10; for (let j = -1; j <= 1; j++) brush(cc, [[x, y + 4], [x + j * 3, y - 2], [x + j * 5, y - 6]], 1.2, TRACE_S, 'end'); }
        scrape(cc, [[b.x, gy - 2], [b.x + b.w, gy - 6]], 0.7, 0.25);
      } });
    }
    // radial leads cutting the ground
    for (let k = 0; k < cuts; k++) {
      const a = base + (k / cuts) * TAU + (rng() - 0.5) * 0.2;
      const r0 = R * (0.55 + rng() * 0.25);
      cut(c, [[m.cx + Math.cos(a) * r0, m.cy + Math.sin(a) * r0], [m.cx + Math.cos(a + 0.08) * (R * 0.8 + r0 * 0.2), m.cy + Math.sin(a + 0.08) * (R * 0.8 + r0 * 0.2)], [m.cx + Math.cos(a) * R, m.cy + Math.sin(a) * R]], 1.6, 40 + k);
    }
    c.restore();
  }
  // rim: pearl row, coloured band with painted ornament, iron armature
  const runsFor = (rad) => arcRuns(m, medallionOutline(m, rad, 160), gaps, only);
  // band
  for (const run of runsFor(R + 6)) {
    if (run.length < 3) continue;
    const inner = arcRuns(m, medallionOutline(m, R + 1, 160), gaps, only);
    void inner;
    const outerRun = run, innerRun = run.map(([x, y]) => { const a = Math.atan2(y - m.cy, x - m.cx), d = Math.hypot(x - m.cx, y - m.cy); return [m.cx + Math.cos(a) * (d - 11), m.cy + Math.sin(a) * (d - 11)]; });
    const bandPts = outerRun.map(([x, y]) => { const a = Math.atan2(y - m.cy, x - m.cx), d = Math.hypot(x - m.cx, y - m.cy); return [m.cx + Math.cos(a) * (d + 5), m.cy + Math.sin(a) * (d + 5)]; });
    const s = shape(bandPts.concat(innerRun.slice().reverse()));
    glass(c, s, { color: F.band, pieces: 1, lead: 0, lightAmt: 0.25, edgeDark: 0.35, grainAmt: 0.3 });
    c.save(); c.clip(s.path);
    c.fillStyle = rgba(bright(F.band), 0.25); c.fill(s.path);
    const mid = outerRun.map(([x, y]) => { const a = Math.atan2(y - m.cy, x - m.cx), d = Math.hypot(x - m.cx, y - m.cy); return [m.cx + Math.cos(a) * (d - 0.5), m.cy + Math.sin(a) * (d - 0.5)]; });
    const at = (i, off) => { const [x, y] = mid[Math.max(0, Math.min(mid.length - 1, i))]; const a = Math.atan2(y - m.cy, x - m.cx); return [x + Math.cos(a) * off, y + Math.sin(a) * off]; };
    const border = F.border || 'pearls', step = 13;
    if (border === 'chevron') {
      // alternating pieces of two colours, cut on the slant
      for (let i = 0, k = 0; i < mid.length - 1; i += step, k++) {
        const j = Math.min(mid.length - 1, i + step);
        c.fillStyle = k % 2 ? (F.band2 || F.band) : F.band;
        c.beginPath(); const q = [at(i - 3, 6), at(i + 3, -6), at(j + 3, -6), at(j - 3, 6)]; c.moveTo(...q[0]); for (const v of q) c.lineTo(...v); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,248,226,0.18)'; c.fill();
      }
    } else if (border === 'foliage') {
      // a running leaf-scroll painted in trace, the ground scraped light around it
      const st = []; for (let i = 0; i < mid.length; i += 2) st.push(at(i, Math.sin(i * 0.45) * 3.2));
      line(c, st, 1.3, TRACE, 1);
      for (let i = 4; i < mid.length - 2; i += 7) { const p0 = at(i, Math.sin(i * 0.45) * 3.2), side = (i / 7) % 2 ? 1 : -1, p1 = at(i + 3, side * 5); brush(c, [p0, [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2], p1], 2.4, TRACE, 'end'); }
    } else if (border === 'fillet') {
      // a thin white fillet along the inner edge
      const fil = []; for (let i = 0; i < mid.length; i++) fil.push(at(i, -6.5));
      c.strokeStyle = F.pearl; c.lineWidth = 3.4; c.beginPath(); c.moveTo(...fil[0]); for (const v of fil) c.lineTo(...v); c.stroke();
      for (let i = 2; i < mid.length; i += 6) dot(c, ...at(i, 1), 1.4, 'rgba(255,248,226,0.55)');
    } else {
      // a zig-zag of trace with scraped dots between (13th c. borders)
      const zig = []; for (let i = 0; i < mid.length; i += 2) zig.push(at(i, (i / 2) % 2 ? 4.5 : -4.5));
      line(c, zig, 1.2, TRACE, 1);
      for (let i = 1; i < mid.length; i += 4) dot(c, mid[i][0], mid[i][1], 1.2, 'rgba(255,248,226,0.65)');
    }
    matt(c, s.bounds, [0, 1], 0.2);
    c.restore();
    // leads: inner and outer edges, and cross-cuts every so often
    leadCame(c, bandPts, 3.4, false, 91);
    leadCame(c, innerRun, 2.6, false, 92);
    for (let i = border === 'chevron' ? 0 : 6; i < run.length - 3; i += 13) cut(c, [innerRun[Math.max(0, i - (border === 'chevron' ? 3 : 0))], bandPts[Math.min(run.length - 1, i + (border === 'chevron' ? 3 : 0))]], 2, 100 + i);
  }
  // pearls just inside the band
  if ((F.border || 'pearls') === 'pearls') for (const run of runsFor(R - 1.5)) if (run.length > 2) pearls(c, run, 2.3, F.pearl, 1.25);
  // iron armature: the heavy outermost ring
  for (const run of runsFor(R + 12)) if (run.length > 2) leadCame(c, run, 6.8, !gaps && !only, 93, 0.22);
  // broken ends where something burst through: jagged teeth of glass
  if (gaps) for (const [g0, g1] of gaps) for (const a of [g0, g1]) {
    const dir = a === g0 ? -1 : 1;
    const ca = Math.cos(a), sa = Math.sin(a);
    const P = (rr, da) => [m.cx + Math.cos(a + da * dir * -1) * rr, m.cy + Math.sin(a + da * dir * -1) * rr];
    void ca; void sa;
    const jag = [P(R - 6, 0.02), P(R, -0.05), P(R + 4, 0.04), P(R + 9, -0.03), P(R + 14, 0.03), P(R + 14, 0.12), P(R - 6, 0.12)];
    pane(c, poly(jag), F.band, { lead: 2, mattAmt: 0.3 });
  }
  growPts([[m.cx - R - 16, m.cy - R - 16], [m.cx + R + 16, m.cy + R + 16]]);
}

// Painted diaper on a medallion's ground glass: the background ornament of 13th c. windows.
export function diaper(c, b, kind, rng, F = {}) {
  c.save();
  const col = 'rgba(14,8,6,0.55)';
  if (kind === 'vine') {
    // vine scrolls: waving stems with curled tendrils and leaves
    c.strokeStyle = col; c.lineWidth = 1.4; c.lineCap = 'round';
    for (let y = b.y + 10, row = 0; y < b.y + b.h; y += 30, row++) {
      c.beginPath(); for (let x = b.x - 10; x <= b.x + b.w + 10; x += 3) { const yy = y + Math.sin((x + row * 20) * 0.11) * 8; if (x === b.x - 10) c.moveTo(x, yy); else c.lineTo(x, yy); } c.stroke();
      for (let x = b.x + (row % 2) * 14; x < b.x + b.w; x += 28) {
        const yy = y + Math.sin((x + row * 20) * 0.11) * 8, sd = ((x / 28) | 0) % 2 ? 1 : -1;
        c.beginPath(); for (let t = 0; t < 4.6; t += 0.3) { const r = 1 + t * 1.3; const px = x + 3 + Math.cos(t * sd) * r, py = yy + sd * 7 + Math.sin(t * sd) * r * sd; if (!t) c.moveTo(px, py); else c.lineTo(px, py); } c.stroke();
        brush(c, [[x - 6, yy], [x - 10, yy - sd * 5], [x - 15, yy - sd * 7]], 3.4, col, 'end');
        dot(c, x - 2, yy - sd * 3, 1, 'rgba(255,248,226,0.4)');
      }
    }
  } else if (kind === 'quatrefoil') {
    c.strokeStyle = col; c.lineWidth = 1.2;
    const s = 20;
    for (let y = b.y; y < b.y + b.h + s; y += s) for (let x = b.x + ((((y - b.y) / s) | 0) % 2 ? s / 2 : 0); x < b.x + b.w + s; x += s) {
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2; c.beginPath(); c.arc(x + Math.cos(a) * 3.6, y + Math.sin(a) * 3.6, 3.6, a - 1.9, a + 1.9); c.stroke(); }
      dot(c, x, y, 1.3, 'rgba(255,248,226,0.45)');
    }
  } else if (kind === 'crosshatch') {
    c.strokeStyle = 'rgba(14,8,6,0.4)'; c.lineWidth = 0.8;
    const s = 7;
    for (let k = -b.h; k < b.w + b.h; k += s) { c.beginPath(); c.moveTo(b.x + k, b.y); c.lineTo(b.x + k - b.h, b.y + b.h); c.stroke(); c.beginPath(); c.moveTo(b.x + k - b.h, b.y); c.lineTo(b.x + k, b.y + b.h); c.stroke(); }
    for (let y = b.y; y < b.y + b.h; y += s * 4) for (let x = b.x + ((((y - b.y) / (s * 4)) | 0) % 2 ? s * 2 : 0); x < b.x + b.w; x += s * 4) { dot(c, x, y, 2.2, 'rgba(255,248,226,0.35)'); dot(c, x, y, 1, col); }
  } else if (kind === 'foliage') {
    // grisaille foliage: trefoil leaves on stems in trace, the background matted
    c.fillStyle = 'rgba(38,18,8,0.22)'; c.fillRect(b.x, b.y, b.w, b.h);
    c.strokeStyle = col; c.lineWidth = 1.3; c.lineCap = 'round';
    for (let y = b.y + 8, row = 0; y < b.y + b.h; y += 24, row++) for (let x = b.x + (row % 2) * 12; x < b.x + b.w; x += 24) {
      c.beginPath(); c.moveTo(x - 10, y + 8); c.quadraticCurveTo(x - 2, y + 6, x, y); c.stroke();
      for (let k = -1; k <= 1; k++) { const a = -Math.PI / 2 + k * 0.9; c.fillStyle = 'rgba(255,240,200,0.3)'; c.beginPath(); c.ellipse(x + Math.cos(a) * 4, y + Math.sin(a) * 4, 3.6, 2, a, 0, TAU); c.fill(); c.stroke(); }
    }
  } else if (kind === 'quarries') {
    // white glass quarries in a diamond lattice of lead, each with a silver-stain flower
    const s = 18;
    for (let y = b.y - s, row = 0; y < b.y + b.h + s; y += s / 2, row++) for (let x = b.x - s + (row % 2) * (s / 2); x < b.x + b.w + s; x += s) {
      c.fillStyle = 'rgba(232,192,64,0.7)';
      for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.ellipse(x + Math.cos(a) * 2.4, y + Math.sin(a) * 2.4, 2.2, 1.3, a, 0, TAU); c.fill(); }
      c.strokeStyle = 'rgba(14,8,6,0.5)'; c.lineWidth = 0.7; c.beginPath(); c.arc(x, y, 1.2, 0, TAU); c.stroke();
    }
    for (let k = -b.h; k < b.w + b.h; k += s) { leadCame(c, [[b.x + k, b.y], [b.x + k - b.h, b.y + b.h]], 1.4, false, 300 + k); leadCame(c, [[b.x + k - b.h, b.y], [b.x + k, b.y + b.h]], 1.4, false, 400 + k); }
  } else if (kind === 'lattice') {
    // a trellis of trace lines with a cross-dot in each lozenge
    c.strokeStyle = col; c.lineWidth = 1;
    const s = 15;
    for (let k = -b.h; k < b.w + b.h; k += s) { c.beginPath(); c.moveTo(b.x + k, b.y); c.lineTo(b.x + k - b.h, b.y + b.h); c.stroke(); c.beginPath(); c.moveTo(b.x + k - b.h, b.y); c.lineTo(b.x + k, b.y + b.h); c.stroke(); }
    for (let y = b.y; y < b.y + b.h; y += s) for (let x = b.x + ((y - b.y) / s % 2 ? s / 2 : 0); x < b.x + b.w; x += s) { dot(c, x + s / 2, y + s / 2, 1.3, col); }
  } else if (kind === 'stars') {
    for (let i = 0; i < 46; i++) { const x = b.x + rng() * b.w, y = b.y + rng() * b.h, r = 2 + rng() * 2; c.strokeStyle = col; c.lineWidth = 0.9; c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; c.moveTo(x, y); c.lineTo(x + Math.cos(a) * r * (k % 2 ? 0.5 : 1), y + Math.sin(a) * r * (k % 2 ? 0.5 : 1)); } c.stroke(); dot(c, x, y, 0.8, 'rgba(255,248,226,0.4)'); }
  } else {
    // rinceau / scroll: spiralling vine stems with little leaves
    c.strokeStyle = col; c.lineWidth = 1.1; c.lineCap = 'round';
    const s = 26;
    for (let y = b.y - s; y < b.y + b.h + s; y += s) for (let x = b.x - s + ((y - b.y) / s % 2 ? s / 2 : 0); x < b.x + b.w + s; x += s) {
      c.beginPath();
      for (let t = 0; t < 2.6 * Math.PI; t += 0.25) { const r = 1.2 + t * 1.25; const px = x + Math.cos(t) * r, py = y + Math.sin(t) * r; if (t === 0) c.moveTo(px, py); else c.lineTo(px, py); }
      c.stroke();
      if (kind === 'rinceau') { c.beginPath(); c.ellipse(x + 9, y - 6, 3, 1.4, -0.6, 0, TAU); c.stroke(); }
      dot(c, x, y, 1, 'rgba(255,248,226,0.35)');
    }
  }
  c.restore();
}

// Fangs along a jaw line: each a pane of white glass with a trace edge
export function fangs(c, pts, size, down = true, color = '#efe6cc', curve = 0.25) {
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i], s = size * (0.75 + 0.5 * ((i * 7) % 3) / 2), d = down ? 1 : -1;
    const sh = smooth([[x - s * 0.42, y], [x + s * 0.42, y], [x + s * curve * 0.6, y + s * 1.1 * d], [x + s * curve, y + s * 1.55 * d]], 3);
    pane(c, sh, color, { lead: Math.max(0.8, s * 0.22), mattAmt: 0.25, tex: false, light: 0.4 });
  }
}
// forked tongue
export function tongue(c, pts, w, color) {
  const end = pts[pts.length - 1], prev = pts[pts.length - 2];
  const dx = end[0] - prev[0], dy = end[1] - prev[1], L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L;
  const f1 = [end[0] + ux * w * 2.4 - uy * w * 1.4, end[1] + uy * w * 2.4 + ux * w * 1.4], f2 = [end[0] + ux * w * 2.4 + uy * w * 1.4, end[1] + uy * w * 2.4 - ux * w * 1.4];
  pane(c, taper(pts.concat([f1]), [w, w * 0.25], 6), color, { lead: 1.4, mattAmt: 0.2 });
  pane(c, taper([end, f2], [w * 0.7, w * 0.2], 6), color, { lead: 1.4, mattAmt: 0.2 });
}
// curved claws (talons) from a point, fanning along angle a
export function talons(c, x, y, a, n = 3, len = 9, color = '#ece2c4', spread = 0.45) {
  for (let i = 0; i < n; i++) {
    const aa = a + (i - (n - 1) / 2) * spread;
    const bx = x + Math.cos(aa) * 2, by = y + Math.sin(aa) * 2;
    const tx = x + Math.cos(aa) * len, ty = y + Math.sin(aa) * len;
    const cx = x + Math.cos(aa - 0.45) * len * 0.75, cy = y + Math.sin(aa - 0.45) * len * 0.75;
    pane(c, taper([[bx, by], [cx, cy], [tx, ty]], [len * 0.42, len * 0.06], 5), color, { lead: Math.max(0.9, len * 0.13), mattAmt: 0.3, tex: false });
  }
}
// rows of flame tongues (fire, manes of fire, holy flame)
export function flames(c, base, h, w, n, cols, seed = 5) {
  const r = makeRng(seed);
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) : 0.5, x = base[0] + (t - 0.5) * w, hh = h * (0.55 + 0.45 * Math.sin(t * Math.PI)) * (0.8 + r() * 0.4);
    const lean = (r() - 0.5) * hh * 0.5;
    const s = smooth([[x - w / n * 0.7, base[1]], [x - w / n * 0.5, base[1] - hh * 0.45], [x + lean, base[1] - hh], [x + w / n * 0.25, base[1] - hh * 0.5], [x + w / n * 0.7, base[1]]], 5);
    pane(c, s, cols[i % cols.length], { lead: 1.8, mattAmt: 0.15, light: 0.45, paint: (cc, b) => { brush(cc, [[x, base[1] - 2], [x + lean * 0.3, base[1] - hh * 0.4], [x + lean * 0.7, base[1] - hh * 0.8]], 1.4, TRACE_S, 'both'); } });
  }
}
