// Smaller creatures: briarling, toad, crab, jelly, wisps, golem, spider, bat, owl.
import { G, limb, claws, horn, teeth, palette, batWing, featherWing, shapeSmooth, shapePoly, shapeEllipse, shapeTaper, eye, paintLines, paintFur, paintScales, paintMatting, shade, mix, hue, makeRng, leadStroke, leadLine } from './parts.js';

export function plant(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(3);
  return {
    ground: 190, glow: P.glow,
    parts: [
      { name: 'roots', z: 0, draw: (c) => {
        for (const pts of [[[90, 160], [76, 176], [62, 190]], [[100, 164], [100, 178], [96, 192]], [[110, 160], [124, 176], [138, 190]], [[84, 156], [62, 166], [48, 184]]]) {
          limb(c, pts, 9, 3, P.accent2, { pieces: 2 });
        }
      } },
      { name: 'leafL', z: 1, pivot: [80, 132], anim: { type: 'sway', amp: 0.16, speed: 0.8 }, draw: (c) => {
        G(c, shapeSmooth([[82, 136], [60, 118], [30, 112], [40, 128], [62, 140]], 0.5), P.body, { pieces: 2, paint: (cc) => paintLines(cc, [[[80, 134], [56, 124], [34, 115]]], 1.3) });
      } },
      { name: 'leafR', z: 1, pivot: [120, 132], anim: { type: 'sway', amp: 0.16, speed: 0.8, phase: 2 }, draw: (c) => {
        G(c, shapeSmooth([[118, 136], [140, 116], [172, 108], [160, 126], [138, 140]], 0.5), P.body, { pieces: 2, paint: (cc) => paintLines(cc, [[[120, 134], [146, 122], [168, 110]]], 1.3) });
      } },
      { name: 'body', z: 2, pivot: [100, 168], anim: { type: 'breathe', amp: 0.04, speed: 0.9 }, draw: (c) => {
        const body = shapeSmooth([[100, 96], [124, 108], [132, 136], [122, 162], [100, 170], [78, 162], [68, 136], [76, 108]], 0.5);
        G(c, body, P.belly, { pieces: 5 });
        // sepals hugging the bud
        for (const [a, b, d] of [[[68, 150], [80, 150], [100, 172]], [[132, 150], [120, 150], [100, 172]], [[82, 166], [100, 156], [118, 166]]])
          G(c, shapeSmooth([a, b, d], 0.35), shade(P.body, -0.1), { pieces: 1 });
        // thorns
        for (const [x, y, s] of [[70, 140, -1], [130, 140, 1], [76, 158, -1], [124, 158, 1]]) G(c, shapePoly([[x, y - 4], [x + s * 10, y - 6], [x, y + 3]]), P.accent2, { pieces: 1, lead: 1.4 });
        eye(c, 89, 124, 8, { color: P.eye, angle: 0.25, open: 0.7 });
        eye(c, 111, 124, 8, { color: P.eye, angle: -0.25, open: 0.7 });
        G(c, shapePoly([[86, 138], [92, 142], [96, 137], [100, 143], [104, 137], [108, 142], [114, 138], [108, 147], [92, 147]]), '#2a0608', { pieces: 1, lead: 1.4 });
      } },
      { name: 'bloom', z: 3, pivot: [100, 100], anim: { type: 'sway', amp: 0.08, speed: 0.6 }, draw: (c) => {
        for (let i = 0; i < 5; i++) {
          const a = -Math.PI / 2 + (i - 2) * 0.55;
          const tip = [100 + Math.cos(a) * 30, 96 + Math.sin(a) * 30];
          G(c, shapeSmooth([[100, 100], [100 + Math.cos(a - 0.4) * 20, 96 + Math.sin(a - 0.4) * 20], tip, [100 + Math.cos(a + 0.4) * 20, 96 + Math.sin(a + 0.4) * 20]], 0.5), i % 2 ? P.accent : shade(P.accent, 0.2), { pieces: 1, lead: 2 });
        }
        G(c, shapeEllipse(100, 92, 6, 6), '#f2c838', { pieces: 1, lead: 1.6 });
      } },
    ],
  };
}

