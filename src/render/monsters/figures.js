// Figures: wodewose, merrow, imp, knights, wraiths, the Abbess, the Briar-King.
import { G, limb, claws, horn, teeth, palette, batWing, featherWing, shapeSmooth, shapePoly, shapeEllipse, shapeTaper, eye, paintLines, paintFur, paintScales, paintMatting, shade, mix, hue, makeRng, leadStroke, leadLine } from './parts.js';

// ───────── Wodewose & Merrow ─────────
export function humanoid(tpl) {
  const P = palette(tpl.element);
  const v = tpl.art.variant;
  const rng = makeRng(v.length);
  const skin = v === 'wodewose' ? '#5a6a2a' : '#2f7d8a';
  const furFn = (c, b) => (v === 'wodewose' ? paintFur(c, b, rng, { n: 50, len: 9, angle: 1.6, color: 'rgba(30,25,5,0.5)' }) : paintScales(c, b, 8, 'rgba(5,30,40,0.45)'));
  const parts = [];
  if (v === 'merrow') {
    parts.push({ name: 'tail', z: 0, pivot: [100, 140], anim: { type: 'sway', amp: 0.06, speed: 0.6 }, draw: (c) => {
      const s = shapeTaper([[100, 128], [96, 156], [118, 178], [150, 182], [170, 168]], [40, 10], 7);
      G(c, s, skin, { pieces: 6, paint: (cc, b) => paintScales(cc, b, 9) });
      G(c, shapeSmooth([[166, 170], [196, 150], [186, 176], [198, 196], [168, 182]], 0.4), P.membrane, { pieces: 2 });
    } });
  } else {
    parts.push({ name: 'legs', z: 0, draw: (c) => {
      limb(c, [[90, 128], [84, 158], [80, 186]], 22, 14, skin, { pieces: 2, paint: furFn });
      limb(c, [[110, 128], [118, 158], [122, 186]], 22, 14, skin, { pieces: 2, paint: furFn });
      for (const x of [76, 126]) G(c, shapeSmooth([[x - 12, 192], [x - 8, 182], [x + 8, 182], [x + 12, 192]], 0.4), '#4a3418', { pieces: 1 });
    } });
  }
  parts.push({ name: 'armL', z: 1, pivot: [70, 78], anim: { type: 'sway', amp: 0.06, speed: 0.6 }, draw: (c) => {
    limb(c, [[70, 76], [56, 104], [50, 132]], 18, 12, skin, { pieces: 2, paint: furFn });
    if (v === 'merrow') G(c, shapeSmooth([[58, 92], [38, 96], [52, 112]], 0.3), P.membrane, { pieces: 1, lead: 2 });
    G(c, shapeEllipse(50, 136, 8, 9), shade(skin, 0.1), { pieces: 1 });
  } });
  parts.push({ name: 'torso', z: 2, pivot: [100, 130], anim: { type: 'breathe', amp: 0.02, speed: 0.5 }, draw: (c) => {
    G(c, shapeSmooth([[66, 74], [100, 64], [134, 74], [128, 112], [118, 134], [82, 134], [72, 112]], 0.5), skin, { pieces: 6, paint: furFn });
    if (v === 'wodewose') {
      // a girdle of oak leaves
      for (let i = 0; i < 7; i++) G(c, shapeSmooth([[78 + i * 7, 124], [74 + i * 7, 142], [82 + i * 7, 152], [88 + i * 7, 140]], 0.5), i % 2 ? P.body : P.belly, { pieces: 1, lead: 1.8 });
    } else {
      G(c, shapeSmooth([[80, 90], [100, 84], [120, 90], [116, 124], [84, 124]], 0.5), mix(P.belly, '#ffffff', 0.2), { pieces: 3, paint: (cc, b) => paintScales(cc, b, 7, 'rgba(20,60,70,0.35)') });
    }
  } });
  parts.push({ name: 'head', z: 3, pivot: [100, 66], anim: { type: 'sway', amp: 0.05, speed: 0.45 }, draw: (c) => {
    if (v === 'wodewose') {
      G(c, shapeSmooth([[74, 46], [84, 22], [100, 16], [116, 22], [126, 46], [118, 66], [82, 66]], 0.5), '#3a2a10', { pieces: 4, paint: (cc, b) => paintFur(cc, b, rng, { n: 30, len: 8, angle: 1.5, color: 'rgba(0,0,0,0.4)' }) });
      G(c, shapeSmooth([[84, 34], [100, 28], [116, 34], [114, 52], [100, 58], [86, 52]], 0.5), '#c09060', { pieces: 2 });
      // great beard
      G(c, shapeSmooth([[84, 50], [100, 56], [116, 50], [118, 72], [108, 92], [100, 84], [92, 92], [82, 72]], 0.45), '#4a3a14', { pieces: 3, paint: (cc, b) => paintFur(cc, b, rng, { n: 24, len: 9, angle: 1.6, color: 'rgba(0,0,0,0.4)' }) });
      eye(c, 92, 42, 4.5, { color: P.eye, angle: 0.2 }); eye(c, 108, 42, 4.5, { color: P.eye, angle: -0.2 });
      paintLines(c, [[[86, 36], [94, 34]], [[106, 34], [114, 36]]], 2, 'rgba(20,10,0,0.7)');
      // wreath of leaves and berries
      for (let i = 0; i < 9; i++) {
        const a = Math.PI + (i / 8) * Math.PI;
        const x = 100 + Math.cos(a) * 26, y = 32 + Math.sin(a) * 16;
        G(c, shapeSmooth([[x, y + 3], [x + Math.cos(a) * 12 - 3, y + Math.sin(a) * 12], [x + 3, y - 2]], 0.4), i % 2 ? P.body : P.belly, { pieces: 1, lead: 1.6 });
      }
      for (const [x, y] of [[80, 26], [100, 14], [120, 26]]) G(c, shapeEllipse(x, y, 3.6, 3.6), P.accent, { pieces: 1, lead: 1.2 });
    } else {
      G(c, shapeSmooth([[80, 50], [86, 28], [100, 22], [114, 28], [120, 50], [112, 70], [88, 70]], 0.5), skin, { pieces: 3 });
      for (const s of [-1, 1]) G(c, shapeSmooth([[100 + s * 18, 42], [100 + s * 32, 34], [100 + s * 22, 54]], 0.3), P.membrane, { pieces: 1, lead: 1.8 });
      // the merrow's red cap of woven kelp
      G(c, shapeSmooth([[80, 32], [94, 4], [108, -10], [104, 8], [120, 30]], 0.4), P.accent2, { pieces: 3, paint: (cc, b) => { for (let i = 0; i < 4; i++) paintLines(cc, [[[84 + i * 3, 30 - i * 7], [118 - i * 3, 28 - i * 7]]], 1.2); } });
      eye(c, 92, 46, 5.5, { color: P.eye, round: true }); eye(c, 108, 46, 5.5, { color: P.eye, round: true });
      G(c, shapeSmooth([[88, 58], [100, 62], [112, 58], [106, 66], [94, 66]], 0.4), '#0a1a20', { pieces: 1, lead: 1.4 });
      teeth(c, [[92, 58], [97, 59], [103, 59], [108, 58]], 2.6);
    }
  } });
  parts.push({ name: 'armR', z: 4, pivot: [132, 78], anim: { type: 'sway', amp: 0.08, speed: 0.55, phase: 1 }, draw: (c) => {
    if (v === 'wodewose') {
      // club of living ash, raised over the shoulder
      const club = shapeTaper([[150, 72], [160, 30], [170, -8], [176, -30]], [9, 22], 6);
      G(c, club, '#6b4a2a', { pieces: 4, paint: (cc, b) => { for (let i = 0; i < 5; i++) paintLines(cc, [[[156 + i * 4, 40 - i * 14], [166 + i * 4, 36 - i * 14]]], 1.6); } });
      for (const [x, y] of [[158, 20], [170, -12], [164, 6]]) G(c, shapeSmooth([[x, y], [x + 14, y - 8], [x + 6, y + 6]], 0.4), P.body, { pieces: 1, lead: 1.6 });
      limb(c, [[130, 76], [148, 92], [150, 70]], 18, 12, skin, { pieces: 2, paint: furFn });
    } else {
      leadStroke(c, [[150, 160], [150, 2]], 4.5, '#c8a040');
      for (const dx of [-12, 0, 12]) G(c, shapePoly([[150 + dx - 3, 6], [150 + dx, -14], [150 + dx + 3, 6]]), '#e8c860', { pieces: 1, lead: 1.6 });
      G(c, shapePoly([[136, 8], [164, 8], [164, 14], [136, 14]]), '#c8a040', { pieces: 1, lead: 1.6 });
      limb(c, [[130, 76], [146, 98], [150, 74]], 16, 11, skin, { pieces: 2, paint: furFn });
      G(c, shapeSmooth([[142, 92], [164, 98], [150, 108]], 0.3), P.membrane, { pieces: 1, lead: 1.8 });
    }
  } });
  return { parts, ground: 192, glow: P.glow };
}

