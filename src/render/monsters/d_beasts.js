// Heraldic beasts: wolf, hound, lion, hart, griffin. Each faces dexter (left), as on a shield.
import { frameFor, P, chain, leg, mane, ribs, leaf, thorns, furStrokes, featherWing, batWing, folds, heraldicWing, pane, taper, smooth, poly, ellipse, brush, line, scrape, dot, smudge, glow, scales, plumage, hatch, TRACE, TRACE_S, shade, mix, makeRng, spline, resample } from './build.js';
import { eyeG, fangs, tongue, talons, flames, pearls, cut } from './kit.js';
import { body, hLeg, furLocks, whorl, tuft, tail, teethRow } from './beastkit.js';

// ─────────────── Hollin Wolf: passant, head low and jaws gaping; holly rooting in its pelt ───────────────
// After the Fiennes wolf roundel: one long pale body, cut at the neck, shoulder, ribs and haunch.
export function hollin_wolf(tpl) {
  const J = P(tpl.element);
  const pale = '#c9d0b4', pale2 = '#b6c19c', pale3 = '#d6dac2', far = '#7e8a68', holly = '#1f7a2e', berry = '#c0141c';
  const hollyLeaf = (c, b, tp, w, col) => leaf(c, b, tp, w, col, { lobes: 3 });
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [100, 112], glow: J.glow,
    parts: [
      { name: 'tail', z: 0, parent: 'body', pivot: [150, 92], anim: { type: 'sway', amp: 0.05, speed: 0.45 }, react: { lunge: { rot: -0.12 }, recoil: { rot: 0.1 } }, draw: (c) => {
        // the tail rises, knots once on itself, and breaks into holly
        tail(c, [[146, 94], [164, 84], [174, 64], [166, 46], [150, 46], [148, 62], [164, 66], [178, 54], [182, 34]], 12, 5, pale2, { color2: pale, pieces: 4, seed: 4 });
        for (const [a, col] of [[-2.3, holly], [-1.5, shade(holly, 0.12)], [-0.8, holly]]) hollyLeaf(c, [182, 36], [182 + Math.cos(a) * 20, 36 + Math.sin(a) * 20], 10, col);
        for (const [x, y] of [[180, 34], [185, 37], [181, 39]]) pane(c, ellipse(x, y, 2.4, 2.4), berry, { lead: 1, cuts: 0, model: 0, tex: false });
      } },
      { name: 'farLegs', z: 1, parent: 'body', pivot: [112, 120], anim: { type: 'sway', amp: 0.02, speed: 0.55, phase: 2 }, draw: (c) => {
        hLeg(c, [[94, 114], [100, 136], [94, 152], [86, 164]], [15, 9, 6.5, 9], far, { toe: Math.PI - 0.1, claw: '#c8c0a4', seed: 31 });
        hLeg(c, [[148, 110], [160, 132], [166, 148], [160, 164]], [18, 10, 6.5, 9], far, { toe: Math.PI - 0.2, claw: '#c8c0a4', seed: 32 });
      } },
      { name: 'body', z: 2, pivot: [104, 130], anim: { type: 'breathe', amp: 0.025, speed: 0.55 }, react: { recoil: { rot: -0.03 } }, draw: (c) => {
        const outline = [[62, 76], [78, 70], [96, 76], [116, 82], [138, 78], [154, 84], [160, 100], [156, 118], [146, 128], [130, 126], [116, 118], [100, 122], [84, 126], [70, 122], [60, 110], [52, 96], [50, 84]];
        body(c, outline, [
          [[74, 66], [72, 92], [70, 130]],
          [[100, 70], [94, 98], [100, 130]],
          [[130, 74], [124, 100], [130, 132]],
        ], [
          { color: pale3, paint: (cc) => { furLocks(cc, [[58, 82], [62, 100], [68, 118]], 12, 9, { side: -1, back: 0.3, seed: 2 }); } },
          { color: pale, paint: (cc) => { whorl(cc, 86, 98, 7, 2); furLocks(cc, [[78, 78], [96, 80]], 9, 8, { side: 1, back: 0.8, seed: 3 }); } },
          { color: pale2, paint: (cc) => { for (let i = 0; i < 5; i++) brush(cc, [[104 + i * 5, 92], [100 + i * 5, 104], [104 + i * 5, 116]], 1.4, TRACE, 'both'); furLocks(cc, [[102, 82], [126, 84]], 8, 7, { side: 1, back: 0.9, seed: 4 }); } },
          { color: pale, paint: (cc) => { whorl(cc, 142, 102, 9, 0.5); furLocks(cc, [[134, 80], [154, 88]], 8, 7, { side: 1, back: 0.9, seed: 5 }); } },
        ], { seed: 5, mattDir: [0.15, 1], extra: [{ region: [[70, 112], [100, 114], [118, 110], [126, 120], [100, 130], [76, 130]], color: '#e2e2cc', paint: (cc) => { for (let i = 0; i < 6; i++) line(cc, [[76 + i * 8, 118], [80 + i * 8, 126]], 0.9, TRACE_S, 1); } }] });
        // holly rooting along the spine
        for (const [x, y, a] of [[88, 74, -2.0], [110, 80, -1.4], [134, 78, -1.1]]) { hollyLeaf(c, [x, y + 4], [x + Math.cos(a) * 18, y + 4 + Math.sin(a) * 18], 10, holly); pane(c, ellipse(x + 2, y + 2, 2.2, 2.2), berry, { lead: 1, cuts: 0, model: 0, tex: false }); }
      } },
      { name: 'nearHind', z: 3, parent: 'body', pivot: [140, 108], anim: { type: 'sway', amp: 0.02, speed: 0.55 }, draw: (c) => {
        hLeg(c, [[140, 106], [130, 134], [148, 150], [142, 166]], [22, 11, 7, 10], pale, { toe: Math.PI - 0.15, claw: J.c, seed: 33, side: -1 });
      } },
      { name: 'jaw', z: 4, parent: 'head', pivot: [56, 92], anim: { type: 'sway', amp: 0.04, speed: 0.6 }, react: { lunge: { rot: -0.42 }, recoil: { rot: -0.2 } }, draw: (c) => {
        pane(c, smooth([[60, 92], [44, 96], [26, 98], [16, 102], [22, 108], [44, 106], [62, 100]], 5), shade(pale, -0.12), { lead: 2.6, cuts: 0, mattAmt: 0.45 });
        teethRow(c, [[20, 100], [30, 99], [40, 98], [50, 96]], 2.6, false, J.tooth);
        tongue(c, [[46, 100], [36, 104], [28, 110], [30, 117]], 5, J.tongue);
      } },
      { name: 'head', z: 6, parent: 'body', pivot: [64, 88], anim: { type: 'sway', amp: 0.03, speed: 0.4 }, react: { lunge: { rot: 0.08, dx: -10, dy: 2 }, recoil: { rot: -0.12, dx: 6 } }, draw: (c) => {
        // a ruff of locks round the back of the head
        tuft(c, [70, 82], -0.2, 6, 20, 11, ['#9aa486', '#86926e'], { spread: 2.4 });
        pane(c, poly([[60, 72], [66, 44], [76, 70]]), shade(pale, -0.28), { lead: 2.4, cuts: 0 });
        pane(c, poly([[50, 74], [50, 46], [64, 70]]), pale, { lead: 2.6, cuts: 0, paint: (cc) => brush(cc, [[52, 72], [52, 54], [60, 70]], 1.8, TRACE) });
        const skull = smooth([[74, 86], [66, 72], [52, 70], [40, 74], [26, 80], [14, 84], [10, 90], [16, 94], [34, 93], [52, 94], [68, 96]], 6);
        pane(c, skull, pale, { lead: 3, cuts: 1, mattDir: [0.5, 1], mattAmt: 0.46, paint: (cc, b) => {
          for (let i = 0; i < 4; i++) brush(cc, [[22 + i * 4, 82 + i * 0.4], [20 + i * 4, 86], [23 + i * 4, 90]], 1.2, TRACE);
          dot(cc, 12, 88, 2.6);
          brush(cc, [[34, 78], [46, 75], [60, 76]], 1.6, TRACE, 'both');
          smudge(cc, 44, 82, 9, 6, 0.5);
          furLocks(cc, [[50, 90], [62, 88], [70, 82]], 7, 6, { side: -1, back: 0.5, seed: 8 });
          scrape(cc, [[16, 85], [36, 78], [56, 73]], 1.2, 0.6);
        } });
        teethRow(c, [[14, 93], [24, 93], [34, 93], [46, 94]], 2.8, true, J.tooth);
        eyeG(c, 44, 82, 5.6, { color: J.eye, angle: 0.2, slit: true, browTilt: -1.2 });
      } },
      { name: 'nearFore', z: 7, parent: 'body', pivot: [76, 108], anim: { type: 'sway', amp: 0.04, speed: 0.55, phase: 1 }, react: { lunge: { rot: 0.25 } }, draw: (c) => {
        hLeg(c, [[78, 106], [70, 130], [58, 150], [44, 158]], [18, 10, 7, 10], pale, { toe: Math.PI + 0.15, claw: J.c, seed: 34 });
      } },
    ],
  };
}