export function toad(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(8);
  return {
    ground: 190, glow: P.glow,
    parts: [
      { name: 'hind', z: 0, draw: (c) => {
        G(c, shapeSmooth([[150, 140], [190, 150], [196, 180], [176, 190], [140, 186]], 0.5), shade(P.body, -0.15), { pieces: 3 });
        claws(c, 186, 190, 0, 3, 8, P.belly, 0.4);
      } },
      { name: 'body', z: 1, pivot: [110, 186], anim: { type: 'breathe', amp: 0.025, speed: 0.4 }, draw: (c) => {
        const body = shapeSmooth([[30, 150], [42, 112], [80, 84], [130, 82], [170, 104], [184, 146], [160, 184], [100, 190], [50, 184]], 0.5);
        G(c, body, P.body, { pieces: 10, paint: (cc, b) => paintMatting(cc, b, [0.2, 1], 0.45) });
        // mossy back: patches of moss, stones and tiny mushrooms
        for (let i = 0; i < 9; i++) {
          const x = 80 + i * 10 + (rng() - 0.5) * 8, y = 92 + Math.abs(i - 4) * 4 + rng() * 8;
          G(c, shapeEllipse(x, y, 7 + rng() * 5, 5 + rng() * 3, rng()), i % 3 === 0 ? '#8a8a7a' : P.belly, { pieces: 1, lead: 1.6 });
        }
        for (const [x, y] of [[104, 82], [140, 92]]) {
          limb(c, [[x, y + 6], [x, y - 6]], 3, 2.5, '#efe6cc', { pieces: 1, lead: 1.2 });
          G(c, shapeSmooth([[x - 8, y - 5], [x, y - 14], [x + 8, y - 5]], 0.4), P.accent, { pieces: 1, lead: 1.6 });
        }
        // warts
        for (let i = 0; i < 10; i++) G(c, shapeEllipse(60 + rng() * 110, 120 + rng() * 50, 3 + rng() * 3, 3 + rng() * 2), shade(P.body, 0.25), { pieces: 1, lead: 1.2, grain: false });
        // throat
        G(c, shapeSmooth([[34, 150], [60, 150], [90, 162], [80, 182], [46, 178]], 0.5), mix(P.belly, '#f4e8b0', 0.4), { pieces: 2 });
        leadStroke(c, [[30, 146], [60, 148], [92, 154], [110, 150]], 3.4);
      } },
      { name: 'eyes', z: 2, pivot: [80, 100], anim: { type: 'bob', amp: 1.2, speed: 0.5 }, draw: (c) => {
        for (const [x, y] of [[56, 108], [92, 94]]) {
          G(c, shapeEllipse(x, y, 15, 13), shade(P.body, 0.1), { pieces: 1 });
          eye(c, x, y - 2, 10, { color: '#ff9a1a', open: 0.9 });
        }
      } },
      { name: 'front', z: 3, draw: (c) => {
        limb(c, [[70, 160], [56, 176], [40, 188]], 18, 10, shade(P.body, 0.05), { pieces: 2 });
        claws(c, 40, 189, Math.PI, 3, 9, P.belly, 0.45);
      } },
    ],
  };
}

