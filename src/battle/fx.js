// Battle effects: particles, glass shatter, cracks, floating text, screen shake.
import { makeCanvas, voronoi, jitterSites, makeRng, rgba, mix, clamp, easeOutCubic, easeOutBack } from '../render/util.js';
import { glowSprite, shardSprite } from '../render/runes.js';
import { LEAD } from '../render/glass.js';

export const rnd = Math.random;
const TAU = Math.PI * 2;

// ───────── particles ─────────
// Every particle: {x,y,vx,vy,life,max,size,rot,vr,g,drag,kind:'sprite'|'glow'|'spark'|'ring'|'mote'|'smoke'|'piece', ...}
export class Particles {
  constructor() { this.list = []; this.top = []; }
  add(p, top = false) {
    if (this.list.length + this.top.length > 1400) return p; // keep big cascades smooth on older phones
    p.life = p.max = p.life ?? 1;
    p.vx ??= 0; p.vy ??= 0; p.rot ??= 0; p.vr ??= 0; p.g ??= 0; p.drag ??= 0; p.alpha ??= 1;
    (top ? this.top : this.list).push(p);
    return p;
  }
  update(dt) {
    for (const L of [this.list, this.top]) {
      let w = 0;
      for (let i = 0; i < L.length; i++) {
        const p = L[i];
        p.life -= dt;
        if (p.life <= 0) { if (p.onDone) p.onDone(p); continue; }
        if (p.home) {
          // homing mote: ease along a curve to its target
          p.t = clamp(1 - p.life / p.max, 0, 1);
          const e = p.ease ? p.ease(p.t) : easeOutCubic(p.t);
          const hx = p.home.x, hy = p.home.y;
          const cx = (p.x0 + hx) / 2 + p.bend[0], cy = (p.y0 + hy) / 2 + p.bend[1];
          const u = 1 - e;
          p.px = p.x; p.py = p.y;
          p.x = u * u * p.x0 + 2 * u * e * cx + e * e * hx;
          p.y = u * u * p.y0 + 2 * u * e * cy + e * e * hy;
          if (p.life - dt <= 0 && p.onArrive) { p.onArrive(p); p.onArrive = null; }
        } else {
          p.vy += p.g * dt;
          if (p.drag) { const d = Math.pow(1 - p.drag, dt * 60); p.vx *= d; p.vy *= d; }
          p.x += p.vx * dt; p.y += p.vy * dt;
        }
        p.rot += p.vr * dt;
        L[w++] = p;
      }
      L.length = w;
    }
  }
  draw(ctx, top = false) {
    const L = top ? this.top : this.list;
    for (const p of L) drawParticle(ctx, p);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }
  clear() { this.list.length = 0; this.top.length = 0; }
}

