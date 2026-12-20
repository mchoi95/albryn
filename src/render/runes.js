// Rune roundels: leaded glass discs in a gilt ring with an emblem in pale glass.
import { RUNE_INFO } from '../data/elements.js';
import { glass, shapeSmooth, shapePoly, shapeEllipse, leadLine, paintLines, LEAD } from './glass.js';
import { makeCanvas, smoothPath, mix, shade, rgba, makeRng } from './util.js';
import { EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE, BLIGHT } from '../core/board.js';

// Emblem shapes in a unit space centred at 0,0 with radius ~30.
function emblem(kind) {
  switch (kind) {
    case EMBER: // three-tongued flame
      return shapeSmooth([[3, -34], [7, -19], [10, -8], [19, -21], [23, -2], [20, 15], [10, 26], [0, 28], [-10, 26], [-20, 15], [-22, -1], [-16, -17], [-9, -6], [-6, -21]], 0.38);
    case TIDE: { // curling wave crest over a swell
      return shapeSmooth([[-26, 18], [-27, 4], [-20, -10], [-6, -21], [10, -24], [22, -16], [24, -4], [16, 2], [8, -4], [10, -12], [2, -10], [-6, -2], [-8, 10], [0, 16], [14, 14], [26, 12], [22, 24], [0, 27], [-18, 26]], 0.5);
    }
    case THORN: // pointed leaf with a curled stem
      return shapeSmooth([[0, -31], [10, -20], [19, -8], [21, 6], [14, 18], [5, 24], [2, 32], [-2, 32], [-5, 24], [-14, 18], [-21, 6], [-19, -8], [-10, -20]], 0.5);
    case RADIANCE: { // sun: disc with sixteen alternating rays
      const pts = [];
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2 - Math.PI / 2;
        const r = i % 2 === 0 ? (i % 4 === 0 ? 31 : 25) : 15;
        pts.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      return shapePoly(pts);
    }
    case GLOAM: { // crescent moon
      const p = new Path2D();
      p.arc(0, 0, 28, Math.PI * 0.32, Math.PI * 1.68, false);
      p.arc(10, -4, 22, Math.PI * 1.5, Math.PI * 0.55, true);
      p.closePath();
      return { path: p, bounds: { x: -28, y: -28, w: 56, h: 56 } };
    }
    case GRACE: // heart
      return shapeSmooth([[0, -14], [8, -25], [20, -26], [28, -15], [26, 0], [14, 15], [0, 28], [-14, 15], [-26, 0], [-28, -15], [-20, -26], [-8, -25]], 0.5);
    case BLIGHT: // memento mori: a cracked skull
    default:
      return shapeSmooth([[0, -27], [14, -23], [22, -10], [21, 4], [14, 12], [12, 24], [4, 27], [-4, 27], [-12, 24], [-14, 12], [-21, 4], [-22, -10], [-14, -23]], 0.5);
  }
}

