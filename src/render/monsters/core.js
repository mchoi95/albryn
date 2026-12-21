// Monster rigs. A design describes parts drawn in a shared "monster space" (200×200 medallion at
// centre (100,100), ground near y≈190). Each part is baked once into a trimmed canvas and animated
// around a pivot. Parts may hang from a parent (neck → head → jaw; tail segment → next segment),
// so a breath, a coil or a lunge travels down the whole chain.
//
// Part fields: { name, z, pivot:[x,y], parent, anim:{type,amp,speed,phase}, react:{lunge:{rot,dx,dy,s}, recoil:{…}}, draw(ctx) }
// Design fields: { parts, frame:{cx,cy,r,kind,frame,ground,gaps,front:[[a0,a1]…]}, ground, floating, glow, core, eyes }
import { makeCanvas } from '../util.js';
import { silhouette } from '../glass.js';
import { BB, resetBB, medallion } from './kit.js';

const SPACE = { x: -170, y: -170, w: 540, h: 430 };
let scratch = null;

function trimBox(src, box, bakeScale) {
  // trim to the drawing's own bounding box (no pixel readback)
  const w = src.width, h = src.height;
  let x0 = Math.floor((box.x0 - SPACE.x) * bakeScale) - 3, y0 = Math.floor((box.y0 - SPACE.y) * bakeScale) - 3;
  let x1 = Math.ceil((box.x1 - SPACE.x) * bakeScale) + 3, y1 = Math.ceil((box.y1 - SPACE.y) * bakeScale) + 3;
  x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(w - 1, x1); y1 = Math.min(h - 1, y1);
  if (x1 <= x0 || y1 <= y0) return null;
  const out = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return { canvas: out, px: x0, py: y0 };
}
function trimScan(src) {
  const ctx = src.getContext('2d');
  const { width: w, height: h } = src;
  const data = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y += 2) {
    const row = y * w * 4;
    for (let x = 0; x < w; x += 2) if (data[row + x * 4 + 3] > 4) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3); x1 = Math.min(w - 1, x1 + 3); y1 = Math.min(h - 1, y1 + 3);
  const out = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return { canvas: out, px: x0, py: y0 };
}