// ─────────────── Gilded Lion: rampant, mane of carved locks, tongue out, tail flourished ───────────────
export function gilded_lion(tpl) {
  const J = P(tpl.element);
  const gold = '#d9a21c', far = shade(gold, -0.3), maneA = '#b9700e', maneB = '#9a560a';
  return {
    frame: frameFor(tpl, { kind: 'foil' }), ground: 200, core: [104, 110], glow: J.glow,
    parts: [
      { name: 'tail', z: 0, parent: 'body', pivot: [140, 132], anim: { type: 'sway', amp: 0.05, speed: 0.4 }, react: { recoil: { rot: 0.08 } }, draw: (c) => {
        // the tail sweeps up behind, knots, and ends in a flame of locks
        tail(c, [[138, 136], [158, 130], [170, 110], [162, 90], [148, 86], [146, 100], [160, 104], [172, 88], [168, 62]], 10, 5, gold, { color2: shade(gold, -0.1), pieces: 4, seed: 9 });
        tuft(c, [168, 62], -1.7, 5, 22, 9, [maneA, maneB], { spread: 1.8 });
      } },
      { name: 'farLegs', z: 1, parent: 'body', pivot: [110, 120], draw: (c) => {
        hLeg(c, [[140, 142], [154, 160], [148, 170], [160, 176]], [20, 10, 7, 10], far, { toe: 0.1, claw: J.c, seed: 41 });
        hLeg(c, [[94, 96], [82, 76], [72, 60], [62, 48]], [15, 9, 6.5, 9], far, { toe: -2.3, claw: J.c, seed: 42 });
      } },
      { name: 'body', z: 2, pivot: [112, 140], anim: { type: 'breathe', amp: 0.025, speed: 0.5 }, draw: (c) => {
        // rampant: one line from the breast over the back to the haunch and round the belly
        body(c, [[74, 94], [86, 82], [104, 86], [122, 102], [138, 122], [148, 144], [138, 158], [122, 154], [108, 138], [94, 128], [80, 120], [70, 108]], [
          [[78, 76], [84, 100], [80, 130]],
          [[116, 88], [106, 118], [114, 150]],
        ], [
          { color: gold, paint: (cc) => { whorl(cc, 86, 104, 7, 1); } },
          { color: shade(gold, -0.06), paint: (cc) => { for (let i = 0; i < 4; i++) brush(cc, [[96 + i * 5, 104 + i * 2], [92 + i * 5, 116 + i * 2], [97 + i * 5, 128 + i * 2]], 1.4, TRACE, 'both'); furLocks(cc, [[90, 88], [112, 100]], 8, 7, { side: 1, back: 0.8, seed: 3 }); } },
          { color: shade(gold, 0.05), paint: (cc) => { whorl(cc, 132, 138, 8, 0.4); furLocks(cc, [[122, 104], [140, 126]], 8, 7, { side: 1, back: 0.8, seed: 4 }); } },
        ], { seed: 7, mattDir: [0.6, 0.7], extra: [{ region: [[82, 118], [96, 124], [110, 134], [124, 150], [112, 160], [90, 140], [76, 126]], color: '#f0d070', paint: (cc) => { for (let i = 0; i < 5; i++) line(cc, [[88 + i * 7, 126 + i * 5], [84 + i * 7, 132 + i * 5]], 0.9, TRACE_S, 1); } }] });
      } },
      { name: 'nearHind', z: 3, parent: 'body', pivot: [128, 140], draw: (c) => {
        hLeg(c, [[130, 138], [112, 154], [126, 166], [108, 174]], [24, 11, 7.5, 11], gold, { toe: Math.PI - 0.05, claw: J.c, seed: 43, side: -1 });
      } },
      { name: 'jaw', z: 4, parent: 'head', pivot: [64, 80], anim: { type: 'sway', amp: 0.03, speed: 0.6 }, react: { lunge: { rot: -0.4 }, recoil: { rot: -0.18 } }, draw: (c) => {
        pane(c, smooth([[66, 78], [52, 80], [40, 80], [38, 86], [50, 90], [66, 86]], 5), shade(gold, -0.12), { lead: 2.4, mattAmt: 0.4 });
        tongue(c, [[56, 82], [44, 82], [34, 86], [26, 84]], 5, J.tongue);
        teethRow(c, [[40, 81], [47, 80], [54, 80], [60, 80]], 2.4, false, J.tooth);
      } },
      { name: 'mane', z: 5, parent: 'head', pivot: [80, 80], draw: (c) => {
        mane(c, [[96, 108], [100, 92], [98, 74], [90, 58], [78, 50], [66, 50]], { color: maneA, color2: maneB, len: 26, w: 15, n: 9, side: 1, back: -0.25, seed: 8 });
        mane(c, [[86, 104], [78, 96], [70, 92]], { color: maneB, color2: maneA, len: 18, w: 13, n: 4, side: 1, back: 0.2, seed: 9 });
      } },
      { name: 'head', z: 6, parent: 'body', pivot: [82, 86], anim: { type: 'sway', amp: 0.03, speed: 0.4 }, react: { lunge: { rot: 0.06, dx: -8, dy: 2 }, recoil: { rot: -0.12, dx: 6 } }, draw: (c) => {
        pane(c, ellipse(78, 56, 5, 7, -0.4), shade(gold, -0.2), { lead: 2 });
        const skull = smooth([[86, 66], [80, 54], [66, 52], [54, 56], [44, 62], [38, 70], [40, 78], [54, 79], [70, 80], [84, 80]], 6);
        pane(c, skull, gold, { lead: 3, mattDir: [0.4, 1], mattAmt: 0.42, paint: (cc, b) => {
          for (let i = 0; i < 3; i++) brush(cc, [[48 + i * 5, 60 + i], [46 + i * 5, 66], [49 + i * 5, 71]], 1, TRACE);
          dot(cc, 42, 70, 2.2);
          brush(cc, [[66, 70], [72, 76], [74, 80]], 1.2, TRACE);
          for (const [x, y] of [[50, 72], [54, 74], [52, 76]]) dot(cc, x, y, 0.7, TRACE_S);
          scrape(cc, [[44, 64], [58, 56], [74, 55]], 1, 0.5);
        } });
        teethRow(c, [[42, 78], [49, 79], [56, 79], [63, 79]], 2.6, true, J.tooth);
        eyeG(c, 62, 62, 5, { color: '#3aa0e0', angle: 0.15, browTilt: -1 });
      } },
      { name: 'nearFore', z: 7, parent: 'body', pivot: [82, 106], anim: { type: 'sway', amp: 0.06, speed: 0.5, phase: 1 }, react: { lunge: { rot: 0.3 } }, draw: (c) => {
        hLeg(c, [[84, 108], [62, 100], [50, 80], [40, 64]], [19, 10, 7, 10.5], gold, { toe: -2.1, claw: J.c, seed: 44, clawLen: 12 });
      } },
    ],
  };
}

