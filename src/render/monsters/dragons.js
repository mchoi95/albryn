// Serpents, dragons, the seraph, moths, the griffin and Vharos.
import { G, limb, claws, horn, teeth, palette, batWing, featherWing, mothWing, shapeSmooth, shapePoly, shapeEllipse, shapeTaper, eye, paintLines, paintFur, paintScales, paintMatting, shade, mix, hue, makeRng, leadStroke, leadLine, sampleSpline } from './parts.js';
import { ELEMENTS } from '../../data/elements.js';
import { beast } from './beasts.js';

const spikesAlong = (c, pts, side, size, color, every = 2) => {
  const q = sampleSpline(pts, 6);
  for (let i = 1; i < q.length - 1; i += every) {
    const a = q[i - 1], b = q[i + 1];
    const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
    const nx = (-dy / L) * side, ny = (dx / L) * side;
    const s = size * (1 - i / q.length * 0.6);
    G(c, shapePoly([[q[i][0] - dx / L * s * 0.5, q[i][1] - dy / L * s * 0.5], [q[i][0] + nx * s * 1.6, q[i][1] + ny * s * 1.6], [q[i][0] + dx / L * s * 0.5, q[i][1] + dy / L * s * 0.5]]), color, { pieces: 1, lead: 1.8 });
  }
};

