// Manuscript art for the meta screens: vellum, oak, illuminated frames, drop caps,
// heraldic shields, item icons. Everything is painted once and cached as data URLs.
import { makeCanvas, makeRng, mix, shade, rgba, hexToRgb } from '../render/util.js';
import { glass, shapePoly, shapeSmooth, shapeEllipse, LEAD } from '../render/glass.js';
import { ELEMENTS, RUNE_INFO } from '../data/elements.js';
import { shardSprite } from '../render/runes.js';

export const DPR = Math.min(window.devicePixelRatio || 1, 2);
const urlCache = new Map();
export function cachedURL(key, fn) {
  if (!urlCache.has(key)) {
    const c = fn();
    urlCache.set(key, typeof c === 'string' ? c : c.toDataURL('image/png'));
  }
  return urlCache.get(key);
}
const canvasCache = new Map();
export function cachedCanvas(key, fn) {
  if (!canvasCache.has(key)) canvasCache.set(key, fn());
  return canvasCache.get(key);
}

// Ink & pigment palette of the scriptorium
export const INK = '#2a1a0e', VERMILION = '#a8231a', AZURE = '#1f3f94', GOLD = '#c99a2e';

// ───────── tileable value noise ─────────
function tileNoise(w, h, periods, rng) {
  const out = new Float32Array(w * h);
  let tot = 0, amp = 1;
  for (const P of periods) {
    const g = new Float32Array(P * P);
    for (let i = 0; i < g.length; i++) g[i] = rng();
    for (let y = 0; y < h; y++) {
      const fy = (y / h) * P, iy = fy | 0, ty = fy - iy, sy = ty * ty * (3 - 2 * ty);
      const y0 = iy % P, y1 = (iy + 1) % P;
      for (let x = 0; x < w; x++) {
        const fx = (x / w) * P, ix = fx | 0, tx = fx - ix, sx = tx * tx * (3 - 2 * tx);
        const x0 = ix % P, x1 = (ix + 1) % P;
        const a = g[y0 * P + x0], b = g[y0 * P + x1], c = g[y1 * P + x0], d = g[y1 * P + x1];
        out[y * w + x] += amp * (a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy);
      }
    }
    tot += amp;
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= tot;
  return out;
}

function wrapDraw(w, h, x, y, r, fn) {
  for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
    if (x + dx + r < 0 || x + dx - r > w || y + dy + r < 0 || y + dy - r > h) continue;
    fn(x + dx, y + dy);
  }
}