// ───────── Forge Imp ─────────
export function imp(tpl) {
  const P = palette(tpl.element);
  const skin = '#c83a1a';
  return { ground: 170, floating: true, glow: P.glow, parts: [
    { name: 'wingL', z: 0, pivot: [88, 96], anim: { type: 'flap', amp: 0.35, speed: 2.2, squash: 0.15 }, draw: (c) => batWing(c, [88, 96], [58, 60], [[18, 54], [22, 86], [44, 112]], P, { root: [88, 116], membrane: P.accent2, bone: P.accent }) },
    { name: 'wingR', z: 0, pivot: [112, 96], anim: { type: 'flap', amp: -0.35, speed: 2.2, squash: 0.15 }, draw: (c) => batWing(c, [112, 96], [142, 60], [[182, 54], [178, 86], [156, 112]], P, { root: [112, 116], membrane: P.accent2, bone: P.accent }) },
    { name: 'tail', z: 0, pivot: [104, 140], anim: { type: 'sway', amp: 0.2, speed: 1 }, draw: (c) => {
      limb(c, [[104, 140], [130, 160], [150, 150], [158, 128]], 6, 3, skin, { pieces: 2 });
      G(c, shapePoly([[150, 128], [168, 120], [160, 136]]), P.accent, { pieces: 1, lead: 1.6 });
    } },
    { name: 'body', z: 1, pivot: [100, 140], anim: { type: 'bob', amp: 2.5, speed: 2.2 }, draw: (c) => {
      for (const s of [-1, 1]) limb(c, [[100 + s * 10, 140], [100 + s * 16, 158], [100 + s * 10, 176]], 11, 7, skin, { pieces: 2 });
      G(c, shapeSmooth([[80, 104], [100, 96], [120, 104], [126, 130], [114, 148], [86, 148], [74, 130]], 0.5), skin, { pieces: 4 });
      G(c, shapeSmooth([[88, 118], [100, 112], [112, 118], [110, 140], [90, 140]], 0.5), P.belly, { pieces: 2 });
      limb(c, [[80, 108], [64, 122], [60, 106]], 10, 7, skin, { pieces: 2 });
      // pitchfork
      leadStroke(c, [[56, 170], [64, 40]], 4, '#2a2622');
      for (const dx of [-9, 0, 9]) G(c, shapePoly([[64 + dx - 2.5, 50], [64 + dx, 28], [64 + dx + 2.5, 50]]), '#9a9088', { pieces: 1, lead: 1.4 });
      G(c, shapePoly([[52, 50], [76, 50], [76, 56], [52, 56]]), '#2a2622', { pieces: 1, lead: 1.4 });
    } },
    { name: 'head', z: 2, pivot: [100, 100], anim: { type: 'sway', amp: 0.1, speed: 0.9 }, draw: (c) => {
      for (const s of [-1, 1]) horn(c, [[100 + s * 12, 74], [100 + s * 24, 60], [100 + s * 22, 42]], 8, '#2a2622');
      for (const s of [-1, 1]) G(c, shapePoly([[100 + s * 18, 80], [100 + s * 34, 74], [100 + s * 20, 90]]), skin, { pieces: 1, lead: 1.8 });
      G(c, shapeSmooth([[82, 84], [88, 66], [100, 62], [112, 66], [118, 84], [110, 100], [90, 100]], 0.5), skin, { pieces: 3 });
      eye(c, 92, 80, 5.5, { color: '#fff1a8', angle: 0.3, open: 0.7 }); eye(c, 108, 80, 5.5, { color: '#fff1a8', angle: -0.3, open: 0.7 });
      G(c, shapeSmooth([[88, 90], [100, 96], [112, 90], [100, 100]], 0.4), '#2a0604', { pieces: 1, lead: 1.4 });
      teeth(c, [[92, 91], [108, 91]], 3);
    } },
  ] };
}