function drawRune(ctx, kind, opts = {}) {
  const info = RUNE_INFO[kind];
  const G = info.glass;
  const rng = makeRng(kind * 31 + 7);
  // gilt outer ring
  const ring = new Path2D();
  ring.arc(0, 0, 47, 0, Math.PI * 2);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 3;
  const gold = ctx.createLinearGradient(-40, -45, 40, 45);
  gold.addColorStop(0, '#fff3b8');
  gold.addColorStop(0.3, '#e0b048');
  gold.addColorStop(0.6, '#8a5a12');
  gold.addColorStop(0.85, '#d9a640');
  gold.addColorStop(1, '#5a3608');
  ctx.fillStyle = kind === BLIGHT ? '#55524a' : gold;
  ctx.fill(ring);
  ctx.restore();
  // little beads on the ring
  ctx.fillStyle = kind === BLIGHT ? '#3a3830' : 'rgba(90,52,8,0.75)';
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * 43.5, Math.sin(a) * 43.5, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }
  leadLine(ctx, ring, 2.6);

  // glass disc in eight wedges, alternating tones, like a small rose window
  const disc = shapeEllipse(0, 0, 39, 39);
  const sites = [];
  for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2 + 0.2; sites.push([Math.cos(a) * 26, Math.sin(a) * 26]); }
  sites.push([0, 0]);
  glass(ctx, disc, {
    color: G.base, sites, pieces: sites.length, vary: 0.2, lead: 2.6, innerLead: 1.3, paneLight: 0.7,
    light: [0.36, 0.3], lightAmt: 0.2, lightR: 0.75, seed: kind, grainAmt: 0.3,
    palette: [G.deep, shade(G.base, -0.12)], paletteChance: 0.4,
  });

  // emblem in pale glass
  const em = emblem(kind);
  ctx.save();
  ctx.scale(0.98, 0.98);
  ctx.save();
  ctx.shadowColor = rgba(G.glow, 0.9);
  ctx.shadowBlur = 8;
  ctx.fillStyle = G.light;
  ctx.fill(em.path);
  ctx.restore();
  glass(ctx, em, {
    color: kind === BLIGHT ? '#b8bc98' : mix(G.light, G.pale, 0.6), pieces: kind === RADIANCE || kind === BLIGHT ? 1 : 3, vary: 0.1, lead: 2.2, innerLead: 1.1,
    light: [0.4, 0.3], lightAmt: 0.5, lightColor: '#ffffff', seed: kind + 50, grainAmt: 0.18,
    paint: (c, b) => {
      if (kind === THORN) paintLines(c, [[[0, 30], [0, 0], [0, -26]], [[0, 6], [9, -2]], [[0, 6], [-9, -2]], [[0, -8], [8, -15]], [[0, -8], [-8, -15]]], 1.4, 'rgba(20,50,10,0.55)');
      if (kind === EMBER) paintLines(c, [[[0, 24], [-6, 8], [0, -10]], [[8, 18], [12, 6], [9, -4]], [[-8, 18], [-12, 6], [-10, -2]]], 1.3, 'rgba(120,20,0,0.5)');
      if (kind === TIDE) paintLines(c, [[[-20, 20], [0, 12], [22, 18]], [[-18, 4], [-10, -8], [4, -14]]], 1.3, 'rgba(10,30,90,0.45)');
      if (kind === GRACE) paintLines(c, [[[-14, -14], [-6, -18], [0, -10]], [[0, -10], [6, -18], [14, -14]]], 1.2, 'rgba(120,10,50,0.4)');
      if (kind === RADIANCE) {
        c.fillStyle = 'rgba(150,90,0,0.35)';
        c.beginPath(); c.arc(0, 0, 10, 0, Math.PI * 2); c.fill();
      }
    },
  });
  if (kind === GLOAM) {
    // a small star beside the moon
    const s = [];
    for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2 - Math.PI / 2; const r = i % 2 ? 3.5 : 8.5; s.push([17 + Math.cos(a) * r, -1 + Math.sin(a) * r]); }
    glass(ctx, shapePoly(s), { color: G.pale, pieces: 1, lead: 1.6, lightAmt: 0.6, grain: false });
  }
  if (kind === BLIGHT) {
    // eye sockets and nose of the skull, in near-black glass
    for (const sx of [-9, 9]) glass(ctx, shapeSmooth([[sx - 7, -4], [sx, -10], [sx + 7, -4], [sx + 4, 4], [sx - 4, 4]], 0.5), { color: '#1d2214', pieces: 1, lead: 1.6, lightAmt: 0.1, grain: false });
    glass(ctx, shapePoly([[0, 6], [4, 13], [-4, 13]]), { color: '#1d2214', pieces: 1, lead: 1.4, grain: false });
    paintLines(ctx, [[[-8, 20], [-8, 26]], [[-3, 20], [-3, 27]], [[3, 20], [3, 27]], [[8, 20], [8, 26]]], 1.3, 'rgba(20,20,10,0.7)');
    // cracks across the whole roundel
    ctx.strokeStyle = 'rgba(15,12,8,0.9)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 5; i++) {
      let x = (rng() - 0.5) * 20, y = (rng() - 0.5) * 20;
      const a = rng() * Math.PI * 2;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 4; k++) { x += Math.cos(a + (rng() - 0.5) * 1.4) * 9; y += Math.sin(a + (rng() - 0.5) * 1.4) * 9; ctx.lineTo(x, y); }
      ctx.stroke();
    }
  }
  ctx.restore();

  // specular highlight: a curved gleam across the top-left of the disc
  const hl = new Path2D();
  hl.arc(0, 0, 33, Math.PI * 1.08, Math.PI * 1.52);
  hl.arc(-4, -4, 26, Math.PI * 1.5, Math.PI * 1.1, true);
  hl.closePath();
  const hg = ctx.createLinearGradient(-30, -30, 0, 0);
  hg.addColorStop(0, 'rgba(255,255,255,0.75)');
  hg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = hg;
  ctx.fill(hl);
}

const cache = new Map();
// Returns a canvas of the rune at `px` device pixels in diameter (+ margin).
export function runeSprite(kind, px) {
  const key = kind + ':' + px;
  if (cache.has(key)) return cache.get(key);
  const c = makeCanvas(px * 1.12, px * 1.12);
  const ctx = c.getContext('2d');
  const s = px / 100;
  ctx.translate(c.width / 2, c.height / 2);
  ctx.scale(s, s);
  drawRune(ctx, kind);
  cache.set(key, c);
  return c;
}

// Soft additive glow disc in the rune's colour
const glowCache = new Map();
export function glowSprite(color, px) {
  const key = color + px;
  if (glowCache.has(key)) return glowCache.get(key);
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
  g.addColorStop(0, rgba('#ffffff', 0.9));
  g.addColorStop(0.18, rgba(color, 0.8));
  g.addColorStop(0.5, rgba(color, 0.25));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, px, px);
  glowCache.set(key, c);
  return c;
}

// A shard of glass for particle effects (triangle-ish, leaded edge)
const shardCache = new Map();
export function shardSprite(kind, px, variant) {
  const key = kind + ':' + px + ':' + variant;
  if (shardCache.has(key)) return shardCache.get(key);
  const G = RUNE_INFO[kind].glass;
  const rng = makeRng(variant * 17 + kind);
  const c = makeCanvas(px, px);
  const ctx = c.getContext('2d');
  const pts = [];
  const n = 3 + (variant % 2);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rng() * 0.8;
    const r = px * (0.28 + rng() * 0.2);
    pts.push([px / 2 + Math.cos(a) * r, px / 2 + Math.sin(a) * r]);
  }
  const p = new Path2D();
  p.moveTo(...pts[0]);
  for (const q of pts.slice(1)) p.lineTo(...q);
  p.closePath();
  const g = ctx.createLinearGradient(0, 0, px, px);
  g.addColorStop(0, G.pale);
  g.addColorStop(0.5, G.light);
  g.addColorStop(1, G.base);
  ctx.fillStyle = g;
  ctx.fill(p);
  ctx.strokeStyle = LEAD;
  ctx.lineWidth = Math.max(1, px * 0.07);
  ctx.lineJoin = 'round';
  ctx.stroke(p);
  shardCache.set(key, c);
  return c;
}
