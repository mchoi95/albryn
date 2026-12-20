// Shared creature-part painters and element palettes for monster archetypes.
import { glass, shapeSmooth, shapePoly, shapeEllipse, shapeTaper, leadLine, leadStroke, paintLines, paintScales, paintFur, paintMatting, eye, GRISAILLE, LEAD } from '../glass.js';
import { mix, shade, rgba, hue, sampleSpline, makeRng } from '../util.js';
import { ELEMENTS } from '../../data/elements.js';

export const PALETTES = [
  // Ember: ruby & orange, iron-black accents, white-hot eyes
  { body: '#b5161c', dark: '#6d0a0e', belly: '#f08a24', accent: '#2a2622', accent2: '#e9b13a', eye: '#fff1a8', horn: '#e8d2a0', wing: '#7a0b10', membrane: '#e8541e', glow: '#ffb347', fur: 'rgba(60,8,0,0.45)' },
  // Tide: cobalt & aqua, gold & coral accents
  { body: '#1b4fb8', dark: '#0c2a6e', belly: '#7fd0e8', accent: '#d9a21c', accent2: '#e0604a', eye: '#c8ff8a', horn: '#e8e0c8', wing: '#0f3a8a', membrane: '#3fa0d8', glow: '#9ee7ff', fur: 'rgba(5,20,60,0.45)' },
  // Thorn: emerald & moss, ruby berries, amber eyes, bark
  { body: '#237a33', dark: '#0f4219', belly: '#a8d64a', accent: '#b3121b', accent2: '#6b4a2a', eye: '#ffcf3a', horn: '#7a5530', wing: '#155a26', membrane: '#7cc84a', glow: '#c9ff7a', fur: 'rgba(10,35,10,0.45)' },
  // Radiance: gold & ivory, azure accents, sky-blue eyes
  { body: '#d49a18', dark: '#8a5a08', belly: '#fff0c0', accent: '#1f4fb8', accent2: '#c0181f', eye: '#bfe8ff', horn: '#fffbe6', wing: '#f4dc8a', membrane: '#ffe98a', glow: '#fff4c2', fur: 'rgba(110,60,0,0.38)' },
  // Gloam: violet & black, sickly teal accents, green eyes
  { body: '#5d2aa3', dark: '#24093f', belly: '#b49ae0', accent: '#2fb59a', accent2: '#c8c0d8', eye: '#9dffb0', horn: '#d8d0e0', wing: '#3a1468', membrane: '#8a5ad0', glow: '#dfb8ff', fur: 'rgba(20,5,40,0.5)' },
];

export function palette(el) { return PALETTES[el ?? 4]; }

export function G(ctx, shape, color, o = {}) {
  glass(ctx, shape, { color, lead: 2.8, cell: 34, vary: 0.2, hueVary: 10, edgeDark: 0.45, lightAmt: 0.32,
    palette: [hue(color, 16), hue(color, -14), shade(color, 0.16), shade(color, -0.18)], paletteChance: 0.32, ...o });
}

// limb along a centreline with widths [start,end]
export function limb(ctx, pts, w0, w1, color, o = {}) {
  const s = shapeTaper(pts, [w0, w1], 7);
  G(ctx, s, color, { pieces: Math.max(1, pts.length - 1), ...o });
  return s;
}

// curved claws/talons at the end of a limb, pointing along angle a
export function claws(ctx, x, y, a, n = 3, len = 9, color = '#efe6cc', spread = 0.5) {
  for (let i = 0; i < n; i++) {
    const aa = a + (i - (n - 1) / 2) * spread;
    const bx = x + Math.cos(aa) * 3, by = y + Math.sin(aa) * 3;
    const tx = x + Math.cos(aa) * len, ty = y + Math.sin(aa) * len;
    const cx = x + Math.cos(aa + 0.5) * len * 0.7, cy = y + Math.sin(aa + 0.5) * len * 0.7;
    G(ctx, shapeTaper([[bx, by], [cx, cy], [tx, ty]], [4.5, 0.6], 5), color, { pieces: 1, lead: 1.6, lightAmt: 0.5 });
  }
}

