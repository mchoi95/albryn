// Monster rigs: archetypes describe parts drawn in a shared 200×200 "monster space"
// (ground at y≈190). Each part is baked once into a trimmed canvas and animated around a pivot.
import { makeCanvas, rgba } from '../util.js';
import { silhouette } from '../glass.js';

const SPACE = { x: -70, y: -80, w: 340, h: 320 };
let scratch = null;

function trim(src) {
  const ctx = src.getContext('2d');
  const { width: w, height: h } = src;
  const data = ctx.getImageData(0, 0, w, h).data;
  let x0 = w, y0 = h, x1 = -1, y1 = -1;
  for (let y = 0; y < h; y += 2) {
    const row = y * w * 4;
    for (let x = 0; x < w; x += 2) {
      if (data[row + x * 4 + 3] > 4) {
        if (x < x0) x0 = x; if (x > x1) x1 = x;
        if (y < y0) y0 = y; if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  x0 = Math.max(0, x0 - 3); y0 = Math.max(0, y0 - 3);
  x1 = Math.min(w - 1, x1 + 3); y1 = Math.min(h - 1, y1 + 3);
  const out = makeCanvas(x1 - x0 + 1, y1 - y0 + 1);
  out.getContext('2d').drawImage(src, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
  return { canvas: out, px: x0, py: y0 };
}

// parts: [{name, z, pivot:[x,y], anim, draw(ctx)}]
export function bakeRig(def, bakeScale) {
  const W = Math.ceil(SPACE.w * bakeScale), H = Math.ceil(SPACE.h * bakeScale);
  if (!scratch || scratch.width < W || scratch.height < H) scratch = makeCanvas(W, H);
  const parts = [];
  for (const p of def.parts) {
    const ctx = scratch.getContext('2d');
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, scratch.width, scratch.height);
    ctx.setTransform(bakeScale, 0, 0, bakeScale, -SPACE.x * bakeScale, -SPACE.y * bakeScale);
    p.draw(ctx);
    const t = trim(scratch);
    if (!t) continue;
    parts.push({
      name: p.name, z: p.z || 0, anim: p.anim || null,
      pivot: p.pivot || [100, 100],
      canvas: t.canvas, flash: silhouette(t.canvas),
      // top-left of the trimmed canvas, in monster units
      ux: SPACE.x + t.px / bakeScale, uy: SPACE.y + t.py / bakeScale,
      uw: t.canvas.width / bakeScale, uh: t.canvas.height / bakeScale,
    });
  }
  parts.sort((a, z) => a.z - z.z);
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of parts) { x0 = Math.min(x0, p.ux); y0 = Math.min(y0, p.uy); x1 = Math.max(x1, p.ux + p.uw); y1 = Math.max(y1, p.uy + p.uh); }
  const rig = {
    parts, bakeScale, bounds: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 },
    floating: !!def.floating, glow: def.glow || '#ffffff', eyes: def.eyes || [], ground: def.ground ?? 190,
    core: def.core || [100, 120], aura: def.aura || null,
  };
  rig.bloom = makeBloom(rig);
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
  // second pass to soften blockiness where ctx.filter is unsupported
  const tiny = makeCanvas(out.width / 3, out.height / 3);
  tiny.getContext('2d').drawImage(out, 0, 0, tiny.width, tiny.height);
  ox.clearRect(0, 0, out.width, out.height);
  ox.globalAlpha = 0.6;
  ox.drawImage(tiny, 0, 0, out.width, out.height);
  ox.globalAlpha = 1;
  ox.globalCompositeOperation = 'lighter';
  ox.drawImage(small, pad, pad, snap.canvas.width / 2, snap.canvas.height / 2);
  // threshold: multiply by itself so only the brightest glass blooms
  const copy = makeCanvas(out.width, out.height);
  copy.getContext('2d').drawImage(out, 0, 0);
  ox.globalCompositeOperation = 'multiply';
  ox.drawImage(copy, 0, 0);
  ox.drawImage(copy, 0, 0);
  ox.globalCompositeOperation = 'destination-in';
  ox.drawImage(copy, 0, 0);
  ox.globalCompositeOperation = 'source-over';
  // snapshot pixel 0 is unit (bounds.x - 4/s); `out` is at s/2 px per unit, offset by pad
  const k = s / 2;
  const u0x = rig.bounds.x - 4 / s, u0y = rig.bounds.y - 4 / s;
  return { canvas: out, ux: u0x - pad / k, uy: u0y - pad / k, uw: out.width / k, uh: out.height / k };
}

function animTransform(a, t) {
  if (!a) return null;
  const s = Math.sin(t * (a.speed || 1) * Math.PI * 2 + (a.phase || 0));
  switch (a.type) {
    case 'sway': return { rot: s * (a.amp || 0.05) };
    case 'flap': return { rot: s * (a.amp || 0.3), sx: 1 - (a.squash || 0) * (0.5 + 0.5 * s) };
    case 'bob': return { dy: s * (a.amp || 2) };
    case 'breathe': return { sy: 1 + s * (a.amp || 0.02), sx: 1 - s * (a.amp || 0.02) * 0.5 };
    case 'pulse': return { sx: 1 + s * (a.amp || 0.04), sy: 1 + s * (a.amp || 0.04) };
    case 'swaybob': return { rot: s * (a.amp || 0.05), dy: Math.cos(t * (a.speed || 1) * Math.PI * 2 + (a.phase || 0)) * (a.bob || 1.5) };
    default: return null;
  }
}

// Draw a rig. (x,y) is where monster-space point (100, ground) lands on screen; s = px per unit.
// opts: { t, flash (0..1), alpha, lunge (0..1), squash, tint }
export function drawRig(ctx, rig, x, y, s, opts = {}) {
  const t = opts.t || 0;
  ctx.save();
  ctx.translate(x, y);
  const lunge = opts.lunge || 0;
  const breathe = 1 + Math.sin(t * 1.6) * 0.008;
  const sc = s * (1 + lunge * 0.18);
  ctx.scale(sc, sc * breathe * (1 - (opts.squash || 0)));
  const bob = rig.floating ? Math.sin(t * 1.3) * 3.5 : 0;
  ctx.translate(-100, -rig.ground + bob + lunge * 10);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  for (const p of rig.parts) {
    const a = animTransform(p.anim, t);
    ctx.save();
    if (a) {
      ctx.translate(p.pivot[0], p.pivot[1] + (a.dy || 0));
      if (a.rot) ctx.rotate(a.rot);
      if (a.sx || a.sy) ctx.scale(a.sx || 1, a.sy || 1);
      ctx.translate(-p.pivot[0], -p.pivot[1]);
    }
    ctx.drawImage(p.canvas, p.ux, p.uy, p.uw, p.uh);
    if (opts.flash > 0) {
      ctx.globalAlpha = (opts.alpha ?? 1) * opts.flash;
      ctx.drawImage(p.flash, p.ux, p.uy, p.uw, p.uh);
      ctx.globalAlpha = opts.alpha ?? 1;
    }
    ctx.restore();
  }
  if (rig.bloom && opts.bloom !== 0 && !opts.noBloom) {
    const b = rig.bloom;
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = (opts.alpha ?? 1) * (opts.bloom ?? 0.6);
    ctx.drawImage(b.canvas, b.ux, b.uy, b.uw, b.uh);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.restore();
}

// Composite a whole rig (static pose) into one canvas — used for death shatter and portraits.
export function rigSnapshot(rig, s, t = 0) {
  const b = rig.bounds;
  const c = makeCanvas(b.w * s + 8, b.h * s + 8);
  const ctx = c.getContext('2d');
  drawRig(ctx, rig, (100 - b.x) * s + 4, (rig.ground - b.y) * s + 4, s, { t, noBloom: true });
  return { canvas: c, ox: b.x, oy: b.y };
}