export function crab(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(4);
  const shell = '#a8742a', red = P.accent2;
  const legs = (side, ph) => ({ name: 'legs' + side, z: 0, pivot: [100 + side * 30, 150], anim: { type: 'sway', amp: 0.05, speed: 1.4, phase: ph }, draw: (c) => {
    for (let i = 0; i < 4; i++) {
      const bx = 100 + side * (34 + i * 4), by = 146 + i * 6;
      limb(c, [[bx, by], [bx + side * (26 + i * 3), by - 18 + i * 4], [bx + side * (40 + i * 6), 190]], 9, 4, shade(red, -0.15 + i * 0.05), { pieces: 2 });
    }
  } });
  const claw = (side) => ({ name: 'claw' + side, z: 3, pivot: [100 + side * 40, 140], anim: { type: 'sway', amp: 0.1, speed: 0.7, phase: side }, draw: (c) => {
    limb(c, [[100 + side * 36, 142], [100 + side * 62, 126], [100 + side * 66, 100]], 14, 11, red, { pieces: 2 });
    const cx = 100 + side * 68, cy = 92;
    G(c, shapeSmooth([[cx - side * 12, cy + 10], [cx - side * 18, cy - 16], [cx - side * 4, cy - 40], [cx + side * 6, cy - 22], [cx + side * 14, cy + 6]], 0.45), red, { pieces: 3 });
    G(c, shapeSmooth([[cx + side * 4, cy - 18], [cx + side * 22, cy - 38], [cx + side * 20, cy - 12], [cx + side * 12, cy + 2]], 0.4), shade(red, 0.12), { pieces: 1 });
  } });
  return {
    ground: 190, glow: P.glow,
    parts: [legs(-1, 0), legs(1, 1.5),
      { name: 'body', z: 1, pivot: [100, 160], anim: { type: 'breathe', amp: 0.02, speed: 0.8 }, draw: (c) => {
        G(c, shapeSmooth([[48, 150], [70, 128], [130, 128], [152, 150], [134, 172], [66, 172]], 0.5), shade(red, -0.05), { pieces: 5 });
        // eyestalks
        for (const s of [-1, 1]) {
          limb(c, [[100 + s * 10, 132], [100 + s * 16, 112]], 5, 4, red, { pieces: 1, lead: 1.8 });
          eye(c, 100 + s * 16, 108, 6, { color: P.eye, round: true, open: 1 });
        }
        teeth(c, [[92, 158], [100, 160], [108, 158]], 4, '#f2e8d0', true);
      } },
      { name: 'bell', z: 2, pivot: [100, 146], anim: { type: 'sway', amp: 0.04, speed: 0.6 }, draw: (c) => {
        // a drowned bronze bell for a shell, crusted with barnacles
        const bell = shapeSmooth([[52, 148], [62, 128], [70, 96], [88, 78], [112, 78], [130, 96], [138, 128], [148, 148], [100, 154]], 0.45);
        G(c, bell, shell, { pieces: 6, palette: ['#7a5418', '#c89a3a', '#3f8a7a'], paletteChance: 0.35, light: [0.35, 0.2], lightAmt: 0.45 });
        leadStroke(c, [[58, 140], [100, 146], [142, 140]], 3);
        leadStroke(c, [[68, 112], [100, 116], [132, 112]], 2.4);
        G(c, shapeEllipse(100, 74, 8, 6), shell, { pieces: 1, lead: 2 });
        for (let i = 0; i < 7; i++) G(c, shapeEllipse(70 + rng() * 60, 92 + rng() * 44, 3.5, 3.5), '#d8d8c0', { pieces: 1, lead: 1, grain: false });
      } },
      claw(-1), claw(1)],
  };
}

export function jelly(tpl) {
  const P = palette(tpl.element);
  const tent = (i) => ({ name: 'tent' + i, z: 0, pivot: [70 + i * 12, 120], anim: { type: 'sway', amp: 0.12, speed: 0.5, phase: i * 0.9 }, draw: (c) => {
    const x = 70 + i * 12;
    limb(c, [[x, 118], [x + (i % 2 ? 10 : -10), 146], [x - (i % 2 ? 6 : -6), 168], [x + (i % 2 ? 8 : -8), 192]], 6, 1.5, i % 2 ? P.membrane : P.belly, { pieces: 3, lead: 1.8, lightAmt: 0.5 });
  } });
  return {
    ground: 170, floating: true, glow: P.glow,
    parts: [tent(0), tent(1), tent(2), tent(3), tent(4), tent(5),
      { name: 'arms', z: 1, pivot: [100, 120], anim: { type: 'sway', amp: 0.06, speed: 0.4 }, draw: (c) => {
        for (const s of [-1, 1]) G(c, shapeSmooth([[100 + s * 6, 116], [100 + s * 18, 140], [100 + s * 8, 166], [100 + s * 20, 184], [100 + s * 2, 176], [100 - s * 4, 140]], 0.5), mix(P.belly, '#ffffff', 0.3), { pieces: 3, lead: 2 });
      } },
      { name: 'bell', z: 2, pivot: [100, 120], anim: { type: 'pulse', amp: 0.05, speed: 0.5 }, draw: (c) => {
        const bell = shapeSmooth([[40, 122], [48, 84], [72, 58], [100, 52], [128, 58], [152, 84], [160, 122], [142, 116], [124, 124], [100, 118], [76, 124], [58, 116]], 0.45);
        G(c, bell, mix(P.membrane, '#ffffff', 0.25), { pieces: 8, lightAmt: 0.5, light: [0.5, 0.35],
          sites: [[100, 70], [70, 80], [130, 80], [56, 108], [144, 108], [84, 104], [116, 104], [100, 90]] });
        G(c, shapeSmooth([[76, 104], [82, 80], [100, 70], [118, 80], [124, 104], [100, 112]], 0.5), P.glow, { pieces: 4, lightAmt: 0.6 });
        eye(c, 88, 92, 5, { color: '#ffffff', round: true }); eye(c, 112, 92, 5, { color: '#ffffff', round: true });
      } }],
  };
}