export function horn(ctx, pts, w0, color, o = {}) {
  const s = shapeTaper(pts, [w0, 0.8], 8);
  G(ctx, s, color, { pieces: Math.max(1, (pts.length - 1)), lead: 2, lightAmt: 0.45, ...o,
    paint: (c, b) => { for (let i = 1; i < 6; i++) { const q = sampleSpline(pts, 6); const k = Math.floor(q.length * i / 7); const p = q[k]; c.strokeStyle = 'rgba(60,40,20,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(p[0], p[1], w0 * 0.45 * (1 - i / 7), 0, Math.PI * 2); c.stroke(); } } });
}

export function teeth(ctx, pts, size = 5, color = '#f6f0dc', down = true) {
  for (const [x, y] of pts) {
    const s = shapePoly(down ? [[x - size * 0.5, y], [x + size * 0.5, y], [x, y + size * 1.3]] : [[x - size * 0.5, y], [x + size * 0.5, y], [x, y - size * 1.3]]);
    G(ctx, s, color, { pieces: 1, lead: 1.2, grain: false, lightAmt: 0.5 });
  }
}

// Bat-like membrane wing. side: -1 (left, behind) or 1. shoulder [x,y]; tips: array of finger tips.
export function batWing(ctx, shoulder, wrist, tips, P, o = {}) {
  const mem = o.membrane || P.membrane, bone = o.bone || P.dark;
  // membranes between consecutive fingers (plus the body edge)
  const anchors = [o.root || [shoulder[0], shoulder[1] + 30], ...tips];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    // scalloped trailing edge pulled toward the wrist
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const dx = wrist[0] - mx, dy = wrist[1] - my;
    const sc = [mx + dx * 0.28, my + dy * 0.28];
    const s = shapeSmooth([wrist, a, sc, b], 0.25);
    G(ctx, s, i % 2 ? shade(mem, -0.08) : mem, { cell: 20, vary: 0.18, lightAmt: 0.35, light: [0.5, 0.4], paneLight: 1.3,
      paint: (c) => paintLines(c, [[wrist, [mx + dx * 0.1, my + dy * 0.1]]], 1.2, 'rgba(30,10,5,0.35)') });
  }
  // arm and finger bones
  limb(ctx, [shoulder, [(shoulder[0] + wrist[0]) / 2, (shoulder[1] + wrist[1]) / 2 - 6], wrist], 11, 7, bone, { pieces: 2 });
  for (const t of tips) limb(ctx, [wrist, [(wrist[0] * 0.6 + t[0] * 0.4), (wrist[1] * 0.6 + t[1] * 0.4) - 3], t], 5, 1.6, bone, { pieces: 1, lead: 1.8 });
  claws(ctx, wrist[0], wrist[1], -Math.PI / 2 - 0.3, 1, 8, P.horn);
}

// Feathered wing: layered feathers fanning from a shoulder. dir: -1 left, 1 right.
export function featherWing(ctx, shoulder, span, angle0, angle1, P, o = {}) {
  const rows = o.rows || [
    { n: 9, len: 1.0, w: 0.16, color: o.primary || P.wing },
    { n: 8, len: 0.68, w: 0.17, color: o.secondary || shade(P.wing, 0.12) },
    { n: 7, len: 0.4, w: 0.2, color: o.covert || P.belly },
  ];
  const rng = makeRng(o.seed || 3);
  for (const r of rows) {
    for (let i = 0; i < r.n; i++) {
      const t = i / (r.n - 1);
      const a = angle0 + (angle1 - angle0) * t;
      const L = span * r.len * (0.78 + 0.22 * Math.sin(t * Math.PI)) * (o.taper ? 1 - t * 0.35 : 1);
      const bx = shoulder[0] + Math.cos(a) * span * 0.08, by = shoulder[1] + Math.sin(a) * span * 0.08;
      const tx = shoulder[0] + Math.cos(a) * L, ty = shoulder[1] + Math.sin(a) * L;
      const nx = -Math.sin(a), ny = Math.cos(a);
      const W = span * r.w * 0.5;
      const mid = [(bx + tx) / 2, (by + ty) / 2];
      const q1 = [bx + (tx - bx) * 0.3, by + (ty - by) * 0.3], q2 = [bx + (tx - bx) * 0.82, by + (ty - by) * 0.82];
      const s = shapeSmooth([[bx, by], [q1[0] + nx * W * 0.8, q1[1] + ny * W * 0.8], [q2[0] + nx * W, q2[1] + ny * W], [tx + nx * W * 0.35, ty + ny * W * 0.35], [tx - nx * W * 0.3, ty - ny * W * 0.3], [q2[0] - nx * W * 0.7, q2[1] - ny * W * 0.7], [q1[0] - nx * W * 0.5, q1[1] - ny * W * 0.5]], 0.5);
      const col = rng() < 0.25 ? shade(r.color, -0.12) : r.color;
      G(ctx, s, col, { pieces: 2, lead: 1.9, innerLead: 0, lightAmt: 0.32, cell: 30,
        paint: (c) => paintLines(c, [[[bx, by], mid, [tx, ty]]], 1.1, 'rgba(40,25,10,0.4)') });
    }
  }
}

// Moth wing pair element: forewing + hindwing with eye-spots and lead veins.
export function mothWing(ctx, root, dir, scale, P, o = {}) {
  const S = (x, y) => [root[0] + x * dir * scale, root[1] + y * scale];
  const fore = shapeSmooth([S(0, 0), S(30, -40), S(80, -62), S(104, -50), S(96, -18), S(60, 4)], 0.45);
  const hind = shapeSmooth([S(0, 6), S(52, 6), S(80, 30), S(70, 66), S(36, 70), S(10, 40)], 0.5);
  const base = o.color || P.wing, light = o.light || P.membrane;
  G(ctx, hind, shade(base, -0.05), { cell: 22, palette: [light, P.dark], paletteChance: 0.3, lightAmt: 0.28 });
  G(ctx, fore, base, { cell: 22, palette: [light, shade(base, 0.15)], paletteChance: 0.3, lightAmt: 0.3,
    paint: (c) => { for (let i = 0; i < 4; i++) leadStroke(c, [S(4, -2), S(40 + i * 14, -30 - i * 7), S(70 + i * 9, -50 + i * 8)], 1.4); } });
  // eye-spots
  const es = (x, y, r) => {
    const [cx, cy] = S(x, y);
    G(ctx, shapeEllipse(cx, cy, r * scale, r * scale), o.spot1 || P.accent2, { pieces: 1, lead: 2, grain: false });
    G(ctx, shapeEllipse(cx, cy, r * 0.62 * scale, r * 0.62 * scale), o.spot2 || P.accent, { pieces: 1, lead: 1.6, grain: false });
    G(ctx, shapeEllipse(cx, cy, r * 0.28 * scale, r * 0.28 * scale), '#160a20', { pieces: 1, lead: 1.2, grain: false });
  };
  es(66, -30, 12);
  es(46, 38, 10);
}

export function scaleBelly(c, b, size = 9) { paintScales(c, b, size, 'rgba(60,30,10,0.38)', 1.1); }
export function fur(c, b, rng, angle, n = 50, len = 9, color) { paintFur(c, b, rng, { n, len, angle, color }); }

export { glass, shapeSmooth, shapePoly, shapeEllipse, shapeTaper, leadLine, leadStroke, paintLines, paintScales, paintFur, paintMatting, eye, mix, shade, rgba, hue, makeRng, GRISAILLE, LEAD, sampleSpline };