function drawParticle(ctx, p) {
  const k = p.life / p.max; // 1 → 0
  const fade = p.fadeIn ? Math.min(1, (1 - k) / p.fadeIn) * k : k;
  ctx.globalAlpha = p.alpha * (p.noFade ? Math.min(1, k * 4) : fade);
  ctx.globalCompositeOperation = p.add ? 'lighter' : 'source-over';
  switch (p.kind) {
    case 'sprite': case 'piece': {
      const s = p.size * (p.grow ? 1 + (1 - k) * p.grow : 1);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      if (p.flip) ctx.scale(1, Math.cos(p.rot * 1.7));
      ctx.drawImage(p.img, -s / 2, -s * (p.aspect || 1) / 2, s, s * (p.aspect || 1));
      ctx.restore();
      break;
    }
    case 'glow': {
      const s = p.size * (p.grow ? 1 + (1 - k) * p.grow : 1);
      ctx.drawImage(p.img, p.x - s / 2, p.y - s / 2, s, s);
      break;
    }
    case 'spark': {
      // a streak along velocity
      const len = p.len || 0.035;
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size * k + 0.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * len, p.y - p.vy * len);
      ctx.stroke();
      break;
    }
    case 'ring': {
      const e = easeOutCubic(1 - k);
      ctx.strokeStyle = p.color;
      ctx.lineWidth = (p.width || 4) * k + 0.5;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r0 + (p.r1 - p.r0) * e, 0, TAU);
      ctx.stroke();
      break;
    }
    case 'mote': {
      const s = p.size;
      if (p.trail && p.px !== undefined) {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = s * 0.45;
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.px - (p.x - p.px) * 2, p.py - (p.y - p.py) * 2); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
      ctx.drawImage(p.img, p.x - s, p.y - s, s * 2, s * 2);
      break;
    }
    case 'smoke': {
      const s = p.size * (1 + (1 - k) * 1.5);
      ctx.fillStyle = p.color;
      ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, TAU); ctx.fill();
      break;
    }
    case 'beam': {
      // vertical pillar of light
      const e = 1 - k;
      const w = p.w * (e < 0.2 ? e / 0.2 : 1) * (0.6 + k * 0.4);
      const g = ctx.createLinearGradient(p.x - w, 0, p.x + w, 0);
      g.addColorStop(0, rgba(p.color, 0)); g.addColorStop(0.5, rgba(p.color, 0.9)); g.addColorStop(1, rgba(p.color, 0));
      ctx.fillStyle = g;
      ctx.fillRect(p.x - w, p.y1, w * 2, p.y0 - p.y1);
      break;
    }
    case 'slash': {
      const e = clamp((1 - k) * 3, 0, 1);
      ctx.strokeStyle = p.color;
      ctx.lineCap = 'round';
      ctx.lineWidth = p.width * k;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.dx * e, p.y + p.dy * e);
      ctx.stroke();
      break;
    }
    case 'text': {
      const e = 1 - k;
      const pop = e < 0.15 ? easeOutBack(e / 0.15, 3) : 1;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.scale(pop * (p.scale || 1), pop * (p.scale || 1));
      ctx.drawImage(p.img, -p.img.width / p.dpr / 2, -p.img.height / p.dpr / 2, p.img.width / p.dpr, p.img.height / p.dpr);
      ctx.restore();
      break;
    }
  }
}

// ───────── text sprites ─────────
const textCache = new Map();
// Render gilded text into a canvas: fill gradient, dark outline, optional glow.
export function textSprite(str, { size = 24, font = 'Cinzel', weight = 900, fill = ['#fff6d0', '#f2c14e', '#a8661a'], stroke = '#1a0e06', strokeW = 0.16, glow = null, dpr = 2, italic = false, letter = 0 } = {}) {
  const key = [str, size, font, weight, fill.join(), stroke, glow, dpr, italic, letter].join('|');
  if (textCache.has(key)) return textCache.get(key);
  const m = makeCanvas(4, 4).getContext('2d');
  const f = `${italic ? 'italic ' : ''}${weight} ${size * dpr}px "${font}"`;
  m.font = f;
  if (letter) m.letterSpacing = letter * dpr + 'px';
  const w = Math.ceil(m.measureText(str).width + size * dpr * 0.8 + (glow ? size * dpr : 0));
  const h = Math.ceil(size * dpr * 1.6 + (glow ? size * dpr : 0));
  const c = makeCanvas(w, h);
  const x = c.getContext('2d');
  x.font = f;
  if (letter) x.letterSpacing = letter * dpr + 'px';
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const cx = w / 2, cy = h / 2 + size * dpr * 0.05;
  if (glow) {
    x.shadowColor = glow; x.shadowBlur = size * dpr * 0.5;
    x.fillStyle = glow; x.fillText(str, cx, cy);
    x.shadowBlur = 0;
  }
  x.lineJoin = 'round';
  x.strokeStyle = stroke;
  x.lineWidth = size * dpr * strokeW;
  x.strokeText(str, cx, cy);
  const g = x.createLinearGradient(0, cy - size * dpr * 0.5, 0, cy + size * dpr * 0.5);
  fill.forEach((c2, i) => g.addColorStop(i / (fill.length - 1), c2));
  x.fillStyle = g;
  x.fillText(str, cx, cy);
  if (textCache.size > 400) textCache.clear();
  textCache.set(key, c);
  return c;
}