export function wisp(tpl) {
  const P = palette(tpl.element);
  const v = tpl.art.variant;
  const flameTongue = (c, cx, by, h, w, col, lead = 2.2) => G(c, shapeSmooth([[cx, by - h], [cx + w * 0.4, by - h * 0.55], [cx + w * 0.55, by - h * 0.2], [cx + w * 0.4, by], [cx - w * 0.4, by], [cx - w * 0.55, by - h * 0.25], [cx - w * 0.2, by - h * 0.6]], 0.45), col, { pieces: 2, lead, lightAmt: 0.55 });
  if (v === 'ember') {
    return { ground: 175, floating: true, glow: P.glow, parts: [
      { name: 'outer', z: 0, pivot: [100, 160], anim: { type: 'sway', amp: 0.07, speed: 1.6 }, draw: (c) => { flameTongue(c, 100, 168, 120, 84, P.body); flameTongue(c, 74, 166, 70, 40, P.dark); flameTongue(c, 126, 166, 76, 40, P.dark); } },
      { name: 'inner', z: 1, pivot: [100, 160], anim: { type: 'sway', amp: 0.09, speed: 2.1, phase: 1 }, draw: (c) => { flameTongue(c, 100, 164, 90, 56, P.belly); flameTongue(c, 100, 160, 56, 30, '#ffe9a0', 1.8);
        eye(c, 89, 126, 8, { color: '#fff6c0', round: true, open: 0.8 }); eye(c, 111, 126, 8, { color: '#fff6c0', round: true, open: 0.8 }); } },
    ] };
  }
  if (v === 'cherub') {
    return { ground: 165, floating: true, glow: P.glow, parts: [
      { name: 'wingL', z: 0, pivot: [92, 118], anim: { type: 'flap', amp: 0.35, speed: 1.8 }, draw: (c) => featherWing(c, [92, 118], 58, -2.4, -3.6, P, { rows: [{ n: 6, len: 1, w: 0.22, color: '#fff6d8' }, { n: 5, len: 0.6, w: 0.25, color: P.membrane }] }) },
      { name: 'wingR', z: 0, pivot: [108, 118], anim: { type: 'flap', amp: -0.35, speed: 1.8 }, draw: (c) => featherWing(c, [108, 118], 58, -0.74, 0.46, P, { rows: [{ n: 6, len: 1, w: 0.22, color: '#fff6d8' }, { n: 5, len: 0.6, w: 0.25, color: P.membrane }] }) },
      { name: 'candle', z: 1, pivot: [100, 150], anim: { type: 'sway', amp: 0.03, speed: 0.7 }, draw: (c) => {
        G(c, shapePoly([[86, 130], [114, 130], [112, 170], [88, 170]]), '#f4ecd8', { pieces: 2 });
        G(c, shapeSmooth([[84, 128], [100, 122], [116, 128], [114, 136], [100, 132], [86, 136]], 0.5), '#e8dcc0', { pieces: 1 });
        G(c, shapeSmooth([[80, 168], [120, 168], [116, 180], [84, 180]], 0.4), P.accent, { pieces: 2 });
        flameTongue(c, 100, 124, 54, 34, P.body); flameTongue(c, 100, 122, 34, 18, '#fffbe6', 1.6);
        eye(c, 94, 146, 4, { color: P.accent, round: true }); eye(c, 106, 146, 4, { color: P.accent, round: true });
      } },
      { name: 'halo', z: 2, pivot: [100, 62], anim: { type: 'bob', amp: 1.5, speed: 0.8 }, draw: (c) => {
        const h = new Path2D(); h.ellipse(100, 64, 18, 5, 0, 0, Math.PI * 2); h.ellipse(100, 64, 12, 2.6, 0, 0, Math.PI * 2);
        c.fillStyle = '#ffe27a'; c.fill(h, 'evenodd'); leadLine(c, h, 1.8);
      } },
    ] };
  }
  // bog lantern
  return { ground: 180, floating: true, glow: P.glow, parts: [
    { name: 'trail', z: 0, pivot: [100, 120], anim: { type: 'sway', amp: 0.1, speed: 0.6 }, draw: (c) => {
      for (const [dx, col] of [[-16, P.dark], [14, P.membrane], [0, P.body]]) limb(c, [[100 + dx * 0.4, 140], [100 + dx, 160], [100 - dx * 0.5, 178], [100 + dx * 1.2, 196]], 16, 1, col, { pieces: 3, lightAmt: 0.4 });
    } },
    { name: 'lantern', z: 1, pivot: [100, 60], anim: { type: 'sway', amp: 0.08, speed: 0.5 }, draw: (c) => {
      leadStroke(c, [[100, 20], [100, 56]], 3, '#3a3228');
      G(c, shapePoly([[78, 64], [122, 64], [116, 56], [84, 56]]), '#4a3e30', { pieces: 1 });
      G(c, shapeSmooth([[80, 66], [120, 66], [126, 96], [120, 132], [80, 132], [74, 96]], 0.3), P.glow, { pieces: 4, lightAmt: 0.7, lead: 3 });
      // a small grinning skull sits in the flame
      G(c, shapeSmooth([[88, 98], [100, 84], [112, 98], [110, 112], [90, 112]], 0.5), '#e8e4d0', { pieces: 1, lead: 1.8 });
      eye(c, 94, 100, 3.5, { color: P.accent, round: true }); eye(c, 106, 100, 3.5, { color: P.accent, round: true });
      for (const x of [80, 100, 120]) leadStroke(c, [[x, 66], [x + (x - 100) * 0.12, 132]], 3, '#3a3228');
      G(c, shapePoly([[76, 132], [124, 132], [116, 142], [84, 142]]), '#4a3e30', { pieces: 1 });
    } },
  ] };
}

