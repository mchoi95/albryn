// Battle backdrops for each region, painted procedurally and kept dark so glass foes glow.
import { glass, shapePoly, shapeEllipse, shapeSmooth, leadLine, LEAD } from './glass.js';
import { makeCanvas, mix, shade, rgba, makeRng, noiseCanvas } from './util.js';
import { ELEMENTS } from '../data/elements.js';

// A rose window: concentric rings of petals and roundels in leaded glass.
export function roseWindow(ctx, cx, cy, r, cols, o = {}) {
  const rng = makeRng(o.seed || 7);
  ctx.save();
  const frame = new Path2D(); frame.arc(cx, cy, r * 1.06, 0, Math.PI * 2);
  ctx.fillStyle = o.stone || '#2a2420'; ctx.fill(frame);
  const n = o.petals || 12;
  // outer ring of roundels
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2;
    glass(ctx, shapeEllipse(cx + Math.cos(a) * r * 0.9, cy + Math.sin(a) * r * 0.9, r * 0.1, r * 0.1), { color: cols[i % cols.length], pieces: 1, lead: Math.max(1.2, r * 0.025), lightAmt: 0.4, grain: false });
  }
  // petals
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    const da = Math.PI / n;
    const pts = [[cx + Math.cos(a) * r * 0.2, cy + Math.sin(a) * r * 0.2], [cx + Math.cos(a - da * 0.8) * r * 0.55, cy + Math.sin(a - da * 0.8) * r * 0.55], [cx + Math.cos(a - da * 0.5) * r * 0.78, cy + Math.sin(a - da * 0.5) * r * 0.78], [cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8], [cx + Math.cos(a + da * 0.5) * r * 0.78, cy + Math.sin(a + da * 0.5) * r * 0.78], [cx + Math.cos(a + da * 0.8) * r * 0.55, cy + Math.sin(a + da * 0.8) * r * 0.55]];
    glass(ctx, shapeSmooth(pts, 0.4), { color: cols[(i * 2 + 1) % cols.length], pieces: 3, lead: Math.max(1.4, r * 0.03), lightAmt: 0.45, cell: r * 0.25,
      palette: cols, paletteChance: 0.3, seed: i });
  }
  glass(ctx, shapeEllipse(cx, cy, r * 0.2, r * 0.2), { color: o.center || '#ffe070', pieces: 4, lead: Math.max(1.4, r * 0.03), lightAmt: 0.6 });
  leadLine(ctx, frame, Math.max(2, r * 0.05), o.stone || '#2a2420');
  ctx.restore();
}

