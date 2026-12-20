// Heraldic beasts in leaded glass: wolf, hound, stag, lion (rampant, facing dexter/left).
import { G, limb, claws, horn, teeth, palette, shapeSmooth, shapePoly, shapeEllipse, shapeTaper, eye, paintLines, paintFur, paintMatting, shade, mix, makeRng, leadStroke } from './parts.js';

export function beast(tpl) {
  const v = tpl.art.variant;
  const P = palette(tpl.element);
  const rng = makeRng(tpl.id.length * 7);
  const coat = v === 'lion' ? P.body : v === 'stag' ? mix(P.belly, '#dfe8c0', 0.35) : v === 'hound' ? '#3a2a26' : mix(P.body, '#8a8a7a', 0.35);
  const coatDark = shade(coat, -0.3);
  const furCol = v === 'stag' ? 'rgba(60,60,40,0.35)' : P.fur;
  const parts = [];

  // ── tail ──
  parts.push({
    name: 'tail', z: 0, pivot: [150, 128], anim: { type: 'sway', amp: 0.12, speed: 0.7 },
    draw: (c) => {
      if (v === 'stag') { G(c, shapeSmooth([[146, 118], [162, 108], [166, 122], [152, 130]]), coat, { pieces: 1 }); return; }
      const pts = v === 'lion' ? [[148, 130], [176, 118], [182, 84], [164, 64], [176, 40]] : v === 'hound' ? [[148, 130], [178, 128], [192, 104], [186, 78]] : [[148, 128], [180, 130], [200, 110], [204, 82]];
      const w0 = v === 'wolf' ? 18 : 8;
      const w1 = v === 'wolf' ? 12 : 3;
      limb(c, pts, w0, w1, v === 'wolf' ? coat : coatDark, { pieces: v === 'wolf' ? 4 : 2,
        paint: (cc, b) => paintFur(cc, b, rng, { n: 30, len: 9, angle: -1.2, color: furCol }) });
      const tip = pts[pts.length - 1];
      if (v === 'lion') {
        // heraldic tufted tail: three flame-like locks
        for (const [dx, dy, a] of [[0, 0, -1.6], [-8, 4, -2.3], [8, 2, -0.9]])
          G(c, shapeSmooth([[tip[0] + dx, tip[1] + dy + 6], [tip[0] + dx + Math.cos(a) * 10 - 4, tip[1] + dy + Math.sin(a) * 10], [tip[0] + dx + Math.cos(a) * 22, tip[1] + dy + Math.sin(a) * 22], [tip[0] + dx + Math.cos(a) * 10 + 4, tip[1] + dy + Math.sin(a) * 10 + 2]], 0.4), P.accent2, { pieces: 1, lead: 2 });
      }
      if (v === 'hound') for (let i = 0; i < 3; i++) G(c, shapeSmooth([[tip[0] - 5, tip[1] + 4], [tip[0] + (i - 1) * 9, tip[1] - 22 - i * 4], [tip[0] + 6, tip[1] + 4]], 0.3), i === 1 ? P.glow : P.belly, { pieces: 1, lead: 1.8 });
    },
  });

  // ── far legs (darker, behind body) ──
  parts.push({
    name: 'farlegs', z: 1, pivot: [90, 92], anim: { type: 'sway', amp: 0.06, speed: 0.9, phase: 1 },
    draw: (c) => {
      const lc = shade(coat, -0.22);
      limb(c, [[118, 150], [108, 166], [96, 186]], 20, 11, lc, { pieces: 2 });
      if (v === 'stag') G(c, shapePoly([[90, 184], [102, 184], [100, 192], [88, 192]]), '#2a2018', { pieces: 1 });
      else claws(c, 94, 188, Math.PI, 3, 9, P.horn, 0.45);
      limb(c, [[92, 96], [66, 82], [48, 62]], 16, 9, lc, { pieces: 2 });
      if (v === 'stag') G(c, shapePoly([[44, 56], [52, 60], [48, 68], [40, 64]]), '#2a2018', { pieces: 1 });
      else claws(c, 46, 60, -2.3, 3, 10, P.horn, 0.5);
    },
  });

  // ── body ──
  parts.push({
    name: 'body', z: 2, pivot: [130, 160], anim: { type: 'breathe', amp: 0.018, speed: 0.55 },
    draw: (c) => {
      const body = shapeSmooth([[68, 76], [94, 54], [122, 70], [148, 100], [166, 132], [160, 166], [134, 172], [114, 152], [96, 132], [76, 114], [64, 96]], 0.5);
      G(c, body, coat, { pieces: 9, light: [0.3, 0.2],
        paint: (cc, b) => { paintFur(cc, b, rng, { n: 70, len: 10, angle: 0.9, color: furCol }); paintMatting(cc, b, [0.6, 0.8], 0.35); } });
      // belly / chest in a lighter glass
      const belly = shapeSmooth([[74, 92], [86, 84], [100, 104], [118, 132], [128, 156], [116, 150], [96, 126], [78, 108]], 0.5);
      G(c, belly, v === 'hound' ? P.belly : mix(coat, '#fff6dc', 0.4), { pieces: 4, lightAmt: 0.35 });
      if (v === 'hound') {
        // iron collar with studs
        G(c, shapeTaper([[70, 74], [84, 66], [100, 62]], 9, 5), P.accent, { pieces: 3, lead: 2.2 });
        for (const [x, y] of [[76, 70], [86, 65], [96, 62]]) G(c, shapeEllipse(x, y, 2.4, 2.4), '#c9b68a', { pieces: 1, lead: 1, grain: false });
        // ribs of glowing slag showing through
        for (let i = 0; i < 4; i++) leadStroke(c, [[106 + i * 9, 92 + i * 8], [116 + i * 8, 112 + i * 8], [112 + i * 9, 130 + i * 6]], 3, shade(P.glow, -0.1));
      }
    },
  });

  // ── mane (lion / hound) behind head ──
  if (v === 'lion' || v === 'hound') {
    parts.push({
      name: 'mane', z: 3, pivot: [86, 70], anim: { type: 'sway', amp: 0.04, speed: 0.6 },
      draw: (c) => {
        const ring = (n, r0, r1, a0, a1, cols, wid) => {
          for (let i = 0; i < n; i++) {
            const a = a0 + (i / (n - 1)) * (a1 - a0);
            const cx = 82, cy = 56;
            const b0 = [cx + Math.cos(a - wid) * r0, cy + Math.sin(a - wid) * r0];
            const b1 = [cx + Math.cos(a + wid) * r0, cy + Math.sin(a + wid) * r0];
            const tip = [cx + Math.cos(a + 0.25) * r1, cy + Math.sin(a + 0.25) * r1];
            const m0 = [cx + Math.cos(a - wid * 0.6) * (r0 + r1) * 0.55, cy + Math.sin(a - wid * 0.6) * (r0 + r1) * 0.55];
            const m1 = [cx + Math.cos(a + wid * 1.1) * (r0 + r1) * 0.5, cy + Math.sin(a + wid * 1.1) * (r0 + r1) * 0.5];
            G(c, shapeSmooth([b0, m0, tip, m1, b1], 0.5), cols[i % cols.length], { pieces: 1, lead: 2.4, lightAmt: 0.4,
              paint: (cc) => paintLines(cc, [[[(b0[0] + b1[0]) / 2, (b0[1] + b1[1]) / 2], [(m0[0] + m1[0]) / 2, (m0[1] + m1[1]) / 2], tip]], 1.2, 'rgba(70,25,0,0.4)') });
          }
        };
        if (v === 'lion') {
          ring(9, 18, 50, -2.9, 0.5, [shade(P.body, -0.15), P.accent2], 0.32);
          ring(8, 14, 36, -2.6, 0.3, [shade(P.body, 0.15), shade(P.accent2, 0.15)], 0.3);
        } else {
          ring(7, 16, 40, -2.5, 0.2, [P.body, P.glow, P.belly], 0.22);
        }
      },
    });
  }

  // ── near hind leg ──
  parts.push({
    name: 'hind', z: 4, pivot: [140, 150],
    draw: (c) => {
      const thigh = shapeSmooth([[124, 128], [150, 124], [166, 146], [160, 168], [140, 170], [124, 154]], 0.5);
      G(c, thigh, shade(coat, -0.05), { pieces: 3, paint: (cc, b) => paintMatting(cc, b, [0.4, 1], 0.3) });
      limb(c, [[152, 162], [158, 177], [138, 189]], 19, 12, coat, { pieces: 2 });
      if (v === 'stag') G(c, shapePoly([[128, 184], [140, 183], [140, 193], [126, 193]]), '#2a2018', { pieces: 1 });
      else claws(c, 132, 189, Math.PI, 3, 10, P.horn, 0.45);
    },
  });

  // ── head ──
  parts.push({
    name: 'head', z: 5, pivot: [92, 66], anim: { type: 'sway', amp: 0.045, speed: 0.5, phase: 0.6 },
    draw: (c) => {
      if (v === 'stag') return stagHead(c, P, coat, rng);
      const long = v === 'wolf' || v === 'hound';
      // ear(s)
      const ear = long ? [[72, 36], [80, 6], [94, 34]] : [[78, 34], [86, 18], [96, 34]];
      G(c, shapeSmooth(ear, 0.2), coatDark, { pieces: 1, lead: 2.2 });
      G(c, shapeSmooth([[ear[0][0] + 4, ear[0][1] - 1], [ear[1][0] + 1, ear[1][1] + 8], [ear[2][0] - 4, ear[2][1] - 1]], 0.2), v === 'hound' ? P.glow : P.accent2, { pieces: 1, lead: 1.4 });
      // skull
      const skull = long
        ? shapeSmooth([[22, 52], [26, 44], [46, 40], [64, 30], [86, 30], [100, 46], [96, 64], [80, 70], [56, 60], [30, 58]], 0.45)
        : shapeSmooth([[40, 54], [44, 40], [60, 28], [84, 28], [100, 44], [98, 66], [80, 74], [56, 70], [42, 64]], 0.5);
      G(c, skull, coat, { pieces: 4, light: [0.3, 0.2], lightAmt: 0.35,
        paint: (cc, b) => { paintFur(cc, { x: b.x + b.w * 0.5, y: b.y, w: b.w * 0.5, h: b.h }, rng, { n: 24, len: 7, angle: 0.5, color: furCol }); } });
      // open lower jaw with teeth
      const jaw = long ? shapeSmooth([[26, 60], [52, 62], [74, 70], [66, 78], [44, 72], [28, 66]], 0.4) : shapeSmooth([[44, 66], [64, 70], [80, 76], [70, 84], [52, 78]], 0.4);
      // mouth interior
      G(c, long ? shapeSmooth([[26, 58], [56, 61], [74, 68], [50, 66], [28, 62]], 0.4) : shapeSmooth([[44, 64], [70, 70], [80, 74], [56, 72]], 0.4), '#3a0608', { pieces: 1, lead: 1.4, grain: false });
      teeth(c, long ? [[30, 57], [38, 58], [46, 59], [56, 61]] : [[48, 64], [56, 66], [64, 68]], 4.2, '#f6f0dc', true);
      G(c, jaw, coatDark, { pieces: 2 });
      teeth(c, long ? [[34, 63], [44, 65], [54, 66]] : [[52, 74], [60, 75]], 3.6, '#f6f0dc', false);
      // nose
      G(c, shapeEllipse(long ? 24 : 42, long ? 49 : 50, 4.5, 3.6), '#1a1210', { pieces: 1, lead: 1.4 });
      // eye + brow
      eye(c, long ? 62 : 66, 42, 7, { color: P.eye, angle: -0.35, open: 0.7 });
      paintLines(c, [[[52, 36], [62, 32], [74, 37]]], 2.2, 'rgba(20,10,5,0.7)');
      if (v === 'hound') leadStroke(c, [[40, 44], [60, 38], [76, 46]], 2.5, shade(P.glow, -0.1));
      if (tpl.boss || v === 'lion') {
        // a small gilt crown, as befits a heraldic beast
        const cr = shapePoly([[70, 30], [72, 16], [78, 24], [84, 12], [90, 24], [96, 16], [96, 32]]);
        G(c, cr, '#e8b830', { pieces: 2, lead: 2, lightAmt: 0.6 });
      }
    },
  });

  // ── near foreleg, raised and clawing ──
  parts.push({
    name: 'fore', z: 6, pivot: [94, 98], anim: { type: 'sway', amp: 0.1, speed: 0.9 },
    draw: (c) => {
      limb(c, [[98, 100], [76, 110], [54, 102], [40, 88]], 24, 13, coat, { pieces: 3, paint: (cc, b) => paintFur(cc, b, rng, { n: 18, len: 7, angle: 3, color: furCol }) });
      if (v === 'stag') G(c, shapePoly([[30, 80], [40, 84], [36, 92], [26, 88]]), '#2a2018', { pieces: 1 });
      else claws(c, 34, 84, -2.6, 4, 12, P.horn, 0.38);
    },
  });

  return { parts, ground: 192, glow: P.glow, core: [110, 110] };
}