export function golem(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(12);
  const iron = '#3a3634', glowLead = P.glow;
  const rocky = (c, pts, n, col = iron) => G(c, shapePoly(pts), col, { pieces: n, leadColor: shade(glowLead, -0.05), innerLead: 2.6, lead: 3.2, palette: ['#4a4440', '#2a2624', '#5a3a2a'], paletteChance: 0.4, lightAmt: 0.2 });
  return { ground: 192, glow: P.glow, parts: [
    { name: 'legs', z: 0, draw: (c) => { rocky(c, [[62, 150], [92, 150], [96, 192], [56, 192]], 3); rocky(c, [[108, 150], [140, 150], [146, 192], [104, 192]], 3); } },
    { name: 'body', z: 1, pivot: [100, 180], anim: { type: 'breathe', amp: 0.015, speed: 0.35 }, draw: (c) => {
      rocky(c, [[50, 80], [86, 62], [126, 64], [156, 88], [160, 140], [140, 166], [64, 166], [42, 136]], 10);
      // molten core
      G(c, shapeSmooth([[86, 100], [100, 90], [116, 100], [114, 122], [100, 132], [86, 122]], 0.5), P.belly, { pieces: 3, lead: 3, leadColor: '#1a0a04', lightAmt: 0.8 });
    } },
    { name: 'armL', z: 2, pivot: [56, 90], anim: { type: 'sway', amp: 0.06, speed: 0.5 }, draw: (c) => { rocky(c, [[48, 82], [64, 92], [52, 130], [34, 128]], 3); rocky(c, [[26, 126], [58, 124], [62, 156], [22, 158]], 3); } },
    { name: 'armR', z: 2, pivot: [146, 90], anim: { type: 'sway', amp: 0.06, speed: 0.5, phase: 2 }, draw: (c) => { rocky(c, [[136, 92], [152, 82], [168, 128], [150, 130]], 3); rocky(c, [[142, 124], [176, 126], [180, 158], [138, 156]], 3); } },
    { name: 'head', z: 3, pivot: [102, 62], anim: { type: 'sway', amp: 0.03, speed: 0.4 }, draw: (c) => {
      rocky(c, [[80, 66], [86, 40], [118, 38], [124, 66]], 3);
      G(c, shapePoly([[88, 52], [116, 50], [114, 58], [90, 60]]), '#fff1a8', { pieces: 1, lead: 2.2, lightAmt: 0.8 });
    } },
  ] };
}