export function serpent(tpl) {
  const P = palette(tpl.element);
  const v = tpl.art.variant;
  if (v === 'eel') {
    const spine = [[170, 196], [150, 168], [104, 160], [80, 128], [96, 94], [96, 62], [86, 42]];
    return { ground: 192, glow: P.glow, parts: [
      { name: 'water', z: 0, draw: (c) => { for (let i = 0; i < 3; i++) G(c, shapeSmooth([[40 + i * 40, 192], [60 + i * 40, 180], [80 + i * 40, 192]], 0.5), P.membrane, { pieces: 1, lead: 2 }); } },
      { name: 'body', z: 1, pivot: [150, 180], anim: { type: 'sway', amp: 0.04, speed: 0.6 }, draw: (c) => {
        spikesAlong(c, spine.slice(1), 1, 7, P.membrane, 2);
        const s = shapeTaper(spine, (t) => 22 + Math.sin(t * Math.PI) * 18, 8);
        G(c, s, P.dark, { pieces: 9, paint: (cc, b) => paintMatting(cc, b, [1, 0], 0.3) });
        const belly = shapeTaper(spine.map(([x, y]) => [x - 6, y + 2]), (t) => 8 + Math.sin(t * Math.PI) * 8, 8);
        G(c, belly, P.belly, { pieces: 6 });
        // seven gill-holes
        const q = sampleSpline(spine, 6);
        for (let i = 0; i < 7; i++) { const p = q[q.length - 10 - i * 2]; G(c, shapeEllipse(p[0] + 8, p[1], 2.4, 2.4), P.glow, { pieces: 1, lead: 1, grain: false }); }
      } },
      { name: 'head', z: 2, pivot: [88, 50], anim: { type: 'sway', amp: 0.08, speed: 0.5 }, draw: (c) => {
        // round sucker mouth, ringed with teeth, facing the viewer
        G(c, shapeEllipse(86, 34, 30, 28), P.dark, { pieces: 4 });
        G(c, shapeEllipse(86, 34, 22, 20), '#3a0814', { pieces: 1, lead: 2.4 });
        for (let ring = 0; ring < 3; ring++) {
          const r = 20 - ring * 6, n = 14 - ring * 3;
          for (let i = 0; i < n; i++) {
            const a = i / n * Math.PI * 2 + ring * 0.3;
            const x = 86 + Math.cos(a) * r, y = 34 + Math.sin(a) * r * 0.92;
            G(c, shapePoly([[x + Math.cos(a + 1.6) * 2.4, y + Math.sin(a + 1.6) * 2.4], [x - Math.cos(a) * 6, y - Math.sin(a) * 6], [x + Math.cos(a - 1.6) * 2.4, y + Math.sin(a - 1.6) * 2.4]]), '#f0e8d0', { pieces: 1, lead: 1, grain: false });
          }
        }
        G(c, shapeEllipse(86, 34, 5, 5), '#0a0204', { pieces: 1, lead: 1.2 });
        eye(c, 62, 20, 5, { color: P.eye, round: true }); eye(c, 110, 20, 5, { color: P.eye, round: true });
      } },
    ] };
  }
  if (v === 'salamander') {
    const spine = [[36, 132], [70, 128], [110, 134], [146, 140], [178, 126], [190, 96], [176, 78]];
    return { ground: 190, glow: P.glow, parts: [
      { name: 'farLegs', z: 0, draw: (c) => { limb(c, [[70, 136], [60, 160], [46, 182]], 12, 7, P.dark, { pieces: 2 }); claws(c, 44, 184, Math.PI * 0.8, 3, 8, P.horn); limb(c, [[132, 142], [140, 164], [128, 184]], 12, 7, P.dark, { pieces: 2 }); claws(c, 126, 186, Math.PI * 0.9, 3, 8, P.horn); } },
      { name: 'tail', z: 1, pivot: [146, 140], anim: { type: 'sway', amp: 0.08, speed: 0.6 }, draw: (c) => {
        G(c, shapeTaper(spine.slice(3), [26, 4], 8), P.body, { pieces: 4, paint: (cc, b) => paintScales(cc, b, 7) });
        const tip = spine[spine.length - 1];
        for (let i = 0; i < 3; i++) G(c, shapeSmooth([[tip[0] - 6, tip[1] + 4], [tip[0] + (i - 1) * 10, tip[1] - 22 - i * 3], [tip[0] + 6, tip[1] + 4]], 0.35), i === 1 ? P.glow : P.belly, { pieces: 1, lead: 1.8 });
      } },
      { name: 'body', z: 2, pivot: [100, 150], anim: { type: 'breathe', amp: 0.02, speed: 0.7 }, draw: (c) => {
        // flame crest along the back
        const crest = [[46, 120], [80, 114], [110, 120], [140, 126]];
        for (let i = 0; i < 7; i++) { const t = i / 6; const x = 50 + t * 90, y = 118 + t * 8; G(c, shapeSmooth([[x - 7, y + 4], [x - 2, y - 14 - (i % 2) * 8], [x + 6, y - 24 + (i % 3) * 4], [x + 8, y + 4]], 0.4), i % 2 ? P.glow : P.belly, { pieces: 1, lead: 1.8 }); }
        G(c, shapeTaper(spine.slice(0, 5), (t) => 24 + Math.sin(t * Math.PI) * 16, 8), P.body, { pieces: 8, paint: (cc, b) => paintScales(cc, b, 8) });
        G(c, shapeTaper([[48, 142], [90, 146], [130, 150]], [8, 6], 6), P.belly, { pieces: 3 });
      } },
      { name: 'head', z: 3, pivot: [44, 132], anim: { type: 'sway', amp: 0.06, speed: 0.6 }, draw: (c) => {
        G(c, shapeSmooth([[4, 128], [12, 116], [34, 112], [56, 118], [58, 140], [30, 146], [8, 140]], 0.45), P.body, { pieces: 3 });
        eye(c, 32, 122, 6, { color: P.eye, angle: -0.2, open: 0.8 });
        leadStroke(c, [[6, 134], [26, 138], [44, 136]], 2.4);
        G(c, shapeSmooth([[2, 134], [-16, 128], [-28, 138], [-14, 140]], 0.4), P.glow, { pieces: 1, lead: 1.6 });
      } },
      { name: 'nearLegs', z: 4, draw: (c) => { limb(c, [[60, 142], [44, 160], [30, 184]], 14, 8, P.body, { pieces: 2 }); claws(c, 28, 186, Math.PI * 0.8, 3, 9, P.horn); limb(c, [[120, 148], [116, 170], [100, 188]], 14, 8, P.body, { pieces: 2 }); claws(c, 98, 189, Math.PI * 0.9, 3, 9, P.horn); } },
    ] };
  }
  // eclipse wyrmling: a coiled, wingless young wyrm of obsidian and embers
  return { ground: 192, glow: '#ffb347', parts: [
    { name: 'coils', z: 0, pivot: [100, 170], anim: { type: 'breathe', amp: 0.02, speed: 0.5 }, draw: (c) => {
      const coil = [[30, 188], [60, 166], [100, 172], [140, 184], [172, 170], [176, 146], [150, 136], [124, 146]];
      G(c, shapeTaper(coil, [16, 30], 8), '#1e1626', { pieces: 10, leadColor: '#ffb347', innerLead: 2, palette: ['#2a1a34', '#140e1a', '#3a1420'], paletteChance: 0.4 });
    } },
    { name: 'neck', z: 1, pivot: [110, 150], anim: { type: 'sway', amp: 0.05, speed: 0.5 }, draw: (c) => {
      const neck = [[120, 150], [126, 110], [108, 78], [92, 60]];
      spikesAlong(c, neck, -1, 6, '#c8a040', 2);
      G(c, shapeTaper(neck, [30, 20], 8), '#241a2e', { pieces: 5, leadColor: '#ffb347', innerLead: 2 });
      G(c, shapeTaper(neck.map(([x, y]) => [x + 6, y]), [10, 6], 6), '#ff8a2a', { pieces: 4, lightAmt: 0.6 });
    } },
    { name: 'head', z: 2, pivot: [92, 60], anim: { type: 'sway', amp: 0.07, speed: 0.55 }, draw: (c) => {
      for (const s of [-1, 1]) horn(c, [[92 + s * 8, 44], [92 + s * 20, 28], [92 + s * 22, 8]], 7, '#c8a040');
      G(c, shapeSmooth([[70, 56], [76, 40], [92, 32], [108, 40], [114, 56], [104, 74], [80, 74]], 0.45), '#2a1e34', { pieces: 3, leadColor: '#ffb347', innerLead: 1.8 });
      G(c, shapeSmooth([[80, 62], [92, 58], [104, 62], [100, 74], [84, 74]], 0.4), '#ff8a2a', { pieces: 1, lead: 2, lightAmt: 0.7 });
      teeth(c, [[84, 62], [90, 63], [96, 63], [102, 62]], 3);
      eye(c, 83, 48, 5.5, { color: '#fff1a8', angle: 0.3 }); eye(c, 101, 48, 5.5, { color: '#fff1a8', angle: -0.3 });
    } },
  ] };
}