// ───────── Knights: Censer Knight, Barrow Wight, Chain-Warden ─────────
export function knight(tpl) {
  const P = palette(tpl.element);
  const v = tpl.art.variant;
  const steel = v === 'censer' ? '#d8b048' : v === 'wight' ? '#5a5a62' : '#4a4650';
  const steelD = shade(steel, -0.3);
  const cloth = v === 'censer' ? '#1f4fb8' : v === 'wight' ? '#3a1a50' : '#2a1a3a';
  const plate = (c, pts, col = steel, n = 1) => G(c, shapeSmooth(pts, 0.4), col, { pieces: n, lightAmt: 0.45, light: [0.35, 0.2] });
  const parts = [];
  parts.push({ name: 'cloak', z: 0, pivot: [100, 70], anim: { type: 'sway', amp: 0.03, speed: 0.4 }, draw: (c) => {
    const hem = [];
    for (let i = 0; i <= 8; i++) hem.push([150 - i * 12.5, 186 + (v === 'wight' ? (i % 2 ? -12 : 4) : 0)]);
    G(c, shapePoly([[64, 70], [136, 70], [152, 186], ...hem.slice(1, -1), [48, 186]]), shade(cloth, -0.25), { pieces: 6 });
  } });
  parts.push({ name: 'legs', z: 1, draw: (c) => {
    for (const s of [-1, 1]) {
      plate(c, [[100 + s * 4, 128], [100 + s * 22, 128], [100 + s * 20, 160], [100 + s * 6, 160]], steel, 2);
      plate(c, [[100 + s * 6, 160], [100 + s * 20, 160], [100 + s * 22, 186], [100 + s * 4, 186]], steelD, 2);
      plate(c, [[100 + s * 2, 184], [100 + s * 26, 184], [100 + s * 28, 194], [100 + s * 2, 194]], steelD, 1);
    }
  } });
  parts.push({ name: 'body', z: 2, pivot: [100, 130], anim: { type: 'breathe', amp: 0.015, speed: 0.45 }, draw: (c) => {
    // tabard over the breastplate
    plate(c, [[70, 72], [130, 72], [126, 118], [100, 124], [74, 118]], steel, 4);
    G(c, shapePoly([[82, 82], [118, 82], [122, 148], [100, 156], [78, 148]]), cloth, { pieces: 4, paint: (cc) => {
      if (v === 'censer') { cc.fillStyle = 'rgba(255,220,90,0.85)'; for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; cc.beginPath(); cc.moveTo(100, 112); cc.lineTo(100 + Math.cos(a) * 14, 112 + Math.sin(a) * 14); cc.lineTo(100 + Math.cos(a + 0.2) * 6, 112 + Math.sin(a + 0.2) * 6); cc.fill(); } }
    } });
    if (v === 'censer') G(c, shapeEllipse(100, 112, 6, 6), '#ffe27a', { pieces: 1, lead: 1.4 });
    if (v === 'chain') for (let i = 0; i < 6; i++) { const p = new Path2D(); p.ellipse(72 + i * 11, 96 + i * 8, 7, 4.5, 0.6, 0, Math.PI * 2); leadLine(c, p, 3.4, '#8a8478'); }
    plate(c, [[78, 120], [122, 120], [126, 136], [74, 136]], steelD, 2);
  } });
  parts.push({ name: 'armL', z: 3, pivot: [70, 78], anim: { type: 'sway', amp: 0.04, speed: 0.5 }, draw: (c) => {
    plate(c, [[54, 66], [76, 62], [80, 84], [58, 90]], steel, 2);
    limb(c, [[64, 84], [58, 110], [60, 128]], 15, 11, steelD, { pieces: 2 });
    // heraldic shield
    const sh = shapeSmooth([[30, 100], [72, 98], [72, 130], [62, 156], [51, 166], [40, 156], [30, 130]], 0.3);
    const field = v === 'censer' ? '#f0f0f0' : v === 'wight' ? '#1a1a22' : '#5d2aa3';
    G(c, sh, field, { pieces: 2, lead: 3, lightAmt: 0.3 });
    const chg = v === 'censer' ? '#c0181f' : v === 'wight' ? '#9dffb0' : '#d8d0e0';
    if (v === 'censer') G(c, shapePoly([[48, 108], [54, 108], [54, 122], [66, 122], [66, 128], [54, 128], [54, 150], [48, 150], [48, 128], [36, 128], [36, 122], [48, 122]]), chg, { pieces: 1, lead: 1.6 });
    else if (v === 'wight') { G(c, shapeSmooth([[42, 120], [51, 110], [60, 120], [58, 134], [44, 134]], 0.5), chg, { pieces: 1, lead: 1.6 }); }
    else { for (let i = 0; i < 3; i++) { const p = new Path2D(); p.ellipse(51, 114 + i * 14, 7, 5, 0, 0, Math.PI * 2); leadLine(c, p, 3, chg); } }
  } });
  parts.push({ name: 'head', z: 4, pivot: [100, 70], anim: { type: 'sway', amp: 0.03, speed: 0.4, phase: 1 }, draw: (c) => {
    if (v === 'wight') {
      G(c, shapeSmooth([[82, 52], [86, 30], [100, 24], [114, 30], [118, 52], [110, 70], [90, 70]], 0.5), '#d8d4c4', { pieces: 2 });
      for (const x of [92, 108]) G(c, shapeEllipse(x, 46, 6, 7), '#0c0810', { pieces: 1, lead: 1.4 });
      eye(c, 92, 46, 3.4, { color: P.accent, round: true }); eye(c, 108, 46, 3.4, { color: P.accent, round: true });
      teeth(c, [[92, 62], [97, 62], [103, 62], [108, 62]], 3);
      G(c, shapePoly([[80, 30], [80, 12], [88, 22], [94, 6], [100, 20], [106, 6], [112, 22], [120, 12], [120, 30]]), '#a88830', { pieces: 2, lead: 2 });
    } else {
      // great helm with a cross-slit visor and light inside
      plate(c, [[80, 66], [80, 30], [92, 20], [108, 20], [120, 30], [120, 66], [100, 72]], steel, 3);
      G(c, shapePoly([[84, 42], [116, 42], [116, 47], [102, 47], [102, 62], [98, 62], [98, 47], [84, 47]]), v === 'censer' ? '#fff4c2' : P.eye, { pieces: 1, lead: 1.8, lightAmt: 0.9 });
      if (v === 'censer') G(c, shapeSmooth([[96, 20], [100, 0], [104, 20]], 0.3), '#c0181f', { pieces: 1, lead: 1.6 });
      else for (const s of [-1, 1]) horn(c, [[100 + s * 18, 30], [100 + s * 34, 16], [100 + s * 36, -4]], 8, '#c8c0b0');
    }
  } });
  parts.push({ name: 'armR', z: 5, pivot: [132, 78], anim: { type: 'sway', amp: v === 'censer' ? 0.14 : 0.06, speed: 0.55 }, draw: (c) => {
    plate(c, [[124, 62], [146, 66], [142, 90], [120, 84]], steel, 2);
    limb(c, [[136, 84], [146, 108], [150, 124]], 15, 11, steelD, { pieces: 2 });
    if (v === 'censer') {
      leadStroke(c, [[150, 126], [160, 150], [166, 166]], 2, '#e8c860');
      G(c, shapeSmooth([[154, 166], [166, 158], [178, 166], [176, 182], [166, 188], [156, 182]], 0.5), '#e8c860', { pieces: 2, lightAmt: 0.6 });
      for (let i = 0; i < 4; i++) G(c, shapeEllipse(172 + i * 6, 152 - i * 14, 6 + i * 2, 5 + i * 1.5), 'rgba(240,235,220,0.9)', { pieces: 1, lead: 1.2, grain: false });
    } else if (v === 'wight') {
      G(c, shapeTaper([[150, 124], [154, 60], [156, 10]], [9, 2], 5, false), '#b8b8c0', { pieces: 2, lightAmt: 0.6 });
      G(c, shapePoly([[138, 124], [168, 124], [168, 130], [138, 130]]), '#6a5a3a', { pieces: 1 });
    } else {
      // flail of chain ending in an iron ball
      for (let i = 0; i < 5; i++) { const p = new Path2D(); p.ellipse(154 + i * 5, 132 + i * 9, 5, 3.5, 1.2, 0, Math.PI * 2); leadLine(c, p, 3, '#8a8478'); }
      G(c, shapeEllipse(180, 182, 12, 12), '#3a3638', { pieces: 2 });
      for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; G(c, shapePoly([[180 + Math.cos(a) * 10, 182 + Math.sin(a) * 10], [180 + Math.cos(a + 0.2) * 20, 182 + Math.sin(a + 0.2) * 20], [180 + Math.cos(a + 0.4) * 10, 182 + Math.sin(a + 0.4) * 10]]), '#5a5658', { pieces: 1, lead: 1.4 }); }
    }
  } });
  return { parts, ground: 194, glow: P.glow };
}