// ───────── glass shatter ─────────
// Breaks a canvas (snapshot of a monster) into Voronoi shards; returns particle specs.
export function shatterCanvas(src, n, rng = makeRng((Math.random() * 1e9) | 0)) {
  const rect = { x: 0, y: 0, w: src.width, h: src.height };
  const sites = jitterSites(rect, n, rng);
  const polys = voronoi(sites, rect);
  const pieces = [];
  const sctx = src.getContext('2d');
  let data = null;
  try { data = sctx.getImageData(0, 0, src.width, src.height).data; } catch (e) { data = null; }
  polys.forEach((poly, i) => {
    if (!poly.length) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of poly) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
    x0 = Math.floor(x0); y0 = Math.floor(y0); x1 = Math.ceil(x1); y1 = Math.ceil(y1);
    const w = x1 - x0, h = y1 - y0;
    if (w < 2 || h < 2) return;
    // skip empty cells (transparent)
    if (data) {
      const sx = clamp(Math.round(sites[i][0]), 0, src.width - 1), sy = clamp(Math.round(sites[i][1]), 0, src.height - 1);
      let filled = 0;
      for (let k = 0; k < 9; k++) {
        const px = clamp(Math.round(x0 + (w * ((k % 3) + 0.5)) / 3), 0, src.width - 1);
        const py = clamp(Math.round(y0 + (h * (((k / 3) | 0) + 0.5)) / 3), 0, src.height - 1);
        if (data[(py * src.width + px) * 4 + 3] > 30) filled++;
      }
      if (data[(sy * src.width + sx) * 4 + 3] > 30) filled++;
      if (filled < 2) return;
    }
    const c = makeCanvas(w + 2, h + 2);
    const x = c.getContext('2d');
    x.translate(1 - x0, 1 - y0);
    const p = new Path2D();
    p.moveTo(...poly[0]);
    for (const q of poly.slice(1)) p.lineTo(...q);
    p.closePath();
    x.save();
    x.clip(p);
    x.drawImage(src, 0, 0);
    x.restore();
    // leaded edge, only where the shard is opaque
    x.globalCompositeOperation = 'source-atop';
    x.strokeStyle = LEAD;
    x.lineWidth = Math.max(1.5, src.width / 140);
    x.stroke(p);
    pieces.push({ canvas: c, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, w: w + 2, h: h + 2 });
  });
  return pieces;
}

// ───────── cracks ─────────
// Branching crack polylines over an opaque mask, in mask pixel space. Returns [{pts, at}], `at` = HP-loss fraction at which it appears.
export function makeCracks(maskCanvas, rng, count = 9) {
  const w = maskCanvas.width, h = maskCanvas.height;
  let data;
  try { data = maskCanvas.getContext('2d').getImageData(0, 0, w, h).data; } catch (e) { return []; }
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[((y | 0) * w + (x | 0)) * 4 + 3] > 120;
  const cracks = [];
  let tries = 0;
  const step = Math.max(3, Math.min(w, h) / 22);
  while (cracks.length < count && tries++ < 400) {
    const x = w * (0.2 + rng() * 0.6), y = h * (0.15 + rng() * 0.7);
    if (!solid(x, y)) continue;
    const at = (cracks.length + 0.6) / (count + 0.5);
    const grow = (x, y, a, len, depth) => {
      const pts = [[x, y]];
      for (let i = 0; i < len; i++) {
        a += (rng() - 0.5) * 0.9;
        x += Math.cos(a) * step; y += Math.sin(a) * step;
        if (!solid(x, y)) break;
        pts.push([x, y]);
        if (depth < 2 && rng() < 0.18) grow(x, y, a + (rng() < 0.5 ? 1 : -1) * (0.6 + rng() * 0.6), len * 0.5, depth + 1);
      }
      if (pts.length > 1) cracks.push({ pts, at: at + depth * 0.04 });
    };
    const a0 = rng() * TAU;
    grow(x, y, a0, 4 + rng() * 5, 0);
    grow(x, y, a0 + Math.PI, 3 + rng() * 4, 0);
  }
  return cracks;
}