function vgrad(ctx, w, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [t, c] of stops) g.addColorStop(t, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function rays(ctx, x, y, w, h, color, n = 5, spread = 0.5, rng) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = Math.PI / 2 + (rng() - 0.5) * spread;
    const len = h * (0.9 + rng() * 0.4), wid = w * (0.03 + rng() * 0.06);
    const g = ctx.createLinearGradient(x, y, x + Math.cos(a) * len, y + Math.sin(a) * len);
    g.addColorStop(0, rgba(color, 0.22));
    g.addColorStop(1, rgba(color, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    const ox = x + (rng() - 0.5) * w * 0.6;
    ctx.moveTo(ox - wid * 0.3, y);
    ctx.lineTo(ox + wid * 0.3, y);
    ctx.lineTo(ox + Math.cos(a) * len + wid, y + Math.sin(a) * len);
    ctx.lineTo(ox + Math.cos(a) * len - wid, y + Math.sin(a) * len);
    ctx.fill();
  }
  ctx.restore();
}

function columns(ctx, w, h, col, n, depth, rng, arch = true) {
  // receding nave: pairs of columns with pointed arches
  for (let k = depth; k >= 1; k--) {
    const s = 1 / (k * 0.55 + 0.45);
    const cw = w * 0.06 * s, gap = w * 0.5 * s;
    const top = h * (0.5 - 0.42 * s), bottom = h * (0.62 + 0.4 * s);
    const c = shade(col, -0.15 * k);
    ctx.fillStyle = c;
    for (const sgn of [-1, 1]) {
      const x = w / 2 + sgn * gap;
      ctx.fillRect(x - cw / 2, top, cw, bottom - top);
      ctx.fillStyle = shade(c, 0.08);
      ctx.fillRect(x - cw / 2, top, cw * 0.25, bottom - top);
      ctx.fillStyle = c;
    }
    if (arch) {
      ctx.strokeStyle = c;
      ctx.lineWidth = cw * 0.8;
      ctx.beginPath();
      ctx.moveTo(w / 2 - gap, top);
      ctx.quadraticCurveTo(w / 2 - gap * 0.6, top - gap * 0.9, w / 2, top - gap * 1.05);
      ctx.quadraticCurveTo(w / 2 + gap * 0.6, top - gap * 0.9, w / 2 + gap, top);
      ctx.stroke();
    }
  }
}

function vignette(ctx, w, h, amt = 0.7) {
  const g = ctx.createRadialGradient(w / 2, h * 0.45, Math.min(w, h) * 0.25, w / 2, h * 0.5, Math.max(w, h) * 0.75);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(1, `rgba(0,0,0,${amt})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

function grain(ctx, w, h, rng) {
  const n = noiseCanvas(128, 128, rng, { scale: 6, octaves: 2, color: [255, 240, 220], contrast: 1.6, alpha: 0.5 });
  ctx.save();
  ctx.globalAlpha = 0.06;
  ctx.globalCompositeOperation = 'overlay';
  ctx.fillStyle = ctx.createPattern(n, 'repeat');
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

const PAINTERS = {
  greenmarch(ctx, w, h, rng) {
    vgrad(ctx, w, h, [[0, '#0c1a14'], [0.55, '#14301e'], [1, '#081008']]);
    // the forest-swallowed rose window, dim through the leaves
    roseWindow(ctx, w / 2, h * 0.3, w * 0.22, ['#2f7a3a', '#8ac84a', '#b3121b', '#d9a21c', '#1a4f8a'], { stone: '#1a2418', seed: 2 });
    ctx.fillStyle = 'rgba(8,20,12,0.45)'; ctx.fillRect(0, 0, w, h);
    columns(ctx, w, h, '#1e2a1a', 4, 3, rng);
    // canopy: many small leaf-clusters, dark against the glow, thickest at the top
    for (let i = 0; i < 140; i++) {
      const y = Math.pow(rng(), 2.2) * h * 0.38, x = rng() * w, r = 6 + rng() * 16;
      ctx.fillStyle = rgba(['#0e2a14', '#143a1a', '#1d4a20', '#0a1e0e'][i % 4], 0.55 + rng() * 0.35);
      ctx.beginPath(); ctx.ellipse(x, y, r * 1.4, r, rng() * 3, 0, Math.PI * 2); ctx.fill();
    }
    // hanging ivy
    ctx.strokeStyle = 'rgba(20,50,24,0.8)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) { const x = rng() * w, l = h * (0.1 + rng() * 0.3); ctx.beginPath(); ctx.moveTo(x, 0); ctx.quadraticCurveTo(x + (rng() - 0.5) * 20, l / 2, x + (rng() - 0.5) * 10, l); ctx.stroke();
      for (let y = 8; y < l; y += 9) { ctx.fillStyle = 'rgba(30,70,30,0.8)'; ctx.beginPath(); ctx.ellipse(x + (rng() - 0.5) * 8, y, 3, 2, rng() * 3, 0, 7); ctx.fill(); } }
    rays(ctx, w / 2, 0, w, h, '#d8ff9a', 6, 0.7, rng);
    // ground: ferns and roots
    vgrad(ctx, 0, 0, []);
    ctx.fillStyle = '#0a1a0c';
    ctx.beginPath(); ctx.moveTo(0, h); ctx.lineTo(0, h * 0.82);
    for (let x = 0; x <= w; x += w / 12) ctx.quadraticCurveTo(x + w / 24, h * (0.74 + rng() * 0.06), x + w / 12, h * (0.8 + rng() * 0.04));
    ctx.lineTo(w, h); ctx.fill();
  },
  saltglass(ctx, w, h, rng) {
    vgrad(ctx, w, h, [[0, '#0a3a4a'], [0.5, '#082a3c'], [1, '#04121c']]);
    roseWindow(ctx, w / 2, h * 0.28, w * 0.2, ['#1a4fc4', '#4fa8ff', '#9ee7ff', '#d9a21c', '#2f8a7a'], { stone: '#10242c', seed: 4 });
    ctx.fillStyle = 'rgba(4,30,44,0.5)'; ctx.fillRect(0, 0, w, h);
    columns(ctx, w, h, '#0e3040', 4, 4, rng);
    rays(ctx, w / 2, 0, w, h, '#9ee7ff', 8, 0.5, rng);
    // caustic ripples on the floor
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(120,220,255,0.08)'; ctx.lineWidth = 2;
    for (let i = 0; i < 40; i++) { const x = rng() * w, y = h * (0.7 + rng() * 0.3); ctx.beginPath(); ctx.ellipse(x, y, 20 + rng() * 30, 4 + rng() * 4, 0, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
  },
  cinder(ctx, w, h, rng) {
    vgrad(ctx, w, h, [[0, '#1a0806'], [0.6, '#2a0c06'], [1, '#4a1404']]);
    // the forge mouth
    const g = ctx.createRadialGradient(w / 2, h * 0.42, 10, w / 2, h * 0.42, w * 0.45);
    g.addColorStop(0, 'rgba(255,170,60,0.55)'); g.addColorStop(0.4, 'rgba(200,60,10,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    columns(ctx, w, h, '#1e0c08', 3, 3, rng);
    // hanging chains
    ctx.strokeStyle = '#140806'; ctx.lineWidth = 3;
    for (let i = 0; i < 6; i++) { const x = rng() * w; ctx.beginPath(); for (let y = 0; y < h * (0.3 + rng() * 0.3); y += 9) { ctx.moveTo(x - 3, y); ctx.ellipse(x, y + 4, 3, 5, 0, 0, Math.PI * 2); } ctx.stroke(); }
    // lava floor
    const lg = ctx.createLinearGradient(0, h * 0.78, 0, h);
    lg.addColorStop(0, 'rgba(0,0,0,0)'); lg.addColorStop(1, 'rgba(255,90,20,0.45)');
    ctx.fillStyle = lg; ctx.fillRect(0, h * 0.7, w, h * 0.3);
  },
  aurel(ctx, w, h, rng) {
    vgrad(ctx, w, h, [[0, '#2a1c08'], [0.6, '#1c1408'], [1, '#0e0a04']]);
    roseWindow(ctx, w / 2, h * 0.3, w * 0.3, ['#1a4fc4', '#c0181f', '#d9a21c', '#ffe070', '#1f8a3b', '#5d2aa3'], { stone: '#2a2014', seed: 9 });
    ctx.fillStyle = 'rgba(30,20,6,0.35)'; ctx.fillRect(0, 0, w, h);
    columns(ctx, w, h, '#2a1e0e', 4, 3, rng);
    rays(ctx, w / 2, h * 0.25, w, h, '#fff0b0', 7, 0.6, rng);
    // bells hanging in silhouette
    ctx.fillStyle = '#140e06';
    for (const [x, s] of [[w * 0.14, 1], [w * 0.86, 0.9], [w * 0.3, 0.6], [w * 0.7, 0.65]]) {
      ctx.fillRect(x - 1, 0, 2, h * 0.12 * s);
      ctx.beginPath(); ctx.moveTo(x - 22 * s, h * 0.12 * s + 40 * s); ctx.quadraticCurveTo(x - 16 * s, h * 0.12 * s, x, h * 0.12 * s); ctx.quadraticCurveTo(x + 16 * s, h * 0.12 * s, x + 22 * s, h * 0.12 * s + 40 * s); ctx.fill();
    }
  },
  fens(ctx, w, h, rng) {
    vgrad(ctx, w, h, [[0, '#0c0818'], [0.6, '#140c22'], [1, '#06040a']]);
    // the moon
    const mg = ctx.createRadialGradient(w * 0.72, h * 0.18, 2, w * 0.72, h * 0.18, w * 0.25);
    mg.addColorStop(0, 'rgba(230,220,255,0.9)'); mg.addColorStop(0.15, 'rgba(200,180,240,0.5)'); mg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = mg; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#ece4ff'; ctx.beginPath(); ctx.arc(w * 0.72, h * 0.18, w * 0.05, 0, Math.PI * 2); ctx.fill();
    // barrows and dead trees
    for (let k = 0; k < 3; k++) {
      ctx.fillStyle = shade('#1a1028', -0.2 * k);
      for (let i = 0; i < 3; i++) { const x = rng() * w; ctx.beginPath(); ctx.ellipse(x, h * (0.66 + k * 0.06), w * (0.18 + rng() * 0.1), h * 0.08, 0, Math.PI, 0); ctx.fill(); }
    }
    ctx.strokeStyle = '#0a0612'; ctx.lineCap = 'round';
    for (let i = 0; i < 5; i++) {
      const x = rng() * w, y = h * 0.7;
      const branch = (x, y, a, l, wd) => { if (l < 6) return; const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; ctx.lineWidth = wd; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x2, y2); ctx.stroke(); branch(x2, y2, a - 0.4 - rng() * 0.3, l * 0.7, wd * 0.7); branch(x2, y2, a + 0.4 + rng() * 0.3, l * 0.65, wd * 0.7); };
      branch(x, y, -Math.PI / 2 + (rng() - 0.5) * 0.3, 40 + rng() * 40, 6);
    }
    // mist
    for (let i = 0; i < 6; i++) { const y = h * (0.6 + i * 0.07); const g = ctx.createLinearGradient(0, y - 20, 0, y + 20); g.addColorStop(0, 'rgba(150,130,190,0)'); g.addColorStop(0.5, 'rgba(150,130,190,0.12)'); g.addColorStop(1, 'rgba(150,130,190,0)'); ctx.fillStyle = g; ctx.fillRect(0, y - 20, w, 40); }
  },
  undercroft(ctx, w, h, rng) {
    vgrad(ctx, w, h, [[0, '#08060c'], [0.6, '#0e0a12'], [1, '#040306']]);
    // the five colours of the Wellsprings, faint in the deep
    ELEMENTS.forEach((e, i) => {
      const x = w * (0.1 + i * 0.2), g = ctx.createRadialGradient(x, h * 0.85, 2, x, h * 0.85, w * 0.25);
      g.addColorStop(0, rgba(e.glass.light, 0.22)); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    });
    // the great chains descending
    for (const [x0, x1] of [[0.12, 0.3], [0.88, 0.7], [0.38, 0.46], [0.62, 0.54]]) {
      ctx.strokeStyle = '#1e1a24'; ctx.lineWidth = 7;
      for (let t = 0; t < 1; t += 0.035) {
        const x = w * (x0 + (x1 - x0) * t), y = h * t * 0.9;
        ctx.beginPath(); ctx.ellipse(x, y, 7, 13, (x1 - x0) * 2 + (Math.round(t / 0.035) % 2 ? 1.57 : 0), 0, Math.PI * 2); ctx.stroke();
      }
    }
  },
};

const cache = new Map();
export function sceneCanvas(regionId, w, h) {
  const key = regionId + w + 'x' + h;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const rng = makeRng(regionId.length * 97);
  (PAINTERS[regionId] || PAINTERS.undercroft)(ctx, w, h, rng);
  vignette(ctx, w, h, 0.75);
  grain(ctx, w, h, rng);
  cache.set(key, c);
  return c;
}

// Ambient particle styles per region
export const AMBIENT = {
  greenmarch: { color: '#d8ff9a', rise: -6, n: 24, size: [1.5, 3.5], drift: 12 },
  saltglass: { color: '#c8f4ff', rise: -22, n: 30, size: [1.5, 4.5], drift: 6, bubble: true },
  cinder: { color: '#ffb347', rise: -34, n: 40, size: [1, 3], drift: 18 },
  aurel: { color: '#fff0b0', rise: -5, n: 30, size: [1, 2.5], drift: 8 },
  fens: { color: '#d8c8ff', rise: -3, n: 18, size: [1.5, 3], drift: 16, flicker: true },
  undercroft: { color: '#a898b8', rise: 14, n: 34, size: [1, 2.5], drift: 6 },
};