function outerCame(scratch, w, bakeScale) {
  const pad = w + 1;
  const x0 = Math.max(0, Math.floor((BB.x0 - pad - SPACE.x) * bakeScale)), y0 = Math.max(0, Math.floor((BB.y0 - pad - SPACE.y) * bakeScale));
  const x1 = Math.min(scratch.width, Math.ceil((BB.x1 + pad - SPACE.x) * bakeScale)), y1 = Math.min(scratch.height, Math.ceil((BB.y1 + pad - SPACE.y) * bakeScale));
  const sw = x1 - x0, sh = y1 - y0;
  if (sw <= 0 || sh <= 0) return;
  const sil = makeCanvas(sw, sh), sc = sil.getContext('2d');
  sc.drawImage(scratch, x0, y0, sw, sh, 0, 0, sw, sh);
  sc.globalCompositeOperation = 'source-in'; sc.fillStyle = '#15100c'; sc.fillRect(0, 0, sw, sh);
  const ctx = scratch.getContext('2d');
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalCompositeOperation = 'destination-over';
  const R = w * bakeScale;
  for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; ctx.drawImage(sil, x0 + Math.cos(a) * R, y0 + Math.sin(a) * R); }
  ctx.restore();
  BB.x0 -= pad; BB.y0 -= pad; BB.x1 += pad; BB.y1 += pad;
}
export function bakeRig(def, bakeScale) {
  // medallion figures press against their border: enlarge the creature (not the frame) unless told otherwise
  if (def.frame && def.bodyScale == null) def = { ...def, bodyScale: def.fill ?? (def.boss ? 1 : 1.14), bodyOrigin: def.bodyOrigin || [def.frame.cx, def.frame.cy + 6] };
  const W = Math.ceil(SPACE.w * bakeScale), H = Math.ceil(SPACE.h * bakeScale);
  if (!scratch || scratch.width < W || scratch.height < H) scratch = makeCanvas(Math.max(W, scratch?.width || 0), Math.max(H, scratch?.height || 0));
  const defs = def.parts.slice();
  if (def.frame) {
    const f = def.frame;
    defs.push({ name: 'frame', z: -1000, fixed: true, draw: (c) => medallion(c, f) });
    for (const [i, arc] of (f.front || []).entries()) defs.push({ name: 'frameFront' + i, z: 1000 + i, fixed: true, draw: (c) => medallion(c, { ...f, only: arc, gaps: null }) });
  }
  const parts = [];
  for (const p of defs) {
    const ctx = scratch.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, scratch.width, scratch.height);
    ctx.setTransform(bakeScale, 0, 0, bakeScale, -SPACE.x * bakeScale, -SPACE.y * bakeScale);
    resetBB();
    // bosses: the creature is drawn larger than its window, about bodyOrigin
    const K = !p.fixed && def.bodyScale ? def.bodyScale : 1, O = def.bodyOrigin || [100, 100];
    if (K !== 1) { ctx.translate(O[0], O[1]); ctx.scale(K, K); ctx.translate(-O[0], -O[1]); }
    p.draw(ctx);
    if (K !== 1) { BB.x0 = O[0] + (BB.x0 - O[0]) * K; BB.x1 = O[0] + (BB.x1 - O[0]) * K; BB.y0 = O[1] + (BB.y0 - O[1]) * K; BB.y1 = O[1] + (BB.y1 - O[1]) * K; }
    // the heavy outer came: a thick lead running round the whole silhouette of each figure piece
    const came = p.came ?? (def.frame && !p.fixed ? (def.came ?? 2.3) : 0);
    if (came > 0 && isFinite(BB.x0)) outerCame(scratch, came, bakeScale);
    const t = isFinite(BB.x0) && !p.scan ? trimBox(scratch, BB, bakeScale) : trimScan(scratch);
    if (!t) continue;
    parts.push({
      name: p.name, z: p.z || 0, anim: p.anim || null, react: p.react || null, parent: p.parent || null, fixed: !!p.fixed,
      pivot: (() => { const pv = p.pivot || [100, 100]; const K = !p.fixed && def.bodyScale ? def.bodyScale : 1, O = def.bodyOrigin || [100, 100]; return [O[0] + (pv[0] - O[0]) * K, O[1] + (pv[1] - O[1]) * K]; })(),
      canvas: t.canvas, flash: p.fixed ? null : silhouette(t.canvas),
      ux: SPACE.x + t.px / bakeScale, uy: SPACE.y + t.py / bakeScale,
      uw: t.canvas.width / bakeScale, uh: t.canvas.height / bakeScale,
    });
  }
  // transforms are evaluated in definition order (parents first); drawing in z order
  const order = parts.slice();
  parts.sort((a, z) => a.z - z.z);
  const box = (list) => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const p of list) { x0 = Math.min(x0, p.ux); y0 = Math.min(y0, p.uy); x1 = Math.max(x1, p.ux + p.uw); y1 = Math.max(y1, p.uy + p.uh); }
    return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
  };
  const body = parts.filter((p) => !p.fixed);
  const rig = {
    parts, order, bakeScale, bounds: box(body), fbounds: box(parts),
    floating: !!def.floating, glow: def.glow || '#ffffff', eyes: def.eyes || [], ground: def.ground ?? 190,
    core: (() => { const cv = def.core || [100, 120], K = def.bodyScale || 1, O = def.bodyOrigin || [100, 100]; return [O[0] + (cv[0] - O[0]) * K, O[1] + (cv[1] - O[1]) * K]; })(), aura: def.aura || null, frame: def.frame || null,
    boss: !!def.boss,
  };
  rig.bloom = def.frame && !def.bloom ? null : makeBloom(rig);
  return rig;
}