export function drawCracks(ctx, cracks, lost, color, scale) {
  if (!cracks.length || lost <= 0) return;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const pass of [0, 1]) {
    ctx.strokeStyle = pass ? mix(color, '#ffffff', 0.6) : 'rgba(10,6,4,0.85)';
    ctx.lineWidth = (pass ? 1.1 : 2.6) / scale;
    if (pass) { ctx.globalCompositeOperation = 'lighter'; }
    ctx.beginPath();
    for (const c of cracks) {
      if (c.at > lost) continue;
      const k = clamp((lost - c.at) / 0.08, 0, 1);
      const n = Math.max(2, Math.ceil(c.pts.length * k));
      ctx.moveTo(c.pts[0][0], c.pts[0][1]);
      for (let i = 1; i < n; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]);
    }
    ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
  }
}

// Small crack star over a rune when it breaks
export function runeCrack(rng, r) {
  const lines = [];
  const n = 5 + ((rng() * 3) | 0);
  const cx = (rng() - 0.5) * r * 0.5, cy = (rng() - 0.5) * r * 0.5;
  for (let i = 0; i < n; i++) {
    let a = (i / n) * TAU + rng() * 0.6, x = cx, y = cy;
    const pts = [[x, y]];
    const segs = 2 + ((rng() * 2) | 0);
    for (let s = 0; s < segs; s++) { a += (rng() - 0.5) * 0.8; const l = r * (0.25 + rng() * 0.3); x += Math.cos(a) * l; y += Math.sin(a) * l; pts.push([x, y]); }
    lines.push(pts);
  }
  return lines;
}

// ───────── shake ─────────
export class Shake {
  constructor() { this.amt = 0; this.x = 0; this.y = 0; this.t = 0; }
  kick(a) { this.amt = Math.max(this.amt, a); }
  update(dt) {
    this.t += dt;
    this.amt *= Math.pow(0.0025, dt);
    if (this.amt < 0.05) this.amt = 0;
    this.x = (Math.sin(this.t * 71) + Math.sin(this.t * 43.7) * 0.6) * this.amt;
    this.y = (Math.cos(this.t * 63) + Math.sin(this.t * 37.1) * 0.6) * this.amt;
  }
}

// convenience emitters
export function burst(P, x, y, color, { n = 12, speed = 260, size = 3, life = 0.5, g = 400, top = false } = {}) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, s = speed * (0.35 + rnd() * 0.75);
    P.add({ kind: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g, drag: 0.04, life: life * (0.6 + rnd() * 0.6), size: size * (0.6 + rnd() * 0.8), color, add: true }, top);
  }
}
export function glowPuff(P, x, y, color, size, life = 0.35, top = false, grow = 0.6, alpha = 1) {
  P.add({ kind: 'glow', x, y, img: glowSprite(color, 128), size, life, grow, add: true, alpha }, top);
}
export function shards(P, x, y, kind, px, { n = 8, speed = 300, life = 0.8, g = 900, top = false } = {}) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * TAU, s = speed * (0.3 + rnd() * 0.9);
    P.add({ kind: 'sprite', img: shardSprite(kind, 48, (rnd() * 6) | 0), x: x + Math.cos(a) * px * 0.2, y: y + Math.sin(a) * px * 0.2, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 120, g, drag: 0.01, rot: rnd() * TAU, vr: (rnd() - 0.5) * 18, size: px * (0.22 + rnd() * 0.25), life: life * (0.7 + rnd() * 0.5), flip: true, noFade: true }, top);
  }
}