// ─────────────── Cinder Hound: courant, iron ribs over furnace glow, collar and broken chain ───────────────
export function cinder_hound(tpl) {
  const J = P(tpl.element);
  const iron = '#3d2a28', far = shade(iron, -0.35), fire = J.flame;
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [100, 112], glow: J.glow,
    parts: [
      { name: 'tail', z: 0, parent: 'body', pivot: [148, 104], anim: { type: 'sway', amp: 0.08, speed: 0.55 }, draw: (c) => {
        tail(c, [[146, 106], [166, 96], [176, 76], [166, 60], [152, 66], [158, 80], [176, 74], [186, 54]], 8, 4, iron, { pieces: 4, seed: 6 });
        flames(c, [186, 60], 22, 14, 3, fire, 3);
      } },
      { name: 'farLegs', z: 1, parent: 'body', pivot: [110, 120], anim: { type: 'sway', amp: 0.04, speed: 0.9 }, draw: (c) => {
        hLeg(c, [[78, 114], [62, 134], [50, 146], [36, 150]], [13, 8, 5.5, 8], far, { toe: Math.PI + 0.1, claw: J.b, seed: 51 });
        hLeg(c, [[146, 110], [152, 134], [166, 148], [180, 152]], [15, 8, 5.5, 8], far, { toe: 0.15, claw: J.b, seed: 52 });
      } },
      { name: 'body', z: 2, pivot: [104, 116], anim: { type: 'breathe', amp: 0.035, speed: 0.9 }, draw: (c) => {
        // an iron hound with a furnace in its ribs: the cuts between the burning pieces are heavy iron bars
        const ember = (cc) => { glow(cc, 106, 114, 26, 12, 0.45); };
        body(c, [[60, 102], [80, 92], [104, 96], [130, 92], [150, 98], [158, 112], [150, 124], [132, 126], [112, 132], [88, 130], [68, 122], [58, 110]], [
          [[84, 84], [80, 110], [84, 136]], [[97, 86], [93, 112], [97, 138]], [[110, 86], [106, 112], [110, 138]], [[123, 84], [119, 112], [123, 136]], [[136, 86], [134, 110], [138, 132]],
        ], [
          { color: iron, paint: (cc) => { whorl(cc, 72, 106, 6, 2); scrape(cc, [[66, 100], [80, 94]], 1, 0.4); } },
          { color: J.b, light: 0.8, paint: ember }, { color: J.b2, light: 0.8, paint: ember }, { color: J.b, light: 0.8, paint: ember }, { color: J.b2, light: 0.8, paint: ember },
          { color: iron, paint: (cc) => { whorl(cc, 146, 110, 7, 0.5); scrape(cc, [[140, 98], [152, 102]], 1, 0.4); } },
        ], { seed: 8, cutLead: 4, lead: 3.6 });
        flames(c, [110, 96], 20, 56, 5, fire, 4);
      } },
      { name: 'nearHind', z: 3, parent: 'body', pivot: [140, 112], anim: { type: 'sway', amp: 0.05, speed: 0.9, phase: 2 }, draw: (c) => {
        hLeg(c, [[140, 110], [160, 128], [172, 140], [188, 144]], [20, 10, 6.5, 9], iron, { toe: 0.1, claw: J.b, seed: 53 });
      } },
      { name: 'jaw', z: 4, parent: 'head', pivot: [56, 100], anim: { type: 'sway', amp: 0.05, speed: 0.7 }, react: { lunge: { rot: -0.45 }, recoil: { rot: -0.2 } }, draw: (c) => {
        pane(c, smooth([[58, 98], [40, 102], [20, 104], [16, 108], [34, 110], [56, 108]], 5), shade(iron, -0.1), { lead: 2.2, mattAmt: 0.4 });
        teethRow(c, [[20, 104], [28, 104], [36, 103], [44, 102]], 2.4, false, J.tooth);
        flames(c, [14, 104], 12, 10, 3, fire, 9);
      } },
      { name: 'head', z: 6, parent: 'body', pivot: [66, 102], anim: { type: 'sway', amp: 0.04, speed: 0.5 }, react: { lunge: { rot: 0.08, dx: -10, dy: 2 }, recoil: { rot: -0.14, dx: 6 } }, draw: (c) => {
        pane(c, poly([[60, 86], [80, 74], [74, 90]]), shade(iron, 0.1), { lead: 2.2 });
        const skull = smooth([[72, 98], [64, 86], [50, 84], [34, 90], [16, 96], [6, 100], [12, 104], [34, 103], [54, 104], [70, 106]], 6);
        pane(c, skull, iron, { lead: 3, mattAmt: 0.42, paint: (cc, b) => {
          dot(cc, 9, 99, 2); for (let i = 0; i < 2; i++) brush(cc, [[26 + i * 6, 91], [24 + i * 6, 96], [27 + i * 6, 101]], 1, '#120806');
          scrape(cc, [[14, 97], [36, 90], [56, 87]], 1.1, 0.45);
        } });
        teethRow(c, [[12, 103], [20, 103], [28, 103], [36, 103]], 2.6, true, J.tooth);
        eyeG(c, 46, 92, 5, { color: '#fff1a8', angle: 0.2, slit: true, browTilt: -1 });
        // iron collar with studs, and the broken chain
        pane(c, taper([[78, 88], [72, 102], [74, 114]], [10, 10], 4), '#c99a2a', { lead: 2.2, paint: (cc) => { for (const y of [92, 100, 108]) dot(cc, 75, y, 1.6, 'rgba(255,248,226,0.7)'); } });
        for (let i = 0; i < 4; i++) pane(c, ellipse(84 + i * 8, 116 + i * 7, 5, 3.2, 0.7 + (i % 2) * 1.2), '#6a6a72', { lead: 1.6, mattAmt: 0.3, tex: false });
      } },
      { name: 'nearFore', z: 7, parent: 'body', pivot: [74, 112], anim: { type: 'sway', amp: 0.06, speed: 0.9, phase: 1 }, react: { lunge: { rot: 0.25 } }, draw: (c) => {
        hLeg(c, [[76, 110], [52, 124], [34, 130], [20, 128]], [17, 9, 6.5, 9], iron, { toe: Math.PI + 0.1, claw: J.b, seed: 54 });
      } },
    ],
  };
}