// Cheap blur by down- then up-sampling a snapshot: drawn additively it makes the glass glow.
function makeBloom(rig) {
  const s = 0.5;
  const snap = rigSnapshot(rig, s);
  const small = makeCanvas(snap.canvas.width / 4, snap.canvas.height / 4);
  const sx = small.getContext('2d');
  sx.imageSmoothingQuality = 'high';
  sx.drawImage(snap.canvas, 0, 0, small.width, small.height);
  const pad = 16;
  const out = makeCanvas(snap.canvas.width / 2 + pad * 2, snap.canvas.height / 2 + pad * 2);
  const ox = out.getContext('2d');
  ox.imageSmoothingQuality = 'high';
  ox.filter && (ox.filter = 'blur(6px)');
  ox.drawImage(small, pad, pad, snap.canvas.width / 2, snap.canvas.height / 2);
  ox.filter && (ox.filter = 'none');
  const tiny = makeCanvas(out.width / 3, out.height / 3);
  tiny.getContext('2d').drawImage(out, 0, 0, tiny.width, tiny.height);
  ox.clearRect(0, 0, out.width, out.height);
  ox.globalAlpha = 0.6;
  ox.drawImage(tiny, 0, 0, out.width, out.height);
  ox.globalAlpha = 1;
  ox.globalCompositeOperation = 'lighter';
  ox.drawImage(small, pad, pad, snap.canvas.width / 2, snap.canvas.height / 2);
  const copy = makeCanvas(out.width, out.height);
  copy.getContext('2d').drawImage(out, 0, 0);
  ox.globalCompositeOperation = 'multiply';
  ox.drawImage(copy, 0, 0);
  ox.drawImage(copy, 0, 0);
  ox.globalCompositeOperation = 'destination-in';
  ox.drawImage(copy, 0, 0);
  ox.globalCompositeOperation = 'source-over';
  const k = s / 2;
  const u0x = rig.bounds.x - 4 / s, u0y = rig.bounds.y - 4 / s;
  return { canvas: out, ux: u0x - pad / k, uy: u0y - pad / k, uw: out.width / k, uh: out.height / k };
}

// ───────── animation ─────────
function animLocal(a, t) {
  if (!a) return null;
  const ph = t * (a.speed || 1) * Math.PI * 2 + (a.phase || 0);
  const s = Math.sin(ph);
  switch (a.type) {
    case 'sway': case 'coil': return { rot: s * (a.amp || 0.05) };
    case 'flap': return { rot: s * (a.amp || 0.3), sx: 1 - (a.squash || 0) * (0.5 + 0.5 * s) };
    case 'bob': return { dy: s * (a.amp || 2) };
    case 'breathe': return { sy: 1 + s * (a.amp || 0.02), sx: 1 + s * (a.amp || 0.02) * (a.wide ?? 0.4) };
    case 'pulse': return { sx: 1 + s * (a.amp || 0.04), sy: 1 + s * (a.amp || 0.04) };
    case 'swaybob': return { rot: s * (a.amp || 0.05), dy: Math.cos(ph) * (a.bob || 1.5) };
    case 'flicker': { const n = Math.sin(ph * 2.3) * 0.5 + Math.sin(ph * 5.1 + 1) * 0.3 + Math.sin(ph * 9.7 + 2) * 0.2; return { sy: 1 + n * (a.amp || 0.12), sx: 1 - n * (a.amp || 0.12) * 0.4, rot: Math.sin(ph * 1.7) * (a.rot || 0.04) }; }
    case 'drift': return { dx: Math.sin(ph) * (a.amp || 3), dy: Math.cos(ph * 0.73) * (a.amp || 3) * 0.7 };
    case 'blink': { const c = (ph / (Math.PI * 2)) % 1; const k = c < 0.06 ? Math.sin((c / 0.06) * Math.PI) : 0; return { sy: 1 - k * 0.92 }; }
    case 'spin': return { rot: ph * (a.amp || 1) };
    default: return null;
  }
}
// affine [a,b,c,d,e,f] helpers
const mul = (m, n) => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function localMatrix(p, t, L, R) {
  const a = animLocal(p.anim, t) || {};
  let rot = a.rot || 0, dx = a.dx || 0, dy = a.dy || 0, sx = a.sx || 1, sy = a.sy || 1;
  if (p.react) {
    const rl = p.react.lunge, rr = p.react.recoil;
    if (rl && L) { const k = L < 0 ? L * (rl.wind ?? 0.6) : L; rot += (rl.rot || 0) * k; dx += (rl.dx || 0) * k; dy += (rl.dy || 0) * k; if (rl.s) { sx *= 1 + rl.s * k; sy *= 1 + rl.s * k; } }
    if (rr && R) { rot += (rr.rot || 0) * R; dx += (rr.dx || 0) * R; dy += (rr.dy || 0) * R; if (rr.s) { sx *= 1 + rr.s * R; sy *= 1 + rr.s * R; } }
  }
  if (!rot && !dx && !dy && sx === 1 && sy === 1) return null;
  const [px, py] = p.pivot, c = Math.cos(rot), s = Math.sin(rot);
  // T(px+dx, py+dy) · R(rot) · S(sx,sy) · T(-px,-py)
  const A = c * sx, B = s * sx, C = -s * sy, D = c * sy;
  return [A, B, C, D, px + dx - (A * px + C * py), py + dy - (B * px + D * py)];
}