function stagHead(c, P, coat, rng) {
  // antlers: branching tines in pale bark/bone, thorned and berried for the Antlered
  const tine = (pts, w) => horn(c, pts, w, P.horn === '#7a5530' ? '#e8dcc0' : P.horn, { pieces: 2 });
  tine([[78, 32], [86, 10], [80, -14], [88, -36]], 7);
  tine([[84, 12], [100, 0], [110, -12]], 5);
  tine([[82, -8], [70, -22], [66, -38]], 4);
  tine([[70, 32], [58, 12], [44, 2], [34, -14]], 6);
  tine([[56, 10], [54, -8]], 4);
  tine([[46, 4], [30, 4], [18, -4]], 4);
  for (const [x, y] of [[88, -36], [66, -38], [110, -12], [34, -14], [18, -4], [54, -8]]) {
    G(c, shapeEllipse(x, y, 4, 4), P.accent, { pieces: 1, lead: 1.4 });
  }
  // thorny crown around the base of the antlers
  for (let i = 0; i < 6; i++) G(c, shapePoly([[62 + i * 5, 34], [64 + i * 5, 22 + (i % 2) * 4], [67 + i * 5, 34]]), P.body, { pieces: 1, lead: 1.4 });
  G(c, shapeSmooth([[86, 32], [98, 20], [100, 36]], 0.2), shade(coat, -0.2), { pieces: 1 });
  const skull = shapeSmooth([[28, 60], [32, 50], [52, 40], [72, 30], [92, 36], [98, 52], [90, 68], [70, 70], [48, 66], [32, 66]], 0.45);
  G(c, skull, coat, { pieces: 4, light: [0.3, 0.2], lightAmt: 0.35 });
  G(c, shapeEllipse(30, 58, 5, 4), '#1a1210', { pieces: 1, lead: 1.4 });
  eye(c, 66, 46, 6.5, { color: P.eye, angle: -0.2, open: 0.75 });
  paintLines(c, [[[40, 62], [56, 64], [70, 62]]], 1.3);
}