// ───────── Ignavar, the Forge-Drake ─────────
export function dragon(tpl) {
  const P = palette(tpl.element);
  const scale = P.body, plates = P.belly;
  const neck = [[104, 92], [86, 66], [86, 36], [70, 14]];
  return { ground: 192, glow: P.glow, core: [100, 100], parts: [
    { name: 'wingFar', z: 0, pivot: [124, 76], anim: { type: 'flap', amp: 0.12, speed: 0.35, phase: 0.6 }, draw: (c) =>
      batWing(c, [124, 76], [160, 0], [[238, -48], [262, 18], [244, 82], [204, 120]], P, { root: [150, 116], membrane: shade(P.membrane, -0.25), bone: '#3a0a0c' }) },
    { name: 'tail', z: 1, pivot: [150, 160], anim: { type: 'sway', amp: 0.06, speed: 0.4 }, draw: (c) => {
      const t = [[146, 158], [188, 180], [226, 168], [244, 132], [228, 104]];
      spikesAlong(c, t, -1, 7, P.accent2, 2);
      G(c, shapeTaper(t, [34, 6], 8), scale, { pieces: 7, paint: (cc, b) => paintScales(cc, b, 9) });
      const tip = t[t.length - 1];
      G(c, shapeSmooth([[tip[0] - 4, tip[1] + 6], [tip[0] - 16, tip[1] - 10], [tip[0] - 2, tip[1] - 26], [tip[0] + 12, tip[1] - 8]], 0.3), P.accent, { pieces: 2 });
    } },
    { name: 'wingNear', z: 2, pivot: [112, 80], anim: { type: 'flap', amp: 0.15, speed: 0.35 }, draw: (c) =>
      batWing(c, [112, 80], [134, -16], [[196, -76], [234, -30], [232, 34], [200, 84]], P, { root: [136, 112], bone: '#4a0c0e' }) },
    { name: 'farLegs', z: 3, draw: (c) => {
      limb(c, [[150, 150], [160, 172], [146, 190]], 22, 14, P.dark, { pieces: 2 }); claws(c, 140, 191, Math.PI, 3, 11, P.horn);
      limb(c, [[96, 108], [72, 112], [54, 98]], 16, 10, P.dark, { pieces: 2 }); claws(c, 50, 96, -2.6, 3, 11, P.horn);
    } },
    { name: 'body', z: 4, pivot: [130, 170], anim: { type: 'breathe', amp: 0.02, speed: 0.4 }, draw: (c) => {
      G(c, shapeSmooth([[94, 86], [124, 76], [154, 102], [170, 140], [162, 176], [130, 182], [108, 160], [92, 124]], 0.5), scale, { pieces: 9, paint: (cc, b) => paintScales(cc, b, 10) });
      // banded belly plates, the forge-glow showing between them
      for (let i = 0; i < 7; i++) {
        const y = 92 + i * 12, x0 = 96 + i * 2.6, x1 = 112 + i * 4;
        G(c, shapeSmooth([[x0, y], [x1 + 6, y + 2], [x1 + 4, y + 11], [x0 + 2, y + 10]], 0.3), i % 2 ? plates : shade(plates, 0.12), { pieces: 1, lead: 2.2, leadColor: '#ffcf4a', lightAmt: 0.55 });
      }
    } },
    { name: 'neck', z: 5, pivot: [104, 92], anim: { type: 'sway', amp: 0.04, speed: 0.35 }, draw: (c) => {
      spikesAlong(c, neck, 1, 8, P.accent2, 2);
      G(c, shapeTaper(neck, [40, 26], 8), scale, { pieces: 6, paint: (cc, b) => paintScales(cc, b, 9) });
      G(c, shapeTaper(neck.map(([x, y]) => [x - 9, y + 4]), [14, 10], 6), plates, { pieces: 4, leadColor: '#ffcf4a', lightAmt: 0.55 });
      // the broken forge-chain, still shackled at the throat
      G(c, shapeTaper([[70, 56], [88, 52], [106, 58]], 10, 5), '#2a2622', { pieces: 3, lead: 2.6 });
      for (let i = 0; i < 5; i++) { const p = new Path2D(); p.ellipse(74 - i * 2, 66 + i * 10, 4.5, 7, 0.2 * (i % 2 ? 1 : -1), 0, Math.PI * 2); leadLine(c, p, 3.4, '#5a5450'); }
    } },
    { name: 'head', z: 6, pivot: [72, 18], anim: { type: 'sway', amp: 0.06, speed: 0.4 }, draw: (c) => {
      // swept-back horns
      horn(c, [[78, 0], [100, -18], [124, -22], [140, -14]], 11, P.horn);
      horn(c, [[70, 2], [84, -24], [96, -44]], 8, shade(P.horn, -0.1));
      // upper skull and snout
      G(c, shapeSmooth([[2, 10], [8, -2], [30, -8], [58, -16], [84, -8], [92, 12], [76, 26], [48, 18], [18, 20]], 0.42), scale, { pieces: 5, light: [0.3, 0.2] });
      // open maw with forge-fire within
      G(c, shapeSmooth([[6, 18], [40, 20], [72, 26], [46, 42], [14, 34]], 0.4), '#ffd24a', { pieces: 2, lead: 2, lightAmt: 0.9, lightColor: '#ffffff' });
      teeth(c, [[12, 19], [20, 20], [28, 20], [36, 21], [44, 22]], 4.4, '#fff6dc', true);
      G(c, shapeSmooth([[8, 34], [40, 40], [74, 30], [80, 42], [44, 52], [12, 44]], 0.4), shade(scale, -0.12), { pieces: 3 });
      teeth(c, [[16, 37], [26, 39], [36, 40], [46, 40]], 3.8, '#fff6dc', false);
      // brow, eye, nostril smoke
      G(c, shapeSmooth([[40, -2], [64, -12], [76, -2], [60, 0]], 0.4), P.dark, { pieces: 1, lead: 2 });
      eye(c, 58, 4, 7, { color: P.eye, angle: -0.35, open: 0.6 });
      G(c, shapeEllipse(8, 4, 3.5, 2.5), '#1a0604', { pieces: 1, lead: 1.4 });
      for (let i = 0; i < 4; i++) G(c, shapeEllipse(-4 - i * 7, -6 - i * 8, 4 + i * 2, 3 + i * 1.5), 'rgba(90,84,80,0.85)', { pieces: 1, lead: 1.2, grain: false });
    } },
    { name: 'nearLegs', z: 7, pivot: [110, 110], anim: { type: 'sway', amp: 0.07, speed: 0.5 }, draw: (c) => {
      G(c, shapeSmooth([[126, 132], [160, 128], [176, 152], [168, 176], [142, 178], [126, 158]], 0.5), shade(scale, 0.05), { pieces: 3 });
      limb(c, [[160, 168], [166, 182], [148, 192]], 20, 13, scale, { pieces: 2 }); claws(c, 142, 193, Math.PI, 4, 12, P.horn, 0.35);
      limb(c, [[106, 112], [80, 124], [56, 116], [38, 100]], 22, 12, scale, { pieces: 3 }); claws(c, 36, 98, -2.6, 4, 13, P.horn, 0.38);
    } },
  ] };
}