// ───────── Wraiths: Drowned Brother, Hollow Saint ─────────
export function wraith(tpl) {
  const P = palette(tpl.element);
  const v = tpl.art.variant;
  const robe = v === 'monk' ? '#2a5070' : '#6e6a80';
  const parts = [];
  if (v === 'saint') parts.push({ name: 'halo', z: 0, pivot: [100, 40], anim: { type: 'pulse', amp: 0.03, speed: 0.4 }, draw: (c) => {
    const h = new Path2D(); h.arc(100, 40, 34, 0, Math.PI * 2); h.arc(100, 40, 26, 0, Math.PI * 2);
    c.fillStyle = '#120a18'; c.fill(h, 'evenodd'); leadLine(c, h, 2);
    for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; leadStroke(c, [[100 + Math.cos(a) * 26, 40 + Math.sin(a) * 26], [100 + Math.cos(a) * 34, 40 + Math.sin(a) * 34]], 2, '#3a2a48'); }
  } });
  parts.push({ name: 'robe', z: 1, pivot: [100, 60], anim: { type: 'sway', amp: 0.035, speed: 0.4 }, draw: (c) => {
    const hem = [];
    for (let i = 0; i <= 10; i++) hem.push([152 - i * 10.4, 186 + (i % 2 ? -14 : 0) + (v === 'monk' ? Math.sin(i) * 4 : 0)]);
    G(c, shapeSmooth([[76, 56], [124, 56], [138, 110], [152, 186], ...hem.slice(1, -1), [48, 186], [62, 110]], 0.3), robe, { pieces: 8,
      paint: (cc, b) => { for (let i = 0; i < 5; i++) paintLines(cc, [[[86 + i * 7, 70], [80 + i * 9, 130], [70 + i * 15, 182]]], 1.6, 'rgba(10,10,20,0.3)'); } });
    if (v === 'monk') for (let i = 0; i < 6; i++) leadStroke(c, [[70 + i * 12, 110 + (i % 3) * 14], [70 + i * 12, 130 + (i % 3) * 14]], 2.2, '#9ee7ff');
  } });
  parts.push({ name: 'hands', z: 2, pivot: [100, 110], anim: { type: 'bob', amp: 1.5, speed: 0.5 }, draw: (c) => {
    if (v === 'monk') {
      // clasped hands over a drowned psalter
      G(c, shapePoly([[84, 100], [116, 100], [118, 124], [82, 124]]), '#5a2a1a', { pieces: 2, lead: 2.4 });
      G(c, shapePoly([[86, 102], [114, 102], [114, 106], [86, 106]]), '#e8dcc0', { pieces: 1, lead: 1.2 });
      for (const s of [-1, 1]) G(c, shapeSmooth([[100 + s * 4, 96], [100 + s * 20, 92], [100 + s * 22, 104], [100 + s * 8, 106]], 0.4), '#a8c0c0', { pieces: 1, lead: 1.6 });
    } else {
      for (const s of [-1, 1]) G(c, shapeSmooth([[100 + s * 26, 98], [100 + s * 34, 74], [100 + s * 40, 72], [100 + s * 38, 100]], 0.4), '#e8e4d8', { pieces: 1, lead: 1.8 });
    }
  } });
  parts.push({ name: 'hood', z: 3, pivot: [100, 60], anim: { type: 'sway', amp: 0.04, speed: 0.35 }, draw: (c) => {
    G(c, shapeSmooth([[70, 70], [74, 34], [100, 16], [126, 34], [130, 70], [114, 78], [86, 78]], 0.5), shade(robe, -0.1), { pieces: 4 });
    G(c, shapeSmooth([[82, 66], [86, 40], [100, 30], [114, 40], [118, 66], [100, 72]], 0.5), v === 'monk' ? '#06080e' : '#a8a498', { pieces: 1, lead: 2 });
    eye(c, 91, 50, 6.5, { color: v === 'monk' ? '#b8f4ff' : '#3a0a4a', round: true, open: 0.7, pupil: v === 'monk' });
    eye(c, 109, 50, 6.5, { color: v === 'monk' ? '#b8f4ff' : '#3a0a4a', round: true, open: 0.7, pupil: v === 'monk' });
    if (v === 'saint') { paintLines(c, [[[100, 52], [100, 60]], [[94, 64], [106, 64]], [[88, 34], [96, 70]], [[112, 30], [106, 50]]], 1.4, 'rgba(20,10,20,0.6)'); }
  } });
  return { parts, ground: 184, floating: true, glow: P.glow };
}