// ─────────────── The Antlered: a white hart salient, crown of thorns at its throat, no shadow ───────────────
export function antlered(tpl) {
  const J = P(tpl.element);
  const white = '#e4e2cc', far = shade(white, -0.3), horn = '#9a6a2c', hoof = '#3a2a1c';
  const antler = (c, base, s) => {
    const beam = [base, [base[0] + 12 * s, base[1] - 16], [base[0] + 28 * s, base[1] - 28], [base[0] + 50 * s, base[1] - 34]];
    pane(c, taper(beam, [7, 3], 6), horn, { lead: 2, mattAmt: 0.4 });
    for (const [t, len, ang] of [[0.25, 16, -1.9], [0.5, 19, -1.6], [0.72, 18, -1.3], [0.9, 14, -0.8]]) {
      const i = Math.floor(t * 3), f = t * 3 - i, a = beam[i], b = beam[i + 1];
      const p = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
      const A = s > 0 ? ang : Math.PI - ang;
      const tip = [p[0] + Math.cos(A) * len, p[1] + Math.sin(A) * len];
      pane(c, taper([p, [(p[0] + tip[0]) / 2 + 2 * s, (p[1] + tip[1]) / 2], tip], [5, 1.4], 5), horn, { lead: 1.8, mattAmt: 0.3, tex: false });
      thorns(c, [p, tip], 2.4, '#5a3a1a', 3, 1);
    }
  };
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [104, 112], glow: J.glow,
    parts: [
      { name: 'tail', z: 0, parent: 'body', pivot: [152, 108], anim: { type: 'sway', amp: 0.12, speed: 0.7 }, draw: (c) => { tuft(c, [152, 108], -0.4, 3, 16, 8, [white, shade(white, -0.1)], { spread: 0.9 }); } },
      { name: 'farLegs', z: 1, parent: 'body', pivot: [110, 120], draw: (c) => {
        hLeg(c, [[148, 124], [160, 144], [152, 160], [160, 172]], [14, 7, 4.5, 6], far, { toe: 0.4, claw: hoof, claws: 2, clawLen: 6, seed: 61 });
        hLeg(c, [[88, 112], [70, 114], [64, 98], [56, 90]], [12, 7, 4.5, 6], far, { toe: -2.2, claw: hoof, claws: 2, clawLen: 6, seed: 62 });
      } },
      { name: 'body', z: 2, pivot: [118, 130], anim: { type: 'breathe', amp: 0.025, speed: 0.5 }, react: { lunge: { rot: 0.04 }, recoil: { rot: -0.04 } }, draw: (c) => {
        // salient: the neck rises in one line out of the shoulders; cut at the neck, shoulder, ribs and haunch
        const dapple = (cc, pts) => { for (const [x, y] of pts) { smudge(cc, x, y, 3.6, 2.6, 0.28); dot(cc, x - 0.6, y - 0.6, 0.8, 'rgba(255,250,236,0.6)'); } };
        body(c, [[80, 50], [90, 66], [98, 84], [122, 92], [146, 102], [158, 118], [152, 134], [130, 134], [106, 126], [88, 120], [76, 104], [68, 84], [64, 62], [68, 50]], [
          [[100, 56], [88, 96], [92, 128]],
          [[116, 86], [110, 110], [114, 132]],
          [[138, 92], [130, 114], [136, 138]],
        ], [
          { color: white, paint: (cc) => { furLocks(cc, [[66, 60], [70, 82], [78, 102]], 9, 7, { side: -1, back: 0.2, seed: 6 }); scrape(cc, [[82, 56], [92, 80]], 1.2, 0.5); } },
          { color: shade(white, -0.05), paint: (cc) => { whorl(cc, 102, 104, 6, 1.5); dapple(cc, [[98, 92], [106, 116]]); } },
          { color: white, paint: (cc) => { for (let i = 0; i < 4; i++) brush(cc, [[118 + i * 5, 100], [115 + i * 5, 112], [118 + i * 5, 124]], 1.2, TRACE, 'both'); dapple(cc, [[122, 98], [132, 106]]); } },
          { color: shade(white, -0.06), paint: (cc) => { whorl(cc, 146, 116, 7, 0.4); dapple(cc, [[142, 104], [150, 126]]); } },
        ], { seed: 11, mattDir: [0.4, 1], extra: [{ region: [[72, 92], [84, 96], [94, 116], [86, 122], [74, 110]], color: '#f4f0dc' }] });
        // the crown of thorns he wears at the throat
        pane(c, taper([[64, 80], [76, 86], [88, 84]], [8, 8], 4), '#d7a520', { lead: 2.2, cuts: 0, paint: (cc) => { for (const x of [68, 76, 84]) dot(cc, x, 84, 1.4, J.e); } });
        thorns(c, [[64, 78], [76, 84], [88, 82]], 3.2, '#d7a520', 2, -1);
      } },
      { name: 'nearHind', z: 3, parent: 'body', pivot: [146, 122], draw: (c) => {
        hLeg(c, [[144, 118], [126, 146], [142, 160], [130, 172]], [20, 8, 5, 6.5], white, { toe: Math.PI - 0.6, claw: hoof, claws: 2, clawLen: 6, seed: 63, side: -1 });
      } },
      { name: 'head', z: 5, parent: 'body', pivot: [72, 56], anim: { type: 'sway', amp: 0.04, speed: 0.4 }, react: { lunge: { rot: 0.2, dx: -6, dy: 4 }, recoil: { rot: -0.15 } }, draw: (c) => {
        antler(c, [66, 44], 1); antler(c, [72, 42], -0.6);
        pane(c, poly([[74, 48], [90, 40], [82, 54]]), white, { lead: 2 });
        const skull = smooth([[78, 52], [66, 42], [54, 46], [40, 58], [32, 68], [38, 72], [52, 68], [68, 64]], 6);
        pane(c, skull, white, { lead: 3, mattDir: [0.3, 1], mattAmt: 0.4, paint: (cc) => { dot(cc, 35, 68, 1.8); brush(cc, [[40, 70], [50, 67], [58, 66]], 1, TRACE); scrape(cc, [[40, 60], [56, 48]], 1, 0.5); } });
        eyeG(c, 56, 52, 4.4, { color: '#d02020', angle: 0.5, browTilt: -0.7 });
      } },
      { name: 'nearFore', z: 7, parent: 'body', pivot: [92, 112], anim: { type: 'sway', amp: 0.06, speed: 0.5, phase: 1 }, react: { lunge: { rot: 0.3 } }, draw: (c) => {
        hLeg(c, [[94, 112], [72, 124], [62, 108], [52, 100]], [15, 7.5, 4.8, 6.5], white, { toe: -2.4, claw: hoof, claws: 2, clawLen: 6, seed: 64 });
      } },
    ],
  };
}