// ───────── The Griffin (eagle-headed lion, segreant) ─────────
export function griffin(tpl) {
  const P = palette(tpl.element);
  const def = beast({ ...tpl, art: { arch: 'beast', variant: 'griffin' } });
  def.parts = def.parts.filter((p) => p.name !== 'head' && p.name !== 'mane');
  def.parts.push({ name: 'wings', z: 3.5, pivot: [110, 74], anim: { type: 'flap', amp: 0.12, speed: 0.6 }, draw: (c) => {
    featherWing(c, [112, 72], 120, -0.4, -1.9, P, { primary: '#f4dc8a', secondary: '#fff0c0', covert: '#1f4fb8', seed: 4 });
  } });
  def.parts.push({ name: 'head', z: 5, pivot: [92, 66], anim: { type: 'sway', amp: 0.05, speed: 0.5 }, draw: (c) => {
    // feathered neck ruff
    for (let i = 0; i < 6; i++) G(c, shapeSmooth([[92 - i * 4, 56 + i * 4], [104 - i * 3, 72 + i * 3], [86 - i * 5, 74 + i * 4]], 0.4), i % 2 ? '#fff0c0' : '#f4dc8a', { pieces: 1, lead: 1.8 });
    G(c, shapeSmooth([[44, 40], [58, 24], [82, 20], [98, 34], [96, 58], [78, 66], [58, 58]], 0.45), '#fff6dc', { pieces: 3 });
    // hooked beak
    G(c, shapeSmooth([[48, 36], [30, 34], [18, 44], [24, 58], [30, 50], [48, 52]], 0.4), '#e8a020', { pieces: 2, lightAmt: 0.5 });
    G(c, shapeSmooth([[46, 52], [28, 54], [36, 60], [50, 58]], 0.4), shade('#e8a020', -0.2), { pieces: 1 });
    eye(c, 62, 36, 6, { color: '#ff9a1a', angle: -0.3, open: 0.75 });
    paintLines(c, [[[52, 30], [64, 26], [76, 32]]], 2.2, 'rgba(20,10,5,0.7)');
    for (let i = 0; i < 3; i++) G(c, shapePoly([[82 + i * 6, 24], [92 + i * 8, 8 - i * 2], [88 + i * 6, 28]]), '#1f4fb8', { pieces: 1, lead: 1.6 });
  } });
  return def;
}