// ───────── vellum ─────────
export function vellumURL(tone = 'warm') {
  return cachedURL('vellum' + tone, () => {
    const S = 384;
    const c = makeCanvas(S, S), x = c.getContext('2d');
    const rng = makeRng(tone === 'warm' ? 11 : 12);
    const n = tileNoise(S, S, [3, 6, 12, 24, 48, 96], rng);
    const fine = tileNoise(S, S, [128, 192], rng);
    const img = x.createImageData(S, S);
    const A = hexToRgb(tone === 'warm' ? '#f2e6c6' : '#e9e0cc'), B = hexToRgb(tone === 'warm' ? '#d6bf8e' : '#cdbf9e');
    for (let i = 0; i < S * S; i++) {
      let t = Math.pow(n[i], 1.4) * 1.25 - 0.1 + (fine[i] - 0.5) * 0.18;
      t = Math.max(0, Math.min(1, t));
      img.data[i * 4] = A[0] + (B[0] - A[0]) * t;
      img.data[i * 4 + 1] = A[1] + (B[1] - A[1]) * t;
      img.data[i * 4 + 2] = A[2] + (B[2] - A[2]) * t;
      img.data[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // hair follicles and veins of the skin
    for (let i = 0; i < 520; i++) {
      const px = rng() * S, py = rng() * S;
      wrapDraw(S, S, px, py, 2, (X, Y) => {
        x.fillStyle = `rgba(110,72,30,${0.05 + rng() * 0.08})`;
        x.beginPath(); x.arc(X, Y, 0.4 + rng() * 0.8, 0, 7); x.fill();
      });
    }
    x.lineCap = 'round';
    for (let i = 0; i < 26; i++) {
      const px = rng() * S, py = rng() * S, a = rng() * Math.PI, L = 30 + rng() * 90;
      wrapDraw(S, S, px, py, L, (X, Y) => {
        x.strokeStyle = `rgba(150,105,50,${0.04 + rng() * 0.05})`;
        x.lineWidth = 0.6 + rng() * 1.6;
        x.beginPath(); x.moveTo(X, Y);
        x.bezierCurveTo(X + Math.cos(a) * L * 0.3 + (rng() - 0.5) * 20, Y + Math.sin(a) * L * 0.3 + (rng() - 0.5) * 20,
          X + Math.cos(a) * L * 0.7 + (rng() - 0.5) * 20, Y + Math.sin(a) * L * 0.7 + (rng() - 0.5) * 20, X + Math.cos(a) * L, Y + Math.sin(a) * L);
        x.stroke();
      });
    }
    // foxing
    for (let i = 0; i < 7; i++) {
      const px = rng() * S, py = rng() * S, r = 3 + rng() * 14;
      wrapDraw(S, S, px, py, r, (X, Y) => {
        const g = x.createRadialGradient(X, Y, 0, X, Y, r);
        g.addColorStop(0, `rgba(150,90,30,${0.12 + rng() * 0.1})`);
        g.addColorStop(0.7, 'rgba(150,90,30,0.05)');
        g.addColorStop(1, 'rgba(150,90,30,0)');
        x.fillStyle = g; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill();
      });
    }
    return c;
  });
}

// ───────── dark oak surround (the scriptorium desk) ─────────
export function oakURL() {
  return cachedURL('oak', () => {
    const W = 256, H = 512;
    const c = makeCanvas(W, H), x = c.getContext('2d');
    const rng = makeRng(21);
    const warp = tileNoise(W, H, [2, 4, 8], rng);
    const fine = tileNoise(W, H, [64, 128], rng);
    const img = x.createImageData(W, H);
    const A = hexToRgb('#120a06'), B = hexToRgb('#3b2414');
    for (let yy = 0; yy < H; yy++) for (let xx = 0; xx < W; xx++) {
      const i = yy * W + xx;
      const v = (xx / W) * 9 + warp[i] * 6;
      let t = 0.5 + 0.5 * Math.sin(v * Math.PI * 2);
      t = Math.pow(t, 3) * 0.6 + fine[i] * 0.4;
      img.data[i * 4] = A[0] + (B[0] - A[0]) * t;
      img.data[i * 4 + 1] = A[1] + (B[1] - A[1]) * t;
      img.data[i * 4 + 2] = A[2] + (B[2] - A[2]) * t;
      img.data[i * 4 + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    return c;
  });
}

// ───────── gold ─────────
export function goldGrad(ctx, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#7a4e10');
  g.addColorStop(0.25, '#e9c766');
  g.addColorStop(0.45, '#fff2b8');
  g.addColorStop(0.6, '#d4a53a');
  g.addColorStop(1, '#8a5a14');
  return g;
}

// ───────── illuminated frame (9-slice border-image) ─────────
// Outer gold band, alternating azure/vermilion bar with white penwork, gilt corner bosses.
export function frameURL(kind = 'illum') {
  return cachedURL('frame' + kind, () => {
    const S = 30, k = 3;
    const W = S * 3 * k;
    const c = makeCanvas(W, W), x = c.getContext('2d');
    x.scale(k, k);
    const T = S * 3;
    const band = (o, w, fill) => { x.fillStyle = fill; x.fillRect(o, o, T - o * 2, w); x.fillRect(o, T - o - w, T - o * 2, w); x.fillRect(o, o, w, T - o * 2); x.fillRect(T - o - w, o, w, T - o * 2); };
    // gold outer band
    band(1, 6, goldGrad(x, 0, 0, T, T));
    x.strokeStyle = '#5a3608'; x.lineWidth = 0.8;
    x.strokeRect(1.4, 1.4, T - 2.8, T - 2.8);
    // coloured bar: segments of S/2 alternating
    const bar0 = 8, barW = 11;
    if (kind !== 'thin') {
      for (let side = 0; side < 4; side++) {
        for (let s = 0; s < 6; s++) {
          const col = s % 2 ? VERMILION : AZURE;
          x.fillStyle = col;
          const a = s * (S / 2), b = a + S / 2;
          if (side === 0) x.fillRect(a, bar0, S / 2, barW);
          if (side === 1) x.fillRect(a, T - bar0 - barW, S / 2, barW);
          if (side === 2) x.fillRect(bar0, a, barW, S / 2);
          if (side === 3) x.fillRect(T - bar0 - barW, a, barW, S / 2);
        }
      }
      // white penwork: a running scroll of dots and short hairlines
      x.fillStyle = 'rgba(255,250,235,0.85)';
      x.strokeStyle = 'rgba(255,250,235,0.7)'; x.lineWidth = 0.6;
      for (let s = 0; s < 12; s++) {
        const m = s * (S / 4) + S / 8;
        for (const [px, py] of [[m, bar0 + barW / 2], [m, T - bar0 - barW / 2], [bar0 + barW / 2, m], [T - bar0 - barW / 2, m]]) {
          x.beginPath(); x.arc(px, py, s % 2 ? 0.9 : 1.6, 0, 7); s % 2 ? x.fill() : x.stroke();
        }
      }
      // inner gold hairline
      x.strokeStyle = goldGrad(x, 0, 0, T, T); x.lineWidth = 1.6;
      x.strokeRect(bar0 + barW + 1, bar0 + barW + 1, T - (bar0 + barW + 1) * 2, T - (bar0 + barW + 1) * 2);
      x.strokeStyle = 'rgba(60,30,5,0.6)'; x.lineWidth = 0.6;
      x.strokeRect(bar0 - 0.3, bar0 - 0.3, T - bar0 * 2 + 0.6, T - bar0 * 2 + 0.6);
    }
    // corner bosses: a gilt square with a quatrefoil
    for (const [cx, cy] of [[S / 2 + 1, S / 2 + 1], [T - S / 2 - 1, S / 2 + 1], [S / 2 + 1, T - S / 2 - 1], [T - S / 2 - 1, T - S / 2 - 1]]) {
      const r = kind === 'thin' ? 7 : 11;
      x.fillStyle = goldGrad(x, cx - r, cy - r, cx + r, cy + r);
      x.fillRect(cx - r, cy - r, r * 2, r * 2);
      x.strokeStyle = '#4a2c06'; x.lineWidth = 0.8; x.strokeRect(cx - r, cy - r, r * 2, r * 2);
      x.fillStyle = VERMILION;
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) { x.beginPath(); x.arc(cx + dx * r * 0.36, cy + dy * r * 0.36, r * 0.38, 0, 7); x.fill(); }
      x.fillStyle = AZURE; x.beginPath(); x.arc(cx, cy, r * 0.34, 0, 7); x.fill();
      x.fillStyle = '#fff4c8'; x.beginPath(); x.arc(cx, cy, r * 0.12, 0, 7); x.fill();
    }
    // the centre must be empty
    x.clearRect(S, S, S, S);
    return c;
  });
}

// ───────── historiated drop cap ─────────
export function dropCapURL(letter, variant = 0) {
  return cachedURL('cap' + letter + variant, () => {
    const P = 132;
    const c = makeCanvas(P, P), x = c.getContext('2d');
    const rng = makeRng(letter.charCodeAt(0) * 7 + variant);
    // gold-leaf square with a darker edge
    x.fillStyle = goldGrad(x, 0, 0, P, P);
    x.fillRect(2, 2, P - 4, P - 4);
    x.strokeStyle = '#4a2c06'; x.lineWidth = 2.5; x.strokeRect(2, 2, P - 4, P - 4);
    // quartered ground: azure and rose
    const g0 = 11, gw = P - 22;
    const colA = variant % 2 ? '#7a1430' : AZURE, colB = variant % 2 ? AZURE : '#7a1430';
    x.fillStyle = colA; x.fillRect(g0, g0, gw, gw);
    x.fillStyle = colB;
    x.beginPath(); x.moveTo(g0, g0); x.lineTo(g0 + gw, g0); x.lineTo(g0 + gw, g0 + gw); x.closePath();
    x.globalAlpha = 0.0; x.fill(); x.globalAlpha = 1;
    x.fillRect(g0 + gw / 2, g0, gw / 2, gw / 2); x.fillRect(g0, g0 + gw / 2, gw / 2, gw / 2);
    // white penwork vines with tendrils and berries
    x.strokeStyle = 'rgba(255,248,230,0.75)'; x.fillStyle = 'rgba(255,248,230,0.85)';
    x.lineWidth = 1.3; x.lineCap = 'round';
    const spiral = (cx, cy, r, dir) => {
      x.beginPath();
      for (let t = 0; t < 1; t += 0.03) {
        const a = dir * t * Math.PI * 3.2, rr = r * (1 - t * 0.85);
        const px = cx + Math.cos(a) * rr, py = cy + Math.sin(a) * rr;
        t ? x.lineTo(px, py) : x.moveTo(px, py);
      }
      x.stroke();
    };
    for (let i = 0; i < 9; i++) spiral(g0 + 10 + rng() * (gw - 20), g0 + 10 + rng() * (gw - 20), 8 + rng() * 8, rng() < 0.5 ? 1 : -1);
    for (let i = 0; i < 26; i++) { x.beginPath(); x.arc(g0 + 4 + rng() * (gw - 8), g0 + 4 + rng() * (gw - 8), 0.9 + rng() * 1.2, 0, 7); x.fill(); }
    // inner gold rule
    x.strokeStyle = goldGrad(x, 0, 0, P, P); x.lineWidth = 2; x.strokeRect(g0, g0, gw, gw);
    // the letter: gold, outlined in ink, highlighted
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 ${P * 0.7}px "Cinzel Decorative", "Cinzel", serif`;
    const lx = P / 2, ly = P / 2 + P * 0.04;
    x.lineJoin = 'round';
    x.strokeStyle = 'rgba(20,10,4,0.9)'; x.lineWidth = 7; x.strokeText(letter, lx, ly);
    x.fillStyle = goldGrad(x, P * 0.2, P * 0.15, P * 0.8, P * 0.85); x.fillText(letter, lx, ly);
    x.strokeStyle = 'rgba(255,250,220,0.55)'; x.lineWidth = 1; x.strokeText(letter, lx - 0.8, ly - 0.8);
    return c;
  });
}

// ───────── heraldry ─────────
function heaterPts(w, h, ox = 0, oy = 0) {
  const pts = [];
  pts.push([ox, oy], [ox + w, oy]);
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const a = t * Math.PI / 2;
    pts.push([ox + w - (w / 2) * (1 - Math.cos(a)) * 1, oy + h * 0.45 + (h * 0.55) * Math.sin(a)]);
  }
  for (let i = 1; i <= 12; i++) {
    const t = i / 12;
    const a = (1 - t) * Math.PI / 2;
    pts.push([ox + (w / 2) * (1 - Math.cos(a)), oy + h * 0.45 + (h * 0.55) * Math.sin(a)]);
  }
  return pts;
}

export function chargePath(el, cx, cy, s) {
  // simple heraldic charges in a unit box of ±1, returned as Path2D
  const p = new Path2D();
  const P = (pts) => { p.moveTo(cx + pts[0][0] * s, cy + pts[0][1] * s); for (const q of pts.slice(1)) p.lineTo(cx + q[0] * s, cy + q[1] * s); p.closePath(); };
  if (el === 0) { // a flame of three tongues
    const X = (v) => cx + v * s, Y = (v) => cy + v * s;
    p.moveTo(X(0), Y(0.95));
    p.bezierCurveTo(X(0.62), Y(0.92), X(0.78), Y(0.3), X(0.42), Y(-0.12));
    p.quadraticCurveTo(X(0.6), Y(-0.38), X(0.5), Y(-0.68));
    p.quadraticCurveTo(X(0.3), Y(-0.36), X(0.18), Y(-0.3));
    p.quadraticCurveTo(X(0.3), Y(-0.7), X(0.04), Y(-1.05));
    p.quadraticCurveTo(X(-0.02), Y(-0.6), X(-0.22), Y(-0.36));
    p.quadraticCurveTo(X(-0.3), Y(-0.52), X(-0.5), Y(-0.6));
    p.quadraticCurveTo(X(-0.4), Y(-0.3), X(-0.5), Y(-0.05));
    p.bezierCurveTo(X(-0.8), Y(0.35), X(-0.62), Y(0.92), X(0), Y(0.95));
    p.closePath();
    // the heart of the flame, cut out
    p.moveTo(X(0), Y(0.72));
    p.bezierCurveTo(X(-0.3), Y(0.7), X(-0.32), Y(0.3), X(-0.06), Y(0.02));
    p.quadraticCurveTo(X(0.02), Y(0.3), X(0.18), Y(0.2));
    p.bezierCurveTo(X(0.34), Y(0.45), X(0.26), Y(0.7), X(0), Y(0.72));
    p.closePath();
  } else if (el === 1) { // barry wavy: three wavy bars
    for (let k = -1; k <= 1; k++) {
      const top = [], bot = [];
      for (let i = 0; i <= 20; i++) { const t = i / 20, X = -0.9 + t * 1.8, Y = k * 0.55 + Math.sin(t * Math.PI * 3) * 0.12; top.push([X, Y - 0.14]); bot.unshift([X, Y + 0.14]); }
      P([...top, ...bot]);
    }
  } else if (el === 2) { // an oak leaf, slipped
    const N = 44, R = [], L = [];
    for (let i = 0; i <= N; i++) {
      const u = i / N, y = -0.95 + 1.72 * u;
      const w = 0.5 * Math.pow(Math.sin(Math.PI * u), 0.7) * (0.62 + 0.38 * Math.abs(Math.cos(u * Math.PI * 4.5)));
      R.push([w, y]); L.unshift([-w, y]);
    }
    P([...R, [0.05, 0.77], [0.07, 1.1], [-0.03, 1.1], [-0.05, 0.77], ...L]);
  } else if (el === 3) { // sun in splendour
    const pts = [];
    for (let i = 0; i < 32; i++) { const a = (i / 32) * Math.PI * 2, r = i % 2 ? 0.55 : 0.95; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
    P(pts);
  } else if (el === 4) { // crescent with a mullet
    p.arc(cx, cy, 0.75 * s, 0, Math.PI * 2);
    p.moveTo(cx + 0.4 * s + 0.6 * s, cy - 0.15 * s);
    p.arc(cx + 0.4 * s, cy - 0.15 * s, 0.6 * s, 0, Math.PI * 2, true);
  }
  return p;
}

export function shieldCanvas(el, px, evolved = false) {
  return cachedCanvas('shield' + el + ':' + px, () => {
    const W = px, H = px * 1.15;
    const c = makeCanvas(W, H), x = c.getContext('2d');
    const s = W / 100;
    x.scale(s, s);
    const E = ELEMENTS[el] || { glass: { base: '#555', light: '#888', pale: '#ddd', deep: '#222' } };
    const pts = heaterPts(84, 100, 8, 6);
    const sh = shapePoly(pts);
    glass(x, sh, { color: E.glass.base, pieces: 7, lead: 3, seed: el + 3, lightAmt: 0.35, hueVary: 4 });
    // gilt bordure
    x.save(); x.clip(sh.path);
    x.lineWidth = 9; x.strokeStyle = goldGrad(x, 0, 0, 100, 110); x.stroke(sh.path);
    x.restore();
    x.lineWidth = 2.5; x.strokeStyle = LEAD; x.stroke(sh.path);
    // charge in pale glass
    const cp = chargePath(el, 50, 50, 24);
    x.save();
    x.fillStyle = mix(E.glass.pale, '#ffffff', 0.2);
    x.shadowColor = 'rgba(0,0,0,0.4)'; x.shadowBlur = 3; x.shadowOffsetY = 1;
    x.fill(cp, 'evenodd');
    x.restore();
    x.lineWidth = 2; x.strokeStyle = LEAD; x.stroke(cp);
    return c;
  });
}

// A round stained-glass medallion with the element charge (for the map and the codex)
export function roundelCanvas(el, px, opts = {}) {
  return cachedCanvas('roundel' + el + ':' + px + (opts.dark ? 'd' : ''), () => {
    const c = makeCanvas(px, px), x = c.getContext('2d');
    const s = px / 100; x.scale(s, s);
    const E = el == null ? { glass: { base: '#3a2e48', light: '#7a6a90', pale: '#d8c8f0', deep: '#120c1a' } } : ELEMENTS[el];
    x.fillStyle = goldGrad(x, 0, 0, 100, 100);
    x.beginPath(); x.arc(50, 50, 49, 0, 7); x.fill();
    x.strokeStyle = '#4a2c06'; x.lineWidth = 1.5; x.stroke();
    glass(x, shapeEllipse(50, 50, 40, 40), { color: opts.dark ? shade(E.glass.base, -0.55) : E.glass.base, pieces: 8, lead: 2.6, seed: (el ?? 9) * 5 + 1, lightAmt: opts.dark ? 0.05 : 0.45 });
    if (el == null) {
      // the five colours in a ring around a black sun
      ELEMENTS.forEach((e, i) => {
        const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
        glass(x, shapeEllipse(50 + Math.cos(a) * 24, 50 + Math.sin(a) * 24, 9, 9), { color: opts.dark ? shade(e.glass.base, -0.5) : e.glass.base, pieces: 1, lead: 2, lightAmt: 0.5 });
      });
      x.fillStyle = '#0a0610'; x.beginPath(); x.arc(50, 50, 11, 0, 7); x.fill();
      x.strokeStyle = '#d9a21c'; x.lineWidth = 1.5; x.stroke();
    } else {
      const cp = chargePath(el, 50, 50, 22);
      x.fillStyle = opts.dark ? 'rgba(200,190,170,0.35)' : mix(E.glass.pale, '#fff', 0.3);
      x.fill(cp, 'evenodd');
      x.lineWidth = 2; x.strokeStyle = LEAD; x.stroke(cp);
    }
    return c;
  });
}

// ───────── item icons ─────────
export function itemCanvas(key, px) {
  return cachedCanvas('item' + key + px, () => {
    const c = makeCanvas(px, px), x = c.getContext('2d');
    const s = px / 100;
    if (key.startsWith('shard_')) {
      const el = ['shard_ember', 'shard_tide', 'shard_thorn', 'shard_radiance', 'shard_gloam'].indexOf(key);
      const G = RUNE_INFO[el].glass;
      x.scale(s, s);
      const pts = [[50, 6], [74, 34], [66, 90], [34, 94], [24, 40]];
      glass(x, shapePoly(pts), { color: G.base, pieces: 3, lead: 4, seed: el * 3 + 2, lightAmt: 0.55 });
      x.globalCompositeOperation = 'lighter';
      x.fillStyle = 'rgba(255,255,255,0.35)';
      x.beginPath(); x.moveTo(48, 16); x.lineTo(58, 32); x.lineTo(44, 60); x.closePath(); x.fill();
      return c;
    }
    x.scale(s, s);
    if (key === 'heart') {
      const pts = [];
      for (let i = 0; i < 40; i++) {
        const t = (i / 40) * Math.PI * 2;
        pts.push([50 + 2.4 * 16 * Math.pow(Math.sin(t), 3), 48 - 2.4 * (13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t))]);
      }
      x.fillStyle = goldGrad(x, 0, 0, 100, 100);
      x.save(); x.translate(50, 50); x.scale(1.1, 1.1); x.translate(-50, -50);
      x.fill(shapeSmooth(pts, 0.5).path); x.restore();
      glass(x, shapeSmooth(pts, 0.5), { color: '#2d8fd8', pieces: 4, lead: 3, seed: 4, lightAmt: 0.6, palette: ['#1f8a3b', '#c0181f', '#d9a21c', '#5d2aa3'], paletteChance: 0.5 });
      x.globalCompositeOperation = 'lighter';
      const g = x.createRadialGradient(40, 36, 1, 40, 36, 22); g.addColorStop(0, 'rgba(255,255,255,0.7)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      x.fillStyle = g; x.fillRect(0, 0, 100, 100);
      return c;
    }
    if (key === 'tome') {
      // closed book, three-quarter view: page block, leather boards, gilt corners and clasp
      x.fillStyle = '#efe1bd'; x.fillRect(22, 22, 62, 62);
      x.strokeStyle = 'rgba(120,90,50,0.6)'; x.lineWidth = 0.8;
      for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(84, 26 + i * 7); x.lineTo(88, 24 + i * 7); x.stroke(); }
      x.fillStyle = '#6a1a12'; x.fillRect(14, 12, 68, 74);
      x.fillStyle = '#7f2418'; x.fillRect(18, 16, 60, 66);
      x.strokeStyle = goldGrad(x, 0, 0, 100, 100); x.lineWidth = 2.2; x.strokeRect(24, 22, 48, 54);
      x.fillStyle = goldGrad(x, 0, 0, 100, 100);
      for (const [cx, cy] of [[18, 16], [78, 16], [18, 82], [78, 82]]) { x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + (cx < 50 ? 12 : -12), cy); x.lineTo(cx, cy + (cy < 50 ? 12 : -12)); x.closePath(); x.fill(); }
      x.beginPath(); x.arc(48, 49, 9, 0, 7); x.fill();
      x.fillStyle = '#7f2418'; x.beginPath(); x.arc(48, 49, 4.5, 0, 7); x.fill();
      x.fillStyle = goldGrad(x, 70, 40, 92, 60); x.fillRect(74, 42, 16, 12);
      x.strokeStyle = '#3a1a06'; x.lineWidth = 1.2; x.strokeRect(14, 12, 68, 74);
      return c;
    }
    if (key === 'sigil') {
      // a gilt medallion bearing the Concord's five-petalled rose on red wax
      x.fillStyle = '#7a0b10';
      x.beginPath();
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2, r = 46 + (i % 2 ? -2 : 2); x.lineTo(50 + Math.cos(a) * r, 50 + Math.sin(a) * r); }
      x.closePath(); x.fill();
      x.fillStyle = goldGrad(x, 0, 0, 100, 100); x.beginPath(); x.arc(50, 50, 36, 0, 7); x.fill();
      x.strokeStyle = '#4a2c06'; x.lineWidth = 1.5; x.stroke();
      x.fillStyle = '#a8231a';
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2 - Math.PI / 2; x.beginPath(); x.arc(50 + Math.cos(a) * 14, 50 + Math.sin(a) * 14, 11, 0, 7); x.fill(); }
      x.fillStyle = goldGrad(x, 40, 40, 60, 60); x.beginPath(); x.arc(50, 50, 8, 0, 7); x.fill();
      x.strokeStyle = 'rgba(60,20,5,0.6)'; x.lineWidth = 1; x.stroke();
      return c;
    }
    return c;
  });
}
export const itemURL = (key, px) => cachedURL('itemu' + key + px, () => itemCanvas(key, px));

// ───────── inline SVG glyphs ─────────
const goldDefs = (id) => `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a5a14"/><stop offset=".35" stop-color="#f3d27a"/><stop offset=".5" stop-color="#fff3c0"/><stop offset=".7" stop-color="#c99a2e"/><stop offset="1" stop-color="#7a4e10"/></linearGradient></defs>`;
let gid = 0;
export function starSVG(n, max = 5) {
  let s = '';
  for (let i = 0; i < max; i++) {
    const on = i < n;
    s += `<svg class="star${on ? '' : ' off'}" viewBox="0 0 20 20">${on ? `<defs><linearGradient id="sg${++gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".45" stop-color="#e0a82a"/><stop offset="1" stop-color="#9a6410"/></linearGradient></defs>` : ''}<path d="M10 1.5l2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L1.3 7.8l6.1-.7z" fill="${on ? `url(#sg${gid})` : 'rgba(60,40,20,.25)'}" stroke="${on ? '#5a3608' : 'none'}" stroke-width=".8"/></svg>`;
  }
  return `<span class="stars">${s}</span>`;
}

const ICONS = {
  map: '<circle cx="12" cy="12" r="9.5" fill="none" stroke="U" stroke-width="1.6"/><path d="M12 2.5l2.2 7.3L21.5 12l-7.3 2.2L12 21.5l-2.2-7.3L2.5 12l7.3-2.2z" fill="U" stroke="#3a2206" stroke-width=".6"/><circle cx="12" cy="12" r="1.6" fill="#a8231a"/>',
  party: '<path d="M5 2.5v19" stroke="U" stroke-width="1.8" stroke-linecap="round"/><path d="M5.8 3.5h13l-3 4.2 3 4.2h-13z" fill="#a8231a" stroke="U" stroke-width="1.4" stroke-linejoin="round"/><circle cx="11" cy="7.6" r="1.8" fill="U"/>',
  heroes: '<path d="M5 20c0-8 1.5-14 7-15.5C17.5 6 19 12 19 20z" fill="U" stroke="#3a2206" stroke-width=".7"/><path d="M7.5 12.5h9" stroke="#1a0e05" stroke-width="1.8"/><path d="M12 12.5v6.5" stroke="#1a0e05" stroke-width="1.3"/><path d="M12 4.5c1-2.5 3-3 4.5-2.5" stroke="#a8231a" stroke-width="1.6" fill="none" stroke-linecap="round"/>',
  chapel: '<path d="M5.5 21.5V10C5.5 5.5 12 2 12 2s6.5 3.5 6.5 8v11.5z" fill="#1f3f94" stroke="U" stroke-width="1.6"/><path d="M12 3v18.5M5.5 12h13" stroke="U" stroke-width="1.1"/><circle cx="12" cy="8.2" r="2" fill="#a8231a" stroke="U" stroke-width=".8"/>',
  codex: '<path d="M3 5.5c3-1.5 6-1.5 9 .5v15c-3-2-6-2-9-.5z" fill="#efe1bd" stroke="U" stroke-width="1.4"/><path d="M21 5.5c-3-1.5-6-1.5-9 .5v15c3-2 6-2 9-.5z" fill="#efe1bd" stroke="U" stroke-width="1.4"/><path d="M5 9h5M5 11.5h5M14 9h5M14 11.5h5M14 14h4" stroke="#a8231a" stroke-width=".9"/>',
  gear: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="U" stroke-width="1.8"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" stroke="U" stroke-width="2.2" stroke-linecap="round"/>',
  back: '<path d="M15 4l-8 8 8 8" fill="none" stroke="U" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="U" stroke-width="2.6" stroke-linecap="round"/>',
  lock: '<rect x="5" y="10.5" width="14" height="10" rx="1.5" fill="U" stroke="#3a2206" stroke-width=".7"/><path d="M8 10.5V8a4 4 0 018 0v2.5" fill="none" stroke="U" stroke-width="2"/><circle cx="12" cy="15.5" r="1.5" fill="#3a2206"/>',
  check: '<path d="M4.5 12.5l5 5 10-11" fill="none" stroke="U" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>',
  skull: '<path d="M12 3c-4.6 0-7.5 3-7.5 7 0 2.6 1.3 4 2.5 4.8V18h10v-3.2c1.2-.8 2.5-2.2 2.5-4.8 0-4-2.9-7-7.5-7z" fill="U"/><circle cx="9" cy="10.5" r="1.8" fill="#1a0e05"/><circle cx="15" cy="10.5" r="1.8" fill="#1a0e05"/><path d="M9.5 18v2.5M12 18v2.5M14.5 18v2.5" stroke="U" stroke-width="1.4"/>',
};
export function iconSVG(name, color = null) {
  const id = 'ig' + ++gid;
  const fill = color || `url(#${id})`;
  return `<svg class="icon icon-${name}" viewBox="0 0 24 24">${color ? '' : goldDefs(id)}${ICONS[name].replace(/U/g, fill)}</svg>`;
}

// Ornamental rule: a gilt line with a central lozenge and curls
export function ruleSVG() {
  const id = 'rg' + ++gid;
  return `<svg class="rule" viewBox="0 0 300 16" preserveAspectRatio="none">${goldDefs(id)}<path d="M4 8H128M172 8H296" stroke="url(#${id})" stroke-width="1.6"/><path d="M150 1l8 7-8 7-8-7z" fill="#a8231a" stroke="url(#${id})" stroke-width="1.2"/><circle cx="134" cy="8" r="2.4" fill="#1f3f94"/><circle cx="166" cy="8" r="2.4" fill="#1f3f94"/><path d="M128 8c-6-6-12 2-6 4M172 8c6-6 12 2 6 4" fill="none" stroke="url(#${id})" stroke-width="1.2"/></svg>`;
}

// A vine of marginalia for page edges, painted on canvas
export function vineURL(h = 400, seed = 1, side = 'left') {
  return cachedURL('vine' + h + seed + side, () => {
    const W = 40, k = 2;
    const c = makeCanvas(W * k, h * k), x = c.getContext('2d');
    x.scale(k, k);
    const rng = makeRng(seed);
    x.strokeStyle = '#3b5a1e'; x.lineWidth = 1.6; x.lineCap = 'round';
    x.beginPath();
    const pts = [];
    for (let y = 0; y <= h; y += 4) { const X = 20 + Math.sin(y / 34 + seed) * 9; pts.push([X, y]); y ? x.lineTo(X, y) : x.moveTo(X, y); }
    x.stroke();
    for (let i = 0; i < h / 26; i++) {
      const [px, py] = pts[Math.floor(rng() * pts.length)];
      const dir = rng() < 0.5 ? -1 : 1;
      // tendril
      x.strokeStyle = '#4a6a24'; x.lineWidth = 0.9;
      x.beginPath(); x.moveTo(px, py);
      x.quadraticCurveTo(px + dir * 10, py - 6, px + dir * 12, py - 12);
      x.stroke();
      // ivy leaf in gold or green
      const lx = px + dir * 12, ly = py - 12;
      const col = rng() < 0.35 ? goldGrad(x, lx - 5, ly - 5, lx + 5, ly + 5) : rng() < 0.5 ? '#2f6a2a' : '#4f8a34';
      x.fillStyle = col;
      x.beginPath(); x.moveTo(lx, ly + 4);
      x.quadraticCurveTo(lx - 7, ly, lx - 3, ly - 3); x.quadraticCurveTo(lx, ly - 7, lx + 3, ly - 3); x.quadraticCurveTo(lx + 7, ly, lx, ly + 4);
      x.fill();
      x.strokeStyle = 'rgba(30,20,5,0.6)'; x.lineWidth = 0.5; x.stroke();
      if (rng() < 0.3) { x.fillStyle = rng() < 0.5 ? VERMILION : AZURE; x.beginPath(); x.arc(px - dir * 5, py + 4, 2, 0, 7); x.fill(); }
    }
    return c;
  });
}