// ───────── Abbess Merrowyn ─────────
export function abbess(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(77);
  const robe = '#0f2a5a', wimple = '#c8dce8';
  const tentacle = (i) => ({ name: 'wave' + i, z: 0, pivot: [70 + i * 15, 150], anim: { type: 'sway', amp: 0.1, speed: 0.45, phase: i * 1.3 }, draw: (c) => {
    const x = 60 + i * 16, d = i % 2 ? 1 : -1;
    limb(c, [[x, 140], [x + d * 16, 162], [x - d * 8, 184], [x + d * 26, 200]], 18, 2, i % 2 ? P.membrane : shade(robe, 0.2), { pieces: 3 });
  } });
  return { ground: 188, floating: true, glow: P.glow, parts: [
    tentacle(0), tentacle(1), tentacle(2), tentacle(3), tentacle(4), tentacle(5),
    { name: 'veil', z: 1, pivot: [100, 30], anim: { type: 'sway', amp: 0.05, speed: 0.3 }, draw: (c) => {
      G(c, shapeSmooth([[64, 30], [100, 6], [136, 30], [158, 110], [146, 150], [100, 120], [54, 150], [42, 110]], 0.4), '#0a1838', { pieces: 6 });
    } },
    { name: 'robe', z: 2, pivot: [100, 150], anim: { type: 'breathe', amp: 0.02, speed: 0.35 }, draw: (c) => {
      G(c, shapeSmooth([[72, 60], [128, 60], [140, 110], [146, 158], [100, 166], [54, 158], [60, 110]], 0.4), robe, { pieces: 8,
        paint: (cc, b) => { for (let i = 0; i < 5; i++) paintLines(cc, [[[84 + i * 8, 70], [78 + i * 11, 160]]], 1.6, 'rgba(0,10,30,0.35)'); } });
      // scapular with a gilt cross, crusted with barnacles
      G(c, shapePoly([[88, 62], [112, 62], [114, 150], [86, 150]]), '#e8e4d8', { pieces: 3 });
      G(c, shapePoly([[97, 76], [103, 76], [103, 88], [111, 88], [111, 94], [103, 94], [103, 116], [97, 116], [97, 94], [89, 94], [89, 88], [97, 88]]), '#d9a21c', { pieces: 1, lead: 1.6, lightAmt: 0.6 });
      for (let i = 0; i < 8; i++) G(c, shapeEllipse(64 + rng() * 72, 110 + rng() * 44, 3, 3), '#d8d8c0', { pieces: 1, lead: 1, grain: false });
      // seaweed strands
      for (let i = 0; i < 4; i++) limb(c, [[70 + i * 20, 62], [64 + i * 22, 90], [72 + i * 20, 120]], 5, 2, '#2f7a3a', { pieces: 2, lead: 1.6 });
    } },
    { name: 'crozier', z: 3, pivot: [150, 100], anim: { type: 'sway', amp: 0.04, speed: 0.4 }, draw: (c) => {
      leadStroke(c, [[150, 190], [152, 30]], 5, '#c8a040');
      const sp = shapeTaper([[152, 34], [150, 16], [162, 4], [176, 12], [172, 28], [162, 26]], [6, 3], 6);
      G(c, sp, '#e8c860', { pieces: 2, lightAmt: 0.6 });
      limb(c, [[130, 72], [146, 92], [152, 80]], 14, 10, robe, { pieces: 2 });
      G(c, shapeEllipse(152, 82, 6, 7), '#9ab8c0', { pieces: 1, lead: 1.6 });
    } },
    { name: 'bell', z: 4, pivot: [70, 76], anim: { type: 'sway', amp: 0.12, speed: 0.5 }, draw: (c) => {
      limb(c, [[70, 72], [56, 96], [52, 108]], 14, 10, robe, { pieces: 2 });
      leadStroke(c, [[52, 108], [50, 118]], 3, '#3a3228');
      const bell = shapeSmooth([[30, 160], [36, 142], [38, 124], [50, 116], [62, 124], [64, 142], [70, 160], [50, 164]], 0.45);
      G(c, bell, '#a8742a', { pieces: 4, palette: ['#3f8a7a', '#c89a3a'], paletteChance: 0.4, lightAmt: 0.5 });
      leadStroke(c, [[32, 156], [50, 160], [68, 156]], 2.6);
      G(c, shapeEllipse(50, 166, 4, 4), '#7a5418', { pieces: 1, lead: 1.4 });
    } },
    { name: 'head', z: 5, pivot: [100, 60], anim: { type: 'sway', amp: 0.035, speed: 0.3, phase: 1 }, draw: (c) => {
      G(c, shapeSmooth([[76, 50], [80, 22], [100, 12], [120, 22], [124, 50], [116, 66], [84, 66]], 0.5), wimple, { pieces: 3 });
      G(c, shapeSmooth([[86, 48], [88, 28], [100, 22], [112, 28], [114, 48], [100, 60]], 0.5), '#6a98a8', { pieces: 2 });
      eye(c, 93, 38, 4.8, { color: '#c8ff8a', round: true, open: 0.8 }); eye(c, 107, 38, 4.8, { color: '#c8ff8a', round: true, open: 0.8 });
      paintLines(c, [[[94, 50], [100, 52], [106, 50]], [[93, 44], [92, 58]], [[107, 44], [108, 58]]], 1.3, 'rgba(0,20,30,0.55)');
      G(c, shapeSmooth([[82, 18], [100, 4], [118, 18], [100, 14]], 0.4), '#0a1838', { pieces: 1, lead: 2 });
    } },
  ] };
}