// ───────── Aurivane, the Sixfold Seraph ─────────
export function seraph(tpl) {
  const P = palette(tpl.element);
  const wing = (name, side, a0, a1, span, z, ph, colors) => ({ name, z, pivot: [100 + side * 8, 96], anim: { type: 'flap', amp: 0.1 * side, speed: 0.4, phase: ph }, draw: (c) => {
    featherWing(c, [100 + side * 8, 96], span, a0, a1, P, { rows: [
      { n: 6, len: 1, w: 0.2, color: colors[0] }, { n: 5, len: 0.66, w: 0.22, color: colors[1] }, { n: 4, len: 0.38, w: 0.26, color: colors[2] }], seed: z * 7 + side, taper: true });
    // ophanim: eyes upon the feathers
    for (let i = 0; i < 4; i++) {
      const a = a0 + (a1 - a0) * (0.2 + i * 0.2), r = span * 0.6;
      eye(c, 100 + side * 8 + Math.cos(a) * r, 96 + Math.sin(a) * r, 4.2, { color: '#7fc8ff', round: true, open: 0.8 });
    }
  } });
  const gold = ['#e8b830', '#fff0c0', '#d49a18'], scarlet = ['#c0181f', '#ff6a3a', '#ffd860'], azure = ['#2f5fc8', '#9ec8ff', '#f4dc8a'];
  return { ground: 180, floating: true, glow: P.glow, parts: [
    { name: 'rays', z: 0, pivot: [100, 96], anim: { type: 'pulse', amp: 0.05, speed: 0.25 }, draw: (c) => {
      for (let i = 0; i < 24; i++) {
        const a = i / 24 * Math.PI * 2, r0 = 40, r1 = i % 2 ? 150 : 120;
        G(c, shapePoly([[100 + Math.cos(a - 0.05) * r0, 96 + Math.sin(a - 0.05) * r0], [100 + Math.cos(a) * r1, 96 + Math.sin(a) * r1], [100 + Math.cos(a + 0.05) * r0, 96 + Math.sin(a + 0.05) * r0]]), i % 2 ? '#fff4c2' : '#ffd860', { pieces: 1, lead: 1.4, lightAmt: 0.5 });
      }
    } },
    wing('wingTopL', -1, -1.62, -2.42, 118, 1, 0, scarlet), wing('wingTopR', 1, -1.52, -0.72, 118, 1, 0, scarlet),
    wing('wingMidL', -1, -2.72, -3.5, 138, 2, 1.2, gold), wing('wingMidR', 1, -0.42, 0.36, 138, 2, 1.2, gold),
    wing('wingLowL', -1, 1.95, 2.65, 104, 3, 2.4, azure), wing('wingLowR', 1, 1.19, 0.49, 104, 3, 2.4, azure),
    { name: 'halo', z: 4, pivot: [100, 96], anim: { type: 'pulse', amp: 0.04, speed: 0.5 }, draw: (c) => {
      for (const [rx, ry, rot] of [[56, 18, 0.3], [56, 18, -0.3]]) {
        const h = new Path2D(); h.ellipse(100, 96, rx, ry, rot, 0, Math.PI * 2); h.ellipse(100, 96, rx - 6, ry - 4, rot, 0, Math.PI * 2);
        c.fillStyle = '#ffe27a'; c.fill(h, 'evenodd'); leadLine(c, h, 2);
      }
    } },
    { name: 'face', z: 5, pivot: [100, 96], anim: { type: 'bob', amp: 1.5, speed: 0.4 }, draw: (c) => {
      G(c, shapeEllipse(100, 96, 34, 34), '#ffd860', { pieces: 6, lightAmt: 0.6 });
      G(c, shapeSmooth([[82, 92], [86, 72], [100, 64], [114, 72], [118, 92], [112, 114], [100, 120], [88, 114]], 0.5), '#fff6e0', { pieces: 2, lightAmt: 0.5 });
      eye(c, 91, 90, 5.5, { color: '#5fb0ff', open: 0.6, angle: 0.15 }); eye(c, 109, 90, 5.5, { color: '#5fb0ff', open: 0.6, angle: -0.15 });
      eye(c, 100, 76, 4.5, { color: '#5fb0ff', open: 0.5, angle: Math.PI / 2 });
      paintLines(c, [[[100, 94], [98, 104], [102, 106]], [[94, 112], [100, 110], [106, 112]], [[84, 84], [92, 82]], [[108, 82], [116, 84]]], 1.5, 'rgba(90,50,0,0.6)');
      // crown of flames
      for (let i = 0; i < 5; i++) { const x = 84 + i * 8; G(c, shapeSmooth([[x - 5, 70], [x, 52 - (i === 2 ? 10 : 0)], [x + 5, 70]], 0.4), i % 2 ? '#fff4c2' : '#c0181f', { pieces: 1, lead: 1.6 }); }
    } },
  ] };
}