export function spider(tpl) {
  const P = palette(tpl.element);
  const leg = (side, i) => {
    const bx = 100 + side * 14, by = 112 + i * 7;
    const knee = [100 + side * (52 + i * 8), 64 + i * 16];
    const foot = [100 + side * (62 + i * 14), 190];
    return [[bx, by], knee, [knee[0] + side * 6, knee[1] + 30], foot];
  };
  return { ground: 192, glow: P.glow, parts: [
    { name: 'legsBack', z: 0, pivot: [100, 120], anim: { type: 'sway', amp: 0.03, speed: 1.2 }, draw: (c) => {
      for (let i = 2; i < 4; i++) for (const s of [-1, 1]) limb(c, leg(s, i), 9, 3, shade(P.dark, 0.1), { pieces: 3, lead: 2.2 });
    } },
    { name: 'abdomen', z: 1, pivot: [100, 100], anim: { type: 'breathe', amp: 0.03, speed: 0.6 }, draw: (c) => {
      G(c, shapeSmooth([[64, 84], [80, 52], [120, 52], [136, 84], [126, 114], [100, 122], [74, 114]], 0.5), P.body, { pieces: 7 });
      // skull marking
      G(c, shapeSmooth([[88, 74], [100, 64], [112, 74], [110, 90], [90, 90]], 0.5), P.accent2, { pieces: 1, lead: 1.8 });
      for (const x of [94, 106]) G(c, shapeEllipse(x, 78, 3.4, 4), '#120818', { pieces: 1, lead: 1.2, grain: false });
    } },
    { name: 'legsFront', z: 2, pivot: [100, 120], anim: { type: 'sway', amp: 0.04, speed: 1.1, phase: 1 }, draw: (c) => {
      for (let i = 0; i < 2; i++) for (const s of [-1, 1]) limb(c, leg(s, i), 10, 3, P.dark, { pieces: 3, lead: 2.4 });
    } },
    { name: 'head', z: 3, pivot: [100, 130], anim: { type: 'sway', amp: 0.04, speed: 0.7 }, draw: (c) => {
      G(c, shapeSmooth([[78, 128], [86, 112], [114, 112], [122, 128], [112, 146], [88, 146]], 0.5), shade(P.dark, 0.18), { pieces: 3 });
      for (const [x, y, r] of [[92, 124, 4.5], [108, 124, 4.5], [86, 132, 3], [114, 132, 3], [96, 116, 2.6], [104, 116, 2.6]]) eye(c, x, y, r, { color: P.eye, round: true, open: 1 });
      for (const s of [-1, 1]) G(c, shapeSmooth([[100 + s * 4, 142], [100 + s * 12, 150], [100 + s * 8, 164], [100 + s * 2, 152]], 0.4), P.horn, { pieces: 1, lead: 1.8 });
      // shroud-silk
      for (const x of [70, 132]) leadStroke(c, [[x, 0], [x + (x < 100 ? 6 : -6), 60]], 1.4, 'rgba(230,225,240,0.8)');
    } },
  ] };
}