// ───────── The Briar-King ─────────
export function treant(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(31);
  const bark = '#5a3a1e';
  const thorny = (c, pts) => { for (let i = 0; i < pts.length - 1; i++) { const [x, y] = pts[i]; G(c, shapePoly([[x - 3, y], [x + (i % 2 ? 8 : -8), y - 9], [x + 3, y]]), '#c8b898', { pieces: 1, lead: 1.4 }); } };
  return { ground: 192, glow: P.glow, parts: [
    { name: 'canopy', z: 0, pivot: [100, 60], anim: { type: 'sway', amp: 0.03, speed: 0.3 }, draw: (c) => {
      for (let i = 0; i < 14; i++) {
        const a = Math.PI + (i / 13) * Math.PI, r = 74 + (i % 3) * 8;
        const cx = 100 + Math.cos(a) * r, cy = 70 + Math.sin(a) * r * 0.75;
        G(c, shapeSmooth([[cx - 18, cy + 10], [cx - 10, cy - 14], [cx + 8, cy - 18], [cx + 20, cy], [cx + 6, cy + 16]], 0.5), i % 2 ? P.body : shade(P.body, -0.15), { pieces: 3 });
      }
    } },
    { name: 'roots', z: 1, draw: (c) => {
      for (const pts of [[[84, 150], [64, 170], [40, 192]], [[96, 156], [90, 176], [84, 194]], [[106, 156], [112, 176], [120, 194]], [[118, 150], [140, 170], [166, 192]]]) limb(c, pts, 20, 6, shade(bark, -0.1), { pieces: 2 });
    } },
    { name: 'armL', z: 2, pivot: [72, 78], anim: { type: 'sway', amp: 0.06, speed: 0.4 }, draw: (c) => {
      const pts = [[72, 80], [46, 92], [24, 82], [6, 60]];
      limb(c, pts, 18, 6, bark, { pieces: 3 }); thorny(c, pts);
      for (const [x, y] of [[20, 70], [6, 52], [34, 84]]) G(c, shapeSmooth([[x, y], [x - 12, y - 8], [x - 4, y + 8]], 0.4), P.belly, { pieces: 1, lead: 1.6 });
    } },
    { name: 'armR', z: 2, pivot: [128, 78], anim: { type: 'sway', amp: 0.06, speed: 0.4, phase: 2 }, draw: (c) => {
      const pts = [[128, 80], [156, 96], [176, 88], [196, 64]];
      limb(c, pts, 18, 6, bark, { pieces: 3 }); thorny(c, pts);
      for (const [x, y] of [[182, 78], [196, 56], [166, 92]]) G(c, shapeSmooth([[x, y], [x + 12, y - 8], [x + 4, y + 8]], 0.4), P.belly, { pieces: 1, lead: 1.6 });
    } },
    { name: 'trunk', z: 3, pivot: [100, 160], anim: { type: 'breathe', amp: 0.012, speed: 0.3 }, draw: (c) => {
      G(c, shapeSmooth([[70, 40], [100, 28], [130, 40], [136, 90], [130, 150], [100, 160], [70, 150], [64, 90]], 0.45), bark, { pieces: 9, palette: ['#4a2e16', '#6b4a2a', '#2f5a24'], paletteChance: 0.35,
        paint: (cc, b) => { for (let i = 0; i < 9; i++) paintLines(cc, [[[72 + i * 7, 46], [70 + i * 7 + (rng() - 0.5) * 8, 100], [72 + i * 7, 152]]], 1.5, 'rgba(20,10,0,0.45)'); } });
      // the face in the wood
      G(c, shapeSmooth([[80, 66], [92, 58], [96, 72], [84, 76]], 0.4), '#120a04', { pieces: 1 });
      G(c, shapeSmooth([[120, 66], [108, 58], [104, 72], [116, 76]], 0.4), '#120a04', { pieces: 1 });
      eye(c, 88, 68, 5.5, { color: P.eye, round: true }); eye(c, 112, 68, 5.5, { color: P.eye, round: true });
      G(c, shapeSmooth([[82, 96], [100, 90], [118, 96], [112, 114], [100, 120], [88, 114]], 0.4), '#1a0602', { pieces: 1, lead: 2.4 });
      teeth(c, [[88, 96], [96, 94], [104, 94], [112, 96]], 4, '#c8b898', true);
      // moss patches with roses
      for (const [x, y] of [[72, 132], [126, 122], [96, 146]]) {
        G(c, shapeEllipse(x, y, 10, 6), P.belly, { pieces: 2, lead: 1.8 });
        G(c, shapeEllipse(x + 3, y - 3, 4.5, 4.5), P.accent, { pieces: 1, lead: 1.4 });
      }
    } },
    { name: 'crown', z: 4, pivot: [100, 30], anim: { type: 'sway', amp: 0.03, speed: 0.35, phase: 1 }, draw: (c) => {
      // crown of thorns, gilt, set with roses
      G(c, shapePoly([[70, 40], [72, 14], [82, 28], [90, 2], [100, 22], [110, 2], [118, 28], [128, 14], [130, 40], [100, 34]]), '#d9a21c', { pieces: 4, lightAmt: 0.6 });
      for (const x of [76, 100, 124]) { G(c, shapeEllipse(x, 32, 5.5, 5.5), P.accent, { pieces: 1, lead: 1.6 }); }
      thorny(c, [[72, 38], [86, 36], [100, 34], [114, 36], [128, 38], [130, 38]]);
    } },
  ] };
}