// ─────────────── Sunspire Griffin: segreant — rearing, wings raised, beak open, talons forward ───────────────
export function griffin(tpl) {
  const J = P(tpl.element);
  const gold = '#d6a01e', white = '#eee6cc', far = shade(gold, -0.3), blue = '#1f4fb0';
  return {
    frame: frameFor(tpl, { kind: 'foil' }), ground: 200, core: [104, 108], glow: J.glow,
    parts: [
      { name: 'wingFar', z: 0, parent: 'body', pivot: [112, 92], anim: { type: 'flap', amp: 0.08, speed: 0.4 }, draw: (c) => {
        heraldicWing(c, [114, 92], [136, 46], [166, 22], { back: 0.25, spread: 0.9, len: [26, 52], primary: shade(white, -0.35), covert: shade('#a5121e', -0.3), n: 8, w: 14, rows: 1, seed: 5 });
      } },
      { name: 'tail', z: 1, parent: 'body', pivot: [136, 142], anim: { type: 'sway', amp: 0.06, speed: 0.4 }, draw: (c) => {
        tail(c, [[134, 144], [152, 140], [166, 124], [162, 104], [150, 98], [148, 112], [160, 112], [170, 90], [168, 74]], 9, 4.5, gold, { pieces: 4, seed: 12 });
        tuft(c, [168, 74], -1.7, 5, 18, 8, ['#a5620c', '#c27a10'], { spread: 1.7 });
      } },
      { name: 'farLegs', z: 2, parent: 'body', pivot: [110, 120], draw: (c) => {
        hLeg(c, [[132, 146], [146, 160], [140, 170], [154, 176]], [18, 9, 6.5, 10], far, { toe: 0.1, claw: J.c, seed: 71 });
        hLeg(c, [[90, 98], [72, 88], [62, 74], [52, 64]], [11, 7.5, 5.5, 8], shade(white, -0.3), { toe: -2.4, claw: J.c, claws: 4, seed: 72 });
      } },
      { name: 'body', z: 3, pivot: [112, 140], anim: { type: 'breathe', amp: 0.025, speed: 0.5 }, draw: (c) => {
        // one body: an eagle's breast flowing into a lion's ribs and haunch, cut where feather becomes fur
        body(c, [[78, 92], [94, 78], [112, 86], [126, 106], [140, 126], [146, 148], [128, 160], [110, 144], [98, 128], [82, 114]], [
          [[106, 74], [102, 104], [96, 130]],
          [[126, 96], [116, 124], [122, 154]],
        ], [
          { color: white, paint: (cc, b) => plumage(cc, b, 11, Math.PI / 2 + 0.3, { w: 1.2 }) },
          { color: gold, paint: (cc) => { for (let i = 0; i < 4; i++) brush(cc, [[108 + i * 4, 106 + i * 3], [104 + i * 4, 118 + i * 3], [109 + i * 4, 130 + i * 3]], 1.3, TRACE, 'both'); } },
          { color: shade(gold, 0.06), paint: (cc) => { whorl(cc, 134, 140, 8, 0.4); furLocks(cc, [[126, 110], [140, 130]], 8, 7, { side: 1, back: 0.8, seed: 9 }); } },
        ], { seed: 13, mattDir: [0.7, 0.7] });
      } },
      { name: 'nearHind', z: 4, parent: 'body', pivot: [124, 140], draw: (c) => {
        hLeg(c, [[124, 136], [104, 154], [116, 166], [98, 174]], [24, 11, 7.5, 11], gold, { toe: Math.PI - 0.05, claw: J.c, seed: 73, side: -1 });
      } },
      { name: 'wingNear', z: 5, parent: 'body', pivot: [104, 88], anim: { type: 'flap', amp: 0.1, speed: 0.4, phase: 0.3 }, react: { lunge: { rot: -0.15 }, recoil: { rot: 0.2 } }, draw: (c) => {
        heraldicWing(c, [104, 88], [124, 38], [154, 10], { back: 0.35, spread: 1.0, len: [30, 62], primary: white, primary2: shade(white, -0.1), covert: '#a5121e', covert2: gold, arm: gold, n: 10, w: 16, rows: 2, seed: 7, scaleSize: 10 });
      } },
      { name: 'neck', z: 6, parent: 'body', pivot: [90, 92], anim: { type: 'sway', amp: 0.03, speed: 0.45 }, react: { lunge: { rot: 0.14, dx: -8 }, recoil: { rot: -0.14 } }, draw: (c) => {
        pane(c, smooth([[96, 88], [86, 70], [76, 58], [62, 62], [64, 80], [74, 98], [90, 100]], 6), white, { lead: 2.8, mattDir: [1, 0.2], mattAmt: 0.34, paint: (cc, b) => plumage(cc, b, 11, Math.PI / 2 + 0.6) });
      } },
      { name: 'head', z: 7, parent: 'neck', pivot: [70, 58], anim: { type: 'sway', amp: 0.04, speed: 0.4 }, react: { lunge: { rot: 0.12, dx: -4 } }, draw: (c) => {
        // tufted ears
        pane(c, poly([[74, 48], [86, 30], [80, 52]]), white, { lead: 2 });
        const skull = smooth([[80, 54], [74, 42], [62, 40], [52, 46], [48, 56], [56, 64], [70, 66]], 6);
        pane(c, skull, white, { lead: 3, mattDir: [0.3, 1], mattAmt: 0.38, paint: (cc, b) => { plumage(cc, b, 6, Math.PI / 2 + 0.8); scrape(cc, [[54, 48], [68, 42]], 1, 0.5); } });
        // the hooked beak, open
        pane(c, smooth([[54, 46], [42, 46], [30, 52], [26, 62], [34, 58], [46, 56], [56, 56]], 5), '#e2a21a', { lead: 2.6, mattAmt: 0.35, paint: (cc) => { brush(cc, [[50, 52], [38, 52], [30, 58]], 1, TRACE); dot(cc, 46, 50, 1.2); } });
        eyeG(c, 62, 50, 4.6, { color: '#f2c230', round: true, pupilR: 0.42 });
        brush(c, [[54, 44], [62, 42], [70, 46]], 2.4, TRACE, 'both');
      } },
      { name: 'jaw', z: 6.5, parent: 'head', pivot: [54, 60], anim: { type: 'sway', amp: 0.04, speed: 0.6 }, react: { lunge: { rot: -0.35 } }, draw: (c) => {
        pane(c, smooth([[56, 58], [44, 60], [34, 64], [44, 66], [56, 64]], 4), '#c88a12', { lead: 2.2 });
        tongue(c, [[48, 62], [38, 64], [30, 68]], 3.4, J.tongue);
      } },
      { name: 'nearFore', z: 8, parent: 'body', pivot: [88, 100], anim: { type: 'sway', amp: 0.06, speed: 0.5, phase: 1 }, react: { lunge: { rot: 0.3 } }, draw: (c) => {
        hLeg(c, [[90, 104], [68, 100], [56, 84], [46, 72]], [15, 9, 6, 9], white, { toe: -2.2, claw: J.c, claws: 4, clawLen: 11, seed: 74, paint: (cc, at) => { for (let i = 0; i < 6; i++) { const p = at(0.4 + i * 0.08); line(cc, [[p[0] - 3, p[1] - 1], [p[0] + 3, p[1] + 1]], 0.8, TRACE, 1); } } });
      } },
    ],
  };
}