// ───────── Mothling ─────────
export function moth(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(5);
  return { ground: 160, floating: true, glow: P.glow, parts: [
    { name: 'wingL', z: 0, pivot: [92, 100], anim: { type: 'flap', amp: 0.22, speed: 1.1, squash: 0.25 }, draw: (c) => mothWing(c, [92, 100], -1, 0.78, P, { color: P.body, light: P.belly, spot1: P.accent2, spot2: P.accent }) },
    { name: 'wingR', z: 0, pivot: [108, 100], anim: { type: 'flap', amp: -0.22, speed: 1.1, squash: 0.25 }, draw: (c) => mothWing(c, [108, 100], 1, 0.78, P, { color: P.body, light: P.belly, spot1: P.accent2, spot2: P.accent }) },
    { name: 'body', z: 1, pivot: [100, 100], anim: { type: 'bob', amp: 2, speed: 1.1 }, draw: (c) => {
      G(c, shapeSmooth([[92, 98], [100, 92], [108, 98], [110, 130], [100, 156], [90, 130]], 0.5), '#d8d0e0', { pieces: 4, paint: (cc, b) => { paintFur(cc, b, rng, { n: 30, len: 5 }); for (let i = 0; i < 5; i++) paintLines(cc, [[[90, 112 + i * 9], [110, 112 + i * 9]]], 1.4); } });
      G(c, shapeSmooth([[88, 86], [100, 76], [112, 86], [110, 100], [90, 100]], 0.5), '#e8e0f0', { pieces: 2 });
      eye(c, 92, 88, 6, { color: P.eye, round: true }); eye(c, 108, 88, 6, { color: P.eye, round: true });
      for (const s of [-1, 1]) {
        const pts = [[100 + s * 4, 78], [100 + s * 16, 56], [100 + s * 30, 44]];
        leadStroke(c, pts, 2.4, '#d8d0e0');
        const q = sampleSpline(pts, 6);
        for (let i = 2; i < q.length; i += 2) leadStroke(c, [q[i], [q[i][0] + s * 6, q[i][1] - 7]], 1.6, '#d8d0e0');
      }
    } },
  ] };
}

// ───────── Mother Nocturne, the Moth Queen ─────────
export function mothqueen(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(9);
  const pale = '#e8e0f0';
  return { ground: 186, floating: true, glow: P.glow, parts: [
    { name: 'wingsBackL', z: 0, pivot: [92, 90], anim: { type: 'flap', amp: 0.1, speed: 0.4, squash: 0.12 }, draw: (c) => mothWing(c, [90, 96], -1, 1.45, P, { color: P.dark, light: P.body, spot1: P.accent, spot2: '#e8e0f0' }) },
    { name: 'wingsBackR', z: 0, pivot: [108, 90], anim: { type: 'flap', amp: -0.1, speed: 0.4, squash: 0.12 }, draw: (c) => mothWing(c, [110, 96], 1, 1.45, P, { color: P.dark, light: P.body, spot1: P.accent, spot2: '#e8e0f0' }) },
    { name: 'wingsL', z: 1, pivot: [94, 92], anim: { type: 'flap', amp: 0.14, speed: 0.4, phase: 0.5, squash: 0.15 }, draw: (c) => mothWing(c, [94, 92], -1, 1.05, P, { color: P.body, light: P.membrane, spot1: P.accent2, spot2: P.accent }) },
    { name: 'wingsR', z: 1, pivot: [106, 92], anim: { type: 'flap', amp: -0.14, speed: 0.4, phase: 0.5, squash: 0.15 }, draw: (c) => mothWing(c, [106, 92], 1, 1.05, P, { color: P.body, light: P.membrane, spot1: P.accent2, spot2: P.accent }) },
    { name: 'abdomen', z: 2, pivot: [100, 120], anim: { type: 'sway', amp: 0.05, speed: 0.4 }, draw: (c) => {
      G(c, shapeSmooth([[86, 116], [100, 110], [114, 116], [118, 150], [108, 186], [100, 196], [92, 186], [82, 150]], 0.5), '#3a2454', { pieces: 5, paint: (cc) => { for (let i = 0; i < 7; i++) paintLines(cc, [[[84, 124 + i * 10], [116, 124 + i * 10]]], 1.6, 'rgba(220,200,255,0.4)'); } });
    } },
    { name: 'torso', z: 3, pivot: [100, 110], anim: { type: 'breathe', amp: 0.02, speed: 0.35 }, draw: (c) => {
      // a gaunt figure in a gown of dust
      G(c, shapeSmooth([[80, 66], [100, 58], [120, 66], [118, 98], [110, 118], [90, 118], [82, 98]], 0.5), '#2a1844', { pieces: 4 });
      G(c, shapeSmooth([[88, 66], [100, 62], [112, 66], [110, 90], [90, 90]], 0.5), pale, { pieces: 2, paint: (cc, b) => paintFur(cc, b, rng, { n: 20, len: 5, color: 'rgba(60,40,80,0.35)' }) });
      for (const s of [-1, 1]) {
        limb(c, [[100 + s * 18, 70], [100 + s * 30, 92], [100 + s * 16, 108]], 9, 6, '#2a1844', { pieces: 2 });
        G(c, shapeSmooth([[100 + s * 10, 104], [100 + s * 18, 102], [100 + s * 14, 112]], 0.4), pale, { pieces: 1, lead: 1.4 });
      }
      // she cradles a pale moon
      G(c, shapeEllipse(100, 108, 10, 10), '#f4f0ff', { pieces: 2, lightAmt: 0.8 });
    } },
    { name: 'head', z: 4, pivot: [100, 62], anim: { type: 'sway', amp: 0.04, speed: 0.3 }, draw: (c) => {
      for (const s of [-1, 1]) {
        const pts = [[100 + s * 6, 34], [100 + s * 26, 4], [100 + s * 52, -12], [100 + s * 70, -6]];
        leadStroke(c, pts, 2.6, '#a898c8');
        const q = sampleSpline(pts, 6);
        for (let i = 2; i < q.length; i += 2) leadStroke(c, [q[i], [q[i][0] + s * 5, q[i][1] - 9]], 1.3, '#c8bce0');
      }
      G(c, shapeSmooth([[84, 46], [88, 28], [100, 22], [112, 28], [116, 46], [108, 62], [92, 62]], 0.5), '#2a1844', { pieces: 3 });
      G(c, shapeSmooth([[90, 44], [92, 32], [100, 28], [108, 32], [110, 44], [100, 56]], 0.5), pale, { pieces: 2 });
      eye(c, 95, 40, 4.6, { color: P.eye, round: true, open: 0.75 }); eye(c, 105, 40, 4.6, { color: P.eye, round: true, open: 0.75 });
      paintLines(c, [[[96, 50], [100, 51], [104, 50]]], 1.3, 'rgba(40,20,60,0.6)');
      G(c, shapePoly([[86, 26], [88, 12], [94, 20], [100, 6], [106, 20], [112, 12], [114, 26], [100, 22]]), '#c8c0d8', { pieces: 2, lead: 2 });
    } },
  ] };
}