export function bat(tpl) {
  const P = palette(tpl.element);
  const rng = makeRng(2);
  return { ground: 150, floating: true, glow: P.glow, parts: [
    { name: 'wingL', z: 0, pivot: [88, 96], anim: { type: 'flap', amp: 0.42, speed: 1.6, squash: 0.2 }, draw: (c) => batWing(c, [88, 96], [44, 64], [[-4, 60], [6, 104], [30, 128]], P, { root: [90, 128] }) },
    { name: 'wingR', z: 0, pivot: [112, 96], anim: { type: 'flap', amp: -0.42, speed: 1.6, squash: 0.2 }, draw: (c) => batWing(c, [112, 96], [156, 64], [[204, 60], [194, 104], [170, 128]], P, { root: [110, 128] }) },
    { name: 'body', z: 1, pivot: [100, 120], anim: { type: 'bob', amp: 2, speed: 1.6 }, draw: (c) => {
      G(c, shapeSmooth([[86, 90], [100, 84], [114, 90], [118, 116], [108, 138], [92, 138], [82, 116]], 0.5), P.dark, { pieces: 3, paint: (cc, b) => paintFur(cc, b, rng, { n: 30, len: 6 }) });
      for (const s of [-1, 1]) G(c, shapePoly([[100 + s * 6, 82], [100 + s * 22, 52], [100 + s * 18, 86]]), P.body, { pieces: 1, lead: 2 });
      G(c, shapeSmooth([[86, 82], [100, 72], [114, 82], [112, 100], [100, 106], [88, 100]], 0.5), shade(P.body, 0.05), { pieces: 2 });
      eye(c, 93, 88, 4.5, { color: P.eye, round: true }); eye(c, 107, 88, 4.5, { color: P.eye, round: true });
      teeth(c, [[96, 100], [104, 100]], 3.5);
    } },
  ] };
}

export function owl(tpl) {
  const P = palette(tpl.element);
  return { ground: 190, glow: P.glow, parts: [
    { name: 'perch', z: 0, draw: (c) => {
      // a bell-rope beam to perch upon
      G(c, shapePoly([[30, 178], [170, 178], [170, 192], [30, 192]]), '#5a3a1e', { pieces: 3 });
    } },
    { name: 'body', z: 1, pivot: [100, 178], anim: { type: 'breathe', amp: 0.02, speed: 0.5 }, draw: (c) => {
      G(c, shapeSmooth([[60, 120], [70, 80], [100, 66], [130, 80], [140, 120], [130, 162], [100, 178], [70, 162]], 0.5), '#f4ecd8', { pieces: 6,
        paint: (cc, b) => paintScales(cc, { x: 70, y: 110, w: 60, h: 60 }, 10, 'rgba(120,90,40,0.45)') });
      for (const s of [-1, 1]) G(c, shapeSmooth([[100 + s * 36, 90], [100 + s * 52, 120], [100 + s * 46, 166], [100 + s * 30, 150], [100 + s * 26, 110]], 0.45), P.body, { pieces: 3,
        paint: (cc, b) => { for (let i = 0; i < 4; i++) paintLines(cc, [[[100 + s * 30, 110 + i * 12], [100 + s * 44, 120 + i * 12]]], 1.2); } });
      for (const x of [88, 112]) claws(c, x, 176, Math.PI / 2, 3, 9, '#3a2a18', 0.4);
    } },
    { name: 'head', z: 2, pivot: [100, 90], anim: { type: 'sway', amp: 0.08, speed: 0.4 }, draw: (c) => {
      for (const s of [-1, 1]) G(c, shapePoly([[100 + s * 18, 52], [100 + s * 32, 26], [100 + s * 30, 56]]), P.body, { pieces: 1 });
      G(c, shapeSmooth([[64, 74], [70, 50], [100, 40], [130, 50], [136, 74], [124, 98], [100, 104], [76, 98]], 0.5), P.body, { pieces: 3 });
      // heart-shaped facial disc
      G(c, shapeSmooth([[100, 58], [116, 48], [130, 62], [126, 86], [100, 98], [74, 86], [70, 62], [84, 48]], 0.5), '#fffbe6', { pieces: 2 });
      eye(c, 87, 70, 9, { color: P.eye, round: true, open: 1 });
      eye(c, 113, 70, 9, { color: P.eye, round: true, open: 1 });
      G(c, shapePoly([[96, 80], [104, 80], [100, 94]]), '#e0a020', { pieces: 1, lead: 1.6 });
      const h = new Path2D(); h.ellipse(100, 30, 26, 6, 0, 0, Math.PI * 2); h.ellipse(100, 30, 19, 3.2, 0, 0, Math.PI * 2);
      c.fillStyle = '#ffe27a'; c.fill(h, 'evenodd'); leadLine(c, h, 1.8);
    } },
  ] };
}