// Draw a rig. (x,y) is where monster-space point (100, ground) lands on screen; s = px per unit.
// opts: { t, flash (0..1), alpha, lunge (-1..1: negative = wind-up), recoil (0..1), squash,
//         frame (true: draw the medallion), frameAlpha, bodyAlpha (creature only), noBloom, bloom }
export function drawRig(ctx, rig, x, y, s, opts = {}) {
  const t = opts.t || 0, L = opts.lunge || 0, R = opts.recoil || 0;
  const showFrame = opts.frame ?? true;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(s, s);
  ctx.translate(-100, -rig.ground);
  const alpha = opts.alpha ?? 1, balpha = alpha * (opts.bodyAlpha ?? 1);
  // the medallion stays put; the creature moves within (and out of) it
  const body = [1, 0, 0, 1, 0, 0];
  const breathe = 1 + Math.sin(t * 1.6) * 0.006;
  const bob = rig.floating ? Math.sin(t * 1.3) * 3.5 : 0;
  // whole-body motion about the creature's heart: lunge forward (larger, lower), wind-up (smaller,
  // drawn back), recoil (knocked up and back, tilted)
  const [cx, cy] = rig.core;
  const kL = L > 0 ? L : L * 0.5;
  const sc = (1 + kL * 0.16 - R * 0.06) * breathe;
  const rot = -R * 0.07 + (L < 0 ? L * 0.04 : 0);
  const dyb = bob + kL * 16 - R * 8 + (opts.squash || 0) * 30;
  const cr = Math.cos(rot), sr = Math.sin(rot);
  const M = [cr * sc, sr * sc, -sr * sc, cr * sc * (1 - (opts.squash || 0)), 0, 0];
  M[4] = cx - (M[0] * cx + M[2] * cy) + R * 3;
  M[5] = cy + dyb - (M[1] * cx + M[3] * cy);
  void body;
  // world matrices, parents first
  const W = new Map();
  for (const p of rig.order) {
    if (p.fixed) continue;
    const parent = p.parent ? W.get(p.parent) : M;
    const loc = localMatrix(p, t, L, R);
    W.set(p.name, loc ? mul(parent || M, loc) : (parent || M));
  }
  for (const p of rig.parts) {
    if (!p.fixed && balpha <= 0) continue;
    if (p.fixed) {
      if (!showFrame) continue;
      ctx.globalAlpha = alpha * (opts.frameAlpha ?? 1);
      ctx.drawImage(p.canvas, p.ux, p.uy, p.uw, p.uh);
      ctx.globalAlpha = 1;
      continue;
    }
    const m = W.get(p.name);
    ctx.save();
    ctx.transform(m[0], m[1], m[2], m[3], m[4], m[5]);
    ctx.globalAlpha = balpha;
    ctx.drawImage(p.canvas, p.ux, p.uy, p.uw, p.uh);
    if (opts.flash > 0 && p.flash) {
      ctx.globalAlpha = balpha * opts.flash;
      ctx.drawImage(p.flash, p.ux, p.uy, p.uw, p.uh);
    }
    ctx.restore();
  }
  ctx.globalAlpha = 1;
  if (rig.bloom && opts.bloom !== 0 && !opts.noBloom) {
    const b = rig.bloom;
    ctx.save();
    ctx.transform(M[0], M[1], M[2], M[3], M[4], M[5]);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = balpha * (opts.bloom ?? 0.45);
    ctx.drawImage(b.canvas, b.ux, b.uy, b.uw, b.uh);
    ctx.restore();
  }
  ctx.restore();
}

// Composite a whole rig (static pose) into one canvas — used for death shatter and portraits.
// o.frame: include the medallion (default false, so existing callers get just the creature).
export function rigSnapshot(rig, s, t = 0, o = {}) {
  const b = o.frame ? rig.fbounds : rig.bounds;
  const c = makeCanvas(b.w * s + 8, b.h * s + 8);
  const ctx = c.getContext('2d');
  drawRig(ctx, rig, (100 - b.x) * s + 4, (rig.ground - b.y) * s + 4, s, { t, noBloom: true, frame: !!o.frame });
  return { canvas: c, ox: b.x, oy: b.y };
}