// ───────── Vharos, the Eclipse Wyrm ─────────
// Front-facing, wings spanning far beyond the window; every membrane a stolen Wellspring.
export function wyrm(tpl) {
  const obs = '#100b18', gold = '#ffb347';
  const E = ELEMENTS.map((e) => e.glass);
  const W = (side) => {
    const S = (x, y) => [100 + side * x, y];
    const mem = [E[0].base, E[1].base, E[2].base, E[3].base, E[4].base];
    return { name: 'wing' + side, z: 1, pivot: S(34, 92), anim: { type: 'flap', amp: 0.08 * side, speed: 0.28, squash: 0.06 }, draw: (c) => {
      const shoulder = S(34, 92), wrist = S(96, 14);
      const tips = [S(170, -40), S(196, 20), S(196, 84), S(170, 136), S(128, 170)];
      const anchors = [S(48, 150), ...tips];
      for (let i = 0; i < anchors.length - 1; i++) {
        const a = anchors[i], b = anchors[i + 1];
        const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        const sc = [mx + (wrist[0] - mx) * 0.26, my + (wrist[1] - my) * 0.26];
        G(c, shapeSmooth([wrist, a, sc, b], 0.25), mem[(i + (side > 0 ? 0 : 2)) % 5], { cell: 26, lightAmt: 0.42, paneLight: 1.4, leadColor: '#0a0610' });
      }
      limb(c, [shoulder, S(66, 40), wrist], 18, 12, obs, { lightAmt: 0.1, pieces: 3, leadColor: gold, innerLead: 1.6 });
      for (const t of tips) limb(c, [wrist, [(wrist[0] * 0.6 + t[0] * 0.4), (wrist[1] * 0.6 + t[1] * 0.4) - 4], t], 8, 2.4, obs, { pieces: 2, lead: 2.2, leadColor: '#0a0610' });
      claws(c, wrist[0], wrist[1], -Math.PI / 2 - side * 0.3, 1, 14, '#e8d2a0');
    } };
  };
  return { ground: 196, glow: '#ffd07a', core: [100, 60], parts: [
    { name: 'corona', z: 0, pivot: [100, 46], anim: { type: 'pulse', amp: 0.035, speed: 0.22 }, draw: (c) => {
      for (let i = 0; i < 36; i++) {
        const a = i / 36 * Math.PI * 2, r0 = 62, r1 = r0 + (i % 3 === 0 ? 64 : i % 3 === 1 ? 40 : 52);
        G(c, shapeSmooth([[100 + Math.cos(a - 0.07) * r0, 46 + Math.sin(a - 0.07) * r0], [100 + Math.cos(a + 0.04) * (r0 + r1) * 0.5, 46 + Math.sin(a + 0.04) * (r0 + r1) * 0.5], [100 + Math.cos(a + 0.09) * r1, 46 + Math.sin(a + 0.09) * r1], [100 + Math.cos(a + 0.07) * r0, 46 + Math.sin(a + 0.07) * r0]], 0.4), i % 2 ? '#ffd860' : '#ff8a2a', { pieces: 1, lead: 1.6, lightAmt: 0.6 });
      }
      // the black sun
      G(c, shapeEllipse(100, 46, 64, 64), '#07050c', { pieces: 1, lead: 4, leadColor: '#fff0b0', lightAmt: 0.05, grain: false });
    } },
    W(-1), W(1),
    { name: 'coils', z: 2, pivot: [100, 190], anim: { type: 'breathe', amp: 0.015, speed: 0.3 }, draw: (c) => {
      for (const s of [-1, 1]) {
        const coil = [[100, 186], [100 + s * 44, 198], [100 + s * 86, 186], [100 + s * 104, 154], [100 + s * 90, 126], [100 + s * 66, 124]];
        spikesAlong(c, coil, -s, 7, '#e8d2a0', 2);
        G(c, shapeTaper(coil, [46, 18], 10), obs, { lightAmt: 0.1, hueVary: 0, pieces: 10, leadColor: gold, innerLead: 2.2, palette: ['#22162c', '#0a070e', '#2e1018'], paletteChance: 0.4 });
        const q = sampleSpline(coil, 10);
        for (let i = 3; i < q.length - 6; i += 5) {
          const a = q[i - 1], b = q[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
          const w = 20 * (1 - i / q.length * 0.55);
          leadStroke(c, [[q[i][0] + (-dy / L) * w, q[i][1] + (dx / L) * w], [q[i][0] - (-dy / L) * w, q[i][1] - (dx / L) * w]], 2.6, '#ff8a2a');
        }
      }
    } },
    { name: 'arms', z: 3, pivot: [100, 120], anim: { type: 'sway', amp: 0.03, speed: 0.35 }, draw: (c) => {
      for (const s of [-1, 1]) {
        limb(c, [[100 + s * 24, 120], [100 + s * 56, 132], [100 + s * 70, 162]], 22, 14, obs, { lightAmt: 0.1, pieces: 3, leadColor: gold, innerLead: 1.8 });
        claws(c, 100 + s * 70, 166, Math.PI / 2 + s * 0.3, 4, 16, '#e8d2a0', 0.35);
      }
    } },
    { name: 'neck', z: 4, pivot: [100, 150], anim: { type: 'sway', amp: 0.025, speed: 0.3 }, draw: (c) => {
      G(c, shapeSmooth([[76, 156], [70, 110], [80, 80], [120, 80], [130, 110], [124, 156]], 0.45), obs, { lightAmt: 0.1, hueVary: 0, pieces: 8, leadColor: gold, innerLead: 2 });
      for (let i = 0; i < 6; i++) G(c, shapeSmooth([[86 + i, 86 + i * 11], [114 - i, 86 + i * 11], [112 - i, 95 + i * 11], [88 + i, 95 + i * 11]], 0.3), i % 2 ? '#ff8a2a' : '#ffb347', { pieces: 1, lead: 2, leadColor: '#0a0610', lightAmt: 0.6 });
    } },
    { name: 'head', z: 5, pivot: [100, 70], anim: { type: 'sway', amp: 0.03, speed: 0.3, phase: 1 }, draw: (c) => {
      c.translate(100, 66); c.scale(1.4, 1.4); c.translate(-100, -66);
      // crown of horns, one for each saint it has outlived
      for (let i = 0; i < 7; i++) {
        const a = -Math.PI / 2 + (i - 3) * 0.32;
        horn(c, [[100 + Math.cos(a) * 24, 40 + Math.sin(a) * 16], [100 + Math.cos(a) * 40, 30 + Math.sin(a) * 30], [100 + Math.cos(a - 0.2 * Math.sign(i - 3 || 1)) * 56, 24 + Math.sin(a - 0.2) * 44]], 12 - Math.abs(i - 3) * 1.5, '#e8d2a0');
      }
      for (const s of [-1, 1]) horn(c, [[100 + s * 26, 50], [100 + s * 50, 34], [100 + s * 72, 40], [100 + s * 84, 62]], 13, '#d8c090');
      G(c, shapeSmooth([[66, 52], [74, 30], [100, 20], [126, 30], [134, 52], [126, 80], [110, 92], [90, 92], [74, 80]], 0.45), obs, { lightAmt: 0.1, hueVary: 0, pieces: 7, leadColor: gold, innerLead: 1.8 });
      // the maw: molten light of eaten suns
      G(c, shapeSmooth([[80, 74], [100, 68], [120, 74], [114, 94], [100, 102], [86, 94]], 0.45), '#fff0b0', { pieces: 3, lead: 2.6, leadColor: '#0a0610', lightAmt: 1, lightColor: '#ffffff' });
      teeth(c, [[84, 75], [92, 72], [100, 71], [108, 72], [116, 75]], 5, '#fff6dc', true);
      teeth(c, [[88, 98], [96, 101], [104, 101], [112, 98]], 4.6, '#fff6dc', false);
      // three eyes
      eye(c, 84, 48, 8.5, { color: '#fff6c0', angle: 0.4, open: 0.55 });
      eye(c, 116, 48, 8.5, { color: '#fff6c0', angle: -0.4, open: 0.55 });
      eye(c, 100, 34, 6, { color: '#ff6a3a', angle: Math.PI / 2, open: 0.5 });
      paintLines(c, [[[70, 40], [86, 38], [96, 44]], [[130, 40], [114, 38], [104, 44]]], 3, 'rgba(0,0,0,0.75)');
    } },
  ] };
}
