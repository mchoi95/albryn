// Serpents and dragons: Ignavar, Vharos, the abbey lamprey, the salamander, the eclipse wyrmling.
import { frameFor, P, chain, leg, mane, leaf, furStrokes, batWing, heraldicWing, pane, taper, smooth, poly, ellipse, brush, line, scrape, dot, smudge, glow, scales, plumage, hatch, TRACE, TRACE_S, shade, mix, makeRng, spline, resample, tangentAt, TAU } from './build.js';
import { eyeG, fangs, tongue, talons, flames, pearls, cut, tube } from './kit.js';
import { body, hLeg, tail, teethRow } from './beastkit.js';

const spikes = (c, pts, side, size, color, every = 2, from = 1) => {
  const q = spline(pts, 6);
  for (let i = from; i < q.length - 1; i += every) {
    const [tx, ty] = tangentAt(q, i), nx = -ty * side, ny = tx * side, p = q[i];
    const s = size * (1 - (i / q.length) * 0.5);
    pane(c, poly([[p[0] - tx * s * 0.6, p[1] - ty * s * 0.6], [p[0] + nx * s * 1.7 + tx * s * 0.6, p[1] + ny * s * 1.7 + ty * s * 0.6], [p[0] + tx * s * 0.7, p[1] + ty * s * 0.7]]), color, { lead: 1.6, mattAmt: 0.25, tex: false });
  }
};
const links = (c, from, to, n, color = '#5c5c66') => {
  for (let i = 0; i < n; i++) {
    const t = i / (n - 1), x = from[0] + (to[0] - from[0]) * t, y = from[1] + (to[1] - from[1]) * t + Math.sin(t * Math.PI) * 10;
    pane(c, ellipse(x, y, 5.5, 3.4, Math.atan2(to[1] - from[1], to[0] - from[0]) + (i % 2 ? Math.PI / 2 : 0)), color, { lead: 1.6, mattAmt: 0.3, tex: false, paint: (cc) => scrape(cc, [[x - 3, y - 1], [x + 1, y - 2]], 0.7, 0.5) });
  }
};
// a dragon's head in profile facing left: skull with brow horns, upper jaw and teeth.
function dragonSkull(c, o) {
  const { x, y, s = 1, color, horn, eye, tooth } = o;
  const T = (px, py) => [x + px * s, y + py * s];
  // horns sweeping back
  pane(c, taper([T(18, -10), T(34, -24), T(52, -30), T(66, -28)], [9 * s, 1.5], 6), horn, { lead: 2, mattAmt: 0.35 });
  pane(c, taper([T(10, -8), T(20, -26), T(34, -40), T(44, -54)], [7 * s, 1.2], 6), shade(horn, -0.15), { lead: 1.8, mattAmt: 0.35 });
  const skull = smooth([T(26, 4), T(22, -8), T(8, -14), T(-10, -12), T(-26, -6), T(-44, 0), T(-52, 6), T(-46, 10), T(-24, 10), T(0, 12), T(20, 14)], 6);
  pane(c, skull, color, { lead: 3, mattDir: [0.3, 1], mattAmt: 0.42, paint: (cc, b) => {
    scales(cc, b, 6 * s, 0.1, { mattA: 0.2 });
    for (let i = 0; i < 3; i++) brush(cc, [T(-30 + i * 7, -5), T(-32 + i * 7, 1), T(-29 + i * 7, 7)], 1.1 * s, TRACE);
    dot(cc, ...T(-46, 4), 2 * s);
    brush(cc, [T(-6, -10), T(6, -13), T(16, -10)], 2.2 * s, TRACE);
    scrape(cc, [T(-44, 2), T(-20, -6), T(4, -11)], 1.1, 0.5);
  } });
  // jagged crest of the brow
  for (let i = 0; i < 4; i++) pane(c, poly([T(-12 + i * 8, -11), T(-8 + i * 8, -20 - (i % 2) * 4), T(-4 + i * 8, -11)]), horn, { lead: 1.5, tex: false });
  fangs(c, [T(-44, 9), T(-36, 10), T(-28, 10), T(-20, 11), T(-12, 11), T(-4, 12)], 5 * s, true, tooth);
  eyeG(c, ...T(0, -4), 5.4 * s, { color: eye, angle: 0.2, slit: true, browTilt: -1 });
}
function dragonJaw(c, o) {
  const { x, y, s = 1, color, tooth, tongueC } = o;
  const T = (px, py) => [x + px * s, y + py * s];
  pane(c, smooth([T(22, 12), T(0, 14), T(-26, 14), T(-44, 16), T(-38, 24), T(-12, 24), T(14, 22)], 5), color, { lead: 2.6, mattAmt: 0.42, paint: (cc, b) => scales(cc, b, 5 * s, 0.1, { mattA: 0.15 }) });
  tongue(c, [T(6, 17), T(-16, 18), T(-34, 22), T(-48, 30)], 5 * s, tongueC);
  fangs(c, [T(-38, 16), T(-30, 15), T(-22, 15), T(-14, 15), T(-6, 15)], 4.4 * s, false, tooth);
}

// ─────────────── IGNAVAR, the Forge-Drake: rearing, wings burst the window, fire, the broken chain ───────────────
export function ignavar(tpl) {
  const J = P(tpl.element);
  const ruby = '#a0121c', rubyD = shade(ruby, -0.32), belly = '#d8901a', mem = '#c4471a', mem2 = '#e0861e', horn = '#e8d6a8', iron = '#55555e';
  const F = frameFor(tpl, { r: 90, cy: 104, kind: 'round', gaps: [[-2.62, -1.78], [-1.32, -0.42], [0.12, 0.62]], groundY: 172 });
  return {
    frame: F, ground: 206, core: [104, 104], glow: J.glow, boss: true, bodyScale: 1.3, bodyOrigin: [104, 120],
    parts: [
      { name: 'wingFar', z: 0, parent: 'body', pivot: [120, 84], anim: { type: 'flap', amp: 0.07, speed: 0.32 }, react: { lunge: { rot: -0.12 }, recoil: { rot: 0.12 } }, draw: (c) => {
        batWing(c, [120, 84], [176, 22], [[246, -6], [258, 46], [238, 96], [196, 116]], { membrane: shade(mem, -0.3), membrane2: shade(mem2, -0.32), bone: rubyD, armW: 13, root: [146, 112] });
      } },
      ...chain('tail', [[154, 150], [184, 160], [206, 144], [200, 118], [178, 114], [172, 134], [190, 154], [220, 168], [248, 160], [266, 136]], [24, 7], 5, {
        z: 1, parent: 'body', color: ruby, color2: shade(ruby, -0.08), scale: 6, anim: { amp: 0.05, speed: 0.35, lag: 0.8 },
        tip: (c, q) => { const e = q[q.length - 1], d = tangentAt(q, q.length - 1); const A = Math.atan2(d[1], d[0]); const T = (u, v) => [e[0] + Math.cos(A) * u - Math.sin(A) * v, e[1] + Math.sin(A) * u + Math.cos(A) * v]; pane(c, poly([T(-4, 0), T(6, -12), T(26, 0), T(6, 12)]), belly, { lead: 2.2 }); },
      }),
      { name: 'farLegs', z: 2, parent: 'body', pivot: [120, 130], draw: (c) => {
        leg(c, [[150, 150], [166, 166], [158, 174], [174, 180]], [22, 12, 9], { color: rubyD, claw: horn });
        leg(c, [[96, 100], [74, 86], [62, 70], [52, 58]], [16, 10, 8], { color: rubyD, claw: horn, clawAngle: -2.3, claws: 4 });
      } },
      { name: 'body', z: 3, pivot: [124, 140], anim: { type: 'breathe', amp: 0.03, speed: 0.42 }, draw: (c) => {
        const torso = smooth([[78, 96], [96, 80], [124, 86], [148, 108], [162, 140], [150, 160], [124, 158], [104, 136], [84, 118]], 7);
        pane(c, torso, ruby, { lead: 3.4, mattDir: [0.7, 0.7], mattAmt: 0.46, paint: (cc, b) => { scales(cc, b, 7, 0.9, { mattA: 0.24, dot: true }); scrape(cc, [[94, 88], [124, 92], [146, 116]], 1.1, 0.5); } });
        // belly scutes: bars of amber glass
        const bq = resample(spline([[84, 106], [100, 126], [118, 146], [140, 158]], 8), 7);
        for (let i = 0; i < bq.length - 1; i++) { const a = bq[i], b2 = bq[i + 1]; pane(c, poly([[a[0] - 7, a[1] + 4], [a[0] + 7, a[1] - 6], [b2[0] + 7, b2[1] - 6], [b2[0] - 7, b2[1] + 4]]), belly, { lead: 2, mattAmt: 0.3, paint: (cc, bb) => scrape(cc, [[bb.x + 2, bb.y + 3], [bb.x + bb.w - 2, bb.y + 2]], 0.8, 0.4) }); }
        spikes(c, [[96, 80], [124, 84], [148, 104], [162, 136]], -1, 6, horn, 2);
      } },
      { name: 'nearHind', z: 4, parent: 'body', pivot: [140, 146], draw: (c) => {
        leg(c, [[136, 138], [116, 162], [128, 174], [110, 182]], [36, 14, 11], { color: ruby, claw: horn, bulge: -5, clawLen: 11, paint: (cc, b) => scales(cc, b, 6, 1.2, { mattA: 0.2 }) });
      } },
      ...chain('neck', [[92, 92], [80, 70], [84, 48], [74, 28], [58, 16]], [28, 18], 4, {
        z: 5, parent: 'body', color: ruby, scale: 6, anim: { amp: 0.035, speed: 0.4, lag: 0.6 },
        react: (k) => ({ lunge: { rot: 0.05 + k * 0.02, dx: -3 }, recoil: { rot: -0.05 } }),
        paint: (cc, b) => brush(cc, [[b.x + b.w * 0.3, b.y + b.h], [b.x + b.w * 0.2, b.y]], 1, TRACE_S),
      }),
      { name: 'jaw', z: 6, parent: 'head', pivot: [62, 28], anim: { type: 'sway', amp: 0.04, speed: 0.5 }, react: { lunge: { rot: -0.5 }, recoil: { rot: -0.2 } }, draw: (c) => dragonJaw(c, { x: 50, y: 14, s: 1.05, color: rubyD, tooth: J.tooth, tongueC: J.tongue }) },
      { name: 'head', z: 7, parent: 'neck3', pivot: [62, 18], anim: { type: 'sway', amp: 0.04, speed: 0.4 }, react: { lunge: { rot: 0.1, dx: -8, dy: 6 }, recoil: { rot: -0.16, dx: 8 } }, draw: (c) => {
        dragonSkull(c, { x: 50, y: 14, s: 1.05, color: ruby, horn, eye: J.eye, tooth: J.tooth });
        // smoke curling from the nostril
        for (let i = 0; i < 3; i++) pane(c, ellipse(-8 - i * 7, -2 - i * 9, 4 + i * 1.5, 3 + i, 0), '#7a7076', { lead: 1.4, mattAmt: 0.2, tex: false });
      } },
      { name: 'breath', z: 8, parent: 'head', pivot: [0, 30], anim: { type: 'flicker', amp: 0.18, speed: 1.3 }, react: { lunge: { s: 1.4, dx: -10, dy: 10 } }, draw: (c) => {
        flames(c, [-6, 40], 30, 26, 4, J.flame, 13);
      } },
      { name: 'nearFore', z: 9, parent: 'body', pivot: [94, 108], anim: { type: 'sway', amp: 0.06, speed: 0.5, phase: 1 }, react: { lunge: { rot: 0.35 }, recoil: { rot: -0.2 } }, draw: (c) => {
        leg(c, [[96, 112], [68, 120], [52, 104], [40, 92]], [24, 12, 10], { color: ruby, claw: horn, clawAngle: -2.6, claws: 4, clawLen: 12, paint: (cc, b) => scales(cc, b, 6, 2.8, { mattA: 0.2 }) });
      } },
      { name: 'chain', z: 10, parent: 'neck0', pivot: [86, 96], anim: { type: 'sway', amp: 0.1, speed: 0.6 }, react: { recoil: { rot: 0.3 } }, draw: (c) => {
        pane(c, taper([[72, 90], [88, 96], [104, 90]], [10, 10], 4), '#3c3c44', { lead: 2.2, paint: (cc) => { for (const x of [78, 88, 98]) dot(cc, x, 93, 1.6, 'rgba(255,248,226,0.6)'); } });
        links(c, [86, 100], [62, 160], 7, iron);
        // the broken last link, sprung open
        pane(c, taper([[58, 162], [54, 170], [60, 176]], [3.4, 3.4], 4), iron, { lead: 1.4, tex: false });
      } },
    ],
  };
}

// ─────────────── Abbey Lamprey: rising from the flooded cloister, a mouth of rings of teeth ───────────────
export function lamprey(tpl) {
  const J = P(tpl.element);
  const blue = '#1f5a8e', dark = shade(blue, -0.3), bell = '#c7d8c4';
  return {
    frame: frameFor(tpl, { kind: 'round', frame: { ground: '#1d5a74', ground2: '#2a7088' } }), ground: 200, core: [96, 92], glow: J.glow,
    parts: [
      { name: 'water', z: 0, pivot: [100, 170], anim: { type: 'bob', amp: 1.2, speed: 0.4 }, draw: (c) => {
        for (let i = 0; i < 5; i++) { const x = 30 + i * 34; pane(c, smooth([[x - 18, 176], [x - 8, 166], [x + 4, 164], [x + 16, 172], [x + 18, 178]], 4), i % 2 ? '#2a7aa8' : '#3a90b8', { lead: 2, mattAmt: 0.25, paint: (cc) => { line(cc, [[x - 10, 170], [x, 166], [x + 10, 170]], 0.8, 'rgba(255,248,226,0.5)'); } }); }
      } },
      ...chain('body', [[150, 178], [162, 156], [150, 132], [116, 130], [96, 116], [104, 92], [116, 74], [104, 54]], (t) => 22 + Math.sin(t * Math.PI) * 10, 5, {
        z: 1, color: blue, color2: shade(blue, 0.08), scale: 7, anim: { amp: 0.045, speed: 0.4, lag: 0.7 }, ampGrow: 0.1,
        react: (k) => ({ lunge: { rot: k > 2 ? 0.1 : 0, dy: k > 2 ? 4 : 0 }, recoil: { rot: k > 2 ? -0.12 : 0 } }),
        paint: (cc, b, k, seg) => {
          // a row of seven gill-holes
          if (k === 3) for (let i = 0; i < 5; i++) { const p = seg[Math.floor(seg.length * (0.15 + i * 0.16))]; if (!p) continue; cc.fillStyle = '#0a1428'; cc.beginPath(); cc.ellipse(p[0] + 7, p[1], 2.4, 2, 0, 0, TAU); cc.fill(); dot(cc, p[0] + 6.4, p[1] - 0.6, 0.6, 'rgba(255,248,226,0.6)'); }
        },
        first: (c, q) => spikes(c, [[160, 158], [150, 134], [118, 132], [98, 116], [106, 92]], 1, 5, '#56a8c8', 2),
      }),
      { name: 'head', z: 6, parent: 'body4', pivot: [104, 60], anim: { type: 'sway', amp: 0.05, speed: 0.45 }, react: { lunge: { rot: 0.08, dx: -6, dy: 12, s: 0.2 }, recoil: { rot: -0.15, dy: -6 } }, draw: (c) => {
        // the round sucking mouth, ringed with teeth, staring at you
        pane(c, ellipse(100, 44, 34, 31), dark, { lead: 3.2, mattAmt: 0.3, paint: (cc, b) => scales(cc, b, 6, Math.PI / 2, { mattA: 0.15 }) });
        pane(c, ellipse(100, 45, 25, 23), '#4a0a18', { lead: 2.6, mattAmt: 0.1, paint: (cc) => { for (let r = 22; r > 4; r -= 4) { cc.strokeStyle = 'rgba(20,4,8,0.6)'; cc.lineWidth = 1; cc.beginPath(); cc.ellipse(100, 45, r, r * 0.92, 0, 0, TAU); cc.stroke(); } } });
        for (let ring = 0; ring < 3; ring++) {
          const r = 21 - ring * 6.5, n = 15 - ring * 3;
          for (let i = 0; i < n; i++) {
            const a = (i / n) * TAU + ring * 0.33, x = 100 + Math.cos(a) * r, y = 45 + Math.sin(a) * r * 0.92;
            pane(c, poly([[x + Math.cos(a + 1.6) * 2.6, y + Math.sin(a + 1.6) * 2.6], [x - Math.cos(a) * 6.5, y - Math.sin(a) * 6.5], [x + Math.cos(a - 1.6) * 2.6, y + Math.sin(a - 1.6) * 2.6]]), J.tooth, { lead: 0.9, tex: false, contour: 0, mattAmt: 0.2 });
          }
        }
        pane(c, ellipse(100, 45, 4.4, 4.4), '#0a0204', { lead: 1.2, tex: false });
        eyeG(c, 72, 26, 5, { color: '#d0ff8c', round: true, pupilR: 0.3 });
        eyeG(c, 128, 26, 5, { color: '#d0ff8c', round: true, pupilR: 0.3 });
      } },
    ],
  };
}

// ─────────────── Salamander: the beast that lives in fire, spotted, tail looped, flames beneath ───────────────
export function salamander(tpl) {
  const J = P(tpl.element);
  const amber = '#d58a12', far = shade(amber, -0.32), spot = '#20140c';
  const spots = (cc, b, n, seed) => { const r = makeRng(seed); for (let i = 0; i < n; i++) { const x = b.x + r() * b.w, y = b.y + r() * b.h; cc.fillStyle = spot; cc.beginPath(); cc.ellipse(x, y, 2.6 + r() * 1.6, 2 + r(), r() * 3, 0, TAU); cc.fill(); dot(cc, x - 0.8, y - 0.8, 0.6, 'rgba(255,248,226,0.4)'); } };
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [96, 128], glow: J.glow,
    parts: [
      { name: 'fire', z: 0, pivot: [100, 170], anim: { type: 'flicker', amp: 0.12, speed: 1.1 }, draw: (c) => { flames(c, [100, 174], 40, 150, 9, J.flame, 2); } },
      { name: 'tail', z: 1, parent: 'body', pivot: [136, 138], anim: { type: 'sway', amp: 0.06, speed: 0.5 }, draw: (c) => {
        tail(c, [[134, 138], [160, 142], [176, 126], [170, 104], [150, 100], [146, 118], [162, 130], [184, 120], [192, 98]], 15, 4, amber, { color2: shade(amber, -0.08), pieces: 5, seed: 10, scale: (cc, b, k) => spots(cc, b, 4, 10 + k) });
      } },
      { name: 'farLegs', z: 2, parent: 'body', pivot: [100, 140], anim: { type: 'sway', amp: 0.05, speed: 0.6 }, draw: (c) => {
        hLeg(c, [[78, 136], [64, 150], [56, 160], [44, 164]], [12, 8, 6, 8], far, { toe: Math.PI, claw: '#2a1a10', claws: 4, seed: 81 });
        hLeg(c, [[128, 138], [138, 152], [134, 162], [146, 166]], [13, 8, 6, 8], far, { toe: 0.1, claw: '#2a1a10', claws: 4, seed: 82 });
      } },
      { name: 'body', z: 3, pivot: [100, 140], anim: { type: 'breathe', amp: 0.03, speed: 0.6 }, draw: (c) => {
        // one low body cut across like a lizard's bands, black-spotted, scaled, with a crest of flame
        body(c, [[58, 132], [78, 120], [104, 117], [130, 121], [146, 130], [140, 144], [120, 150], [96, 152], [72, 146]], [
          [[84, 112], [82, 134], [86, 158]], [[106, 110], [104, 134], [108, 158]], [[126, 114], [124, 134], [128, 156]],
        ], [
          { color: amber, paint: (cc, b) => { spots(cc, b, 5, 3); scales(cc, b, 5, 0, { mattA: 0.12, scrape: false }); } },
          { color: shade(amber, 0.06), paint: (cc, b) => { spots(cc, b, 5, 4); scales(cc, b, 5, 0, { mattA: 0.12, scrape: false }); } },
          { color: amber, paint: (cc, b) => { spots(cc, b, 5, 5); scales(cc, b, 5, 0, { mattA: 0.12, scrape: false }); } },
          { color: shade(amber, -0.06), paint: (cc, b) => { spots(cc, b, 4, 6); scales(cc, b, 5, 0, { mattA: 0.12, scrape: false }); } },
        ], { seed: 14, mattDir: [0.2, 1], extra: [{ region: [[66, 140], [100, 146], [138, 140], [130, 152], [96, 156], [70, 150]], color: '#f0c040' }] });
        for (let i = 0; i < 6; i++) { const x = 78 + i * 11, y = 119 - Math.sin(i / 5 * Math.PI) * 2; pane(c, smooth([[x - 5, y + 3], [x - 2, y - 10 - (i % 2) * 6], [x + 5, y + 3]], 3), i % 2 ? J.flame[1] : J.flame[2], { lead: 1.6, cuts: 0, tex: false }); }
      } },
      { name: 'nearLegs', z: 4, parent: 'body', pivot: [100, 140], anim: { type: 'sway', amp: 0.05, speed: 0.6, phase: Math.PI }, draw: (c) => {
        hLeg(c, [[72, 138], [54, 152], [46, 162], [32, 166]], [15, 9, 6.5, 9], amber, { toe: Math.PI, claw: '#2a1a10', claws: 4, seed: 83 });
        hLeg(c, [[122, 140], [130, 156], [122, 164], [134, 168]], [16, 9, 6.5, 9], amber, { toe: 0.1, claw: '#2a1a10', claws: 4, seed: 84 });
      } },
      { name: 'head', z: 5, parent: 'body', pivot: [64, 132], anim: { type: 'sway', amp: 0.05, speed: 0.5 }, react: { lunge: { rot: 0.1, dx: -8 }, recoil: { rot: -0.16, dx: 6 } }, draw: (c) => {
        const skull = smooth([[66, 124], [52, 116], [36, 116], [20, 122], [12, 130], [20, 136], [40, 138], [62, 140]], 6);
        pane(c, skull, amber, { lead: 3, mattAmt: 0.4, paint: (cc, b) => { spots(cc, b, 4, 9); brush(cc, [[14, 131], [32, 134], [50, 134]], 1.4, TRACE); dot(cc, 16, 126, 1.6); scrape(cc, [[22, 120], [44, 116]], 1, 0.5); } });
        eyeG(c, 38, 124, 5, { color: '#fff1a8', angle: 0.1, slit: true, browTilt: -0.8 });
        tongue(c, [[16, 134], [6, 136], [-2, 140]], 3, J.tongue);
        teethRow(c, [[16, 132], [26, 133], [36, 134], [46, 134]], 1.8, true, J.tooth);
      } },
    ],
  };
}

// ─────────────── Eclipse Wyrmling: an amphisbaena — a serpent with a head at either end ───────────────
export function eclipse_wyrmling(tpl) {
  const J = P(tpl.element);
  const black = '#2a1e30', gold = '#d6a01e', wing = '#5a1a4a', wing2 = '#7a2a3a';
  const headAt = (c, x, y, dir) => {
    const T = (px, py) => [x + px * dir, y + py];
    pane(c, smooth([T(14, 6), T(10, -8), T(-4, -12), T(-20, -8), T(-30, 0), T(-24, 6), T(-6, 8)], 5), black, { lead: 2.8, mattAmt: 0.35, paint: (cc, b) => { scales(cc, b, 5, dir > 0 ? 0 : Math.PI, { col: 'rgba(214,160,30,0.7)', mattA: 0.1 }); dot(cc, ...T(-26, 0), 1.4, gold); } });
    fangs(c, [T(-26, 5), T(-19, 6), T(-12, 7)], 3.6, true, J.tooth);
    eyeG(c, ...T(-6, -4), 4.2, { color: '#ffb347', angle: dir > 0 ? 0.15 : -0.15, slit: true, browTilt: -1 });
    pane(c, poly([T(2, -10), T(10, -26), T(8, -8)]), gold, { lead: 1.6, tex: false });
    tongue(c, [T(-28, 4), T(-38, 8), T(-44, 6)], 2.6, J.tongue);
  };
  return {
    frame: frameFor(tpl, { kind: 'round', frame: { bg: '#2a1636', bg2: '#1c0e26', band: '#d6a01e', band2: '#9c6e10', diaper: 'stars' } }), ground: 200, core: [100, 112], glow: '#ffb347',
    parts: [
      { name: 'wings', z: 0, parent: 'b1', pivot: [100, 96], anim: { type: 'flap', amp: 0.12, speed: 0.6 }, draw: (c) => {
        batWing(c, [96, 100], [72, 52], [[36, 40], [30, 70], [50, 96]], { membrane: wing, membrane2: wing2, bone: black, armW: 8, root: [84, 112] });
        batWing(c, [106, 100], [132, 50], [[170, 38], [176, 70], [154, 96]], { membrane: wing, membrane2: wing2, bone: black, armW: 8, root: [118, 112] });
      } },
      ...chain('b', [[38, 120], [58, 96], [86, 90], [100, 112], [116, 134], [142, 132], [164, 108]], (t) => 14 + Math.sin(t * Math.PI) * 10, 3, {
        z: 1, color: black, colorAt: (k) => k === 1 ? '#3a2440' : black, anim: { amp: 0.04, speed: 0.5, lag: 1.2 }, lead: 2.6,
        paint: (cc, b) => { scales(cc, b, 6, 0, { col: 'rgba(214,160,30,0.75)', mattA: 0.1 }); },
      }),
      // eclipse rings of gold around the body
      { name: 'rings', z: 2, parent: 'b1', pivot: [100, 112], draw: (c) => { for (const [x, y, a] of [[70, 92, 0.3], [100, 112, 1.1], [130, 136, 1.6]]) pane(c, ellipse(x, y, 4, 14, a), gold, { lead: 1.8, tex: false }); } },
      { name: 'headL', z: 3, parent: 'b0', pivot: [42, 118], anim: { type: 'sway', amp: 0.08, speed: 0.55 }, react: { lunge: { rot: 0.15, dx: -8 }, recoil: { rot: -0.2 } }, draw: (c) => headAt(c, 34, 124, 1) },
      { name: 'headR', z: 3, parent: 'b2', pivot: [160, 110], anim: { type: 'sway', amp: 0.08, speed: 0.55, phase: 2 }, react: { lunge: { rot: -0.15, dx: 8 }, recoil: { rot: 0.2 } }, draw: (c) => headAt(c, 168, 104, -1) },
      { name: 'feet', z: 4, parent: 'b1', pivot: [100, 130], draw: (c) => {
        leg(c, [[92, 116], [86, 140], [80, 156], [70, 166]], [12, 8, 7], { color: black, claw: gold });
        leg(c, [[112, 124], [118, 146], [120, 158], [132, 166]], [12, 8, 7], { color: black, claw: gold });
      } },
    ],
  };
}

// ─────────────── VHAROS, the Eclipse Wyrm: coiled about a black sun, wings of the five wellsprings ───────────────
export function vharos(tpl) {
  const obs = '#2c1c52', obs2 = '#40286e', gold = '#e0a82a', horn = '#e8dcc0';
  const wings = ['#a5121e', '#1a46a6', '#1f7a35', '#d6a01e', '#5a2a90'];
  const F = frameFor(tpl, { r: 92, cy: 104, kind: 'foil', ground: false, frame: { bg: '#24164a', bg2: '#2e1c5a', band: '#a5121e', band2: '#7a0e18', pearl: '#e0a82a', diaper: 'stars' }, gaps: [[-2.4, -1.7], [-1.2, -0.3], [2.2, 2.9], [0.4, 1.0]], front: [[1.1, 2.1]] });
  const coil = [[60, 178], [24, 150], [16, 108], [34, 70], [70, 50], [112, 52], [150, 70], [170, 106], [160, 146], [128, 170], [96, 172], [70, 150], [66, 118], [82, 92]];
  return {
    frame: F, ground: 206, core: [100, 108], glow: '#ffcf6a', boss: true, 
    parts: [
      // the black sun and its corona
      { name: 'sun', z: 0, pivot: [100, 46], anim: { type: 'spin', amp: 0.05, speed: 0.05 }, draw: (c) => {
        for (let i = 0; i < 20; i++) { const a = (i / 20) * TAU, r0 = 44, r1 = i % 2 ? 96 : 76; pane(c, poly([[100 + Math.cos(a - 0.12) * r0, 46 + Math.sin(a - 0.12) * r0], [100 + Math.cos(a) * r1, 46 + Math.sin(a) * r1], [100 + Math.cos(a + 0.12) * r0, 46 + Math.sin(a + 0.12) * r0]]), i % 2 ? '#f2c040' : '#e0782a', { lead: 1.8, mattAmt: 0.2, light: 0.35, tex: false }); }
        pane(c, ellipse(100, 46, 46, 46), '#0a0608', { lead: 4, mattAmt: 0, light: 0.04, paint: (cc) => { cc.strokeStyle = 'rgba(255,200,120,0.25)'; cc.lineWidth = 2; cc.beginPath(); cc.arc(100, 46, 36, 0, TAU); cc.stroke(); } });
      } },
      // five-coloured wings, spreading beyond the window
      { name: 'wingL', z: 1, parent: 'c3', pivot: [60, 60], anim: { type: 'flap', amp: 0.06, speed: 0.25 }, react: { lunge: { rot: 0.1 }, recoil: { rot: -0.1 } }, draw: (c) => {
        const tips = [[-50, -40], [-80, 0], [-84, 50], [-64, 96], [-30, 120]];
        const wrist = [-10, -30], sh = [56, 60];
        tips.forEach((t, i) => { if (i < tips.length - 1) { const b = tips[i + 1]; pane(c, smooth([wrist, t, [(t[0] + b[0]) / 2 + 12, (t[1] + b[1]) / 2], b], 4), wings[i], { lead: 2.8, mattDir: [1, 0], mattAmt: 0.5, light: 0.12, paint: (cc, bb) => { for (let k = 1; k < 4; k++) brush(cc, [wrist, [wrist[0] + (t[0] + b[0] - 2 * wrist[0]) * 0.5 * k / 4, wrist[1] + (t[1] + b[1] - 2 * wrist[1]) * 0.5 * k / 4 + 4]], 1, TRACE_S); hatch(cc, bb, 0.9, 7, 0.6); } }); } });
        pane(c, smooth([sh, wrist, tips[4], [20, 110]], 4), wings[4], { lead: 2.6, mattAmt: 0.45 });
        pane(c, taper([sh, [20, 10], wrist], [12, 7], 6), obs, { lead: 2.6 });
        for (const t of tips) pane(c, taper([wrist, t], [6, 1.5], 5), obs, { lead: 2, tex: false });
      } },
      { name: 'wingR', z: 1, parent: 'c6', pivot: [150, 64], anim: { type: 'flap', amp: 0.06, speed: 0.25, phase: 0.5 }, react: { lunge: { rot: -0.1 }, recoil: { rot: 0.1 } }, draw: (c) => {
        const tips = [[250, -40], [282, 0], [288, 50], [268, 96], [234, 120]];
        const wrist = [212, -30], sh = [148, 62];
        tips.forEach((t, i) => { if (i < tips.length - 1) { const b = tips[i + 1]; pane(c, smooth([wrist, t, [(t[0] + b[0]) / 2 - 12, (t[1] + b[1]) / 2], b], 4), wings[(i + 2) % 5], { lead: 2.8, mattDir: [-1, 0], mattAmt: 0.5, light: 0.12, paint: (cc, bb) => hatch(cc, bb, -0.9, 7, 0.6) }); } });
        pane(c, smooth([sh, wrist, tips[4], [184, 110]], 4), wings[1], { lead: 2.6, mattAmt: 0.45 });
        pane(c, taper([sh, [184, 10], wrist], [12, 7], 6), obs, { lead: 2.6 });
        for (const t of tips) pane(c, taper([wrist, t], [6, 1.5], 5), obs, { lead: 2, tex: false });
      } },
      // the great coil, ringed with gold where its scales have eaten light
      ...chain('c', coil, (t) => 20 + Math.sin(t * Math.PI) * 18, 9, {
        z: 2, color: obs, color2: obs2, scale: 8, anim: { amp: 0.02, speed: 0.22, lag: 0.6 }, lead: 3,
        paint: (cc, b, k) => { scales(cc, b, 8, k * 0.6, { col: 'rgba(240,190,70,0.75)', mattA: 0.1 }); },
      }),
      ...chain('tl', [[60, 178], [92, 196], [140, 198], [190, 180], [222, 150], [236, 116]], [20, 5], 4, {
        z: 3, parent: 'c0', color: obs2, color2: obs, scale: 7, anim: { amp: 0.05, speed: 0.3, lag: 0.7 }, lead: 2.8,
        tip: (c, q) => { const e = q[q.length - 1]; for (let i = 0; i < 3; i++) pane(c, poly([[e[0] - 6, e[1] + 4], [e[0] - 2 + i * 6, e[1] - 22 + i * 4], [e[0] + 6, e[1] + 4]]), gold, { lead: 1.6, tex: false }); },
      }),
      // the head: crowned with horns, three eyes, jaws wide
      { name: 'jaw', z: 8, parent: 'head', pivot: [100, 70], anim: { type: 'sway', amp: 0.03, speed: 0.4 }, react: { lunge: { dy: 14, s: 0.1 }, recoil: { rot: 0.12 } }, draw: (c) => {
        // the lower jaw hangs open, a red maw full of teeth
        pane(c, smooth([[80, 78], [100, 84], [120, 78], [116, 104], [106, 122], [100, 126], [94, 122], [84, 104]], 6), obs2, { lead: 3, mattAmt: 0.42, paint: (cc, b) => scales(cc, b, 5, Math.PI / 2, { col: 'rgba(240,190,70,0.6)', mattA: 0.1 }) });
        pane(c, smooth([[86, 82], [100, 86], [114, 82], [110, 102], [100, 114], [90, 102]], 5), '#6a0a1c', { lead: 2, mattAmt: 0.3, light: 0.25, paint: (cc) => { glow(cc, 100, 98, 8, 10, 0.25); } });
        tongue(c, [[100, 90], [96, 104], [102, 118], [98, 132]], 3.4, '#d83a4a');
        fangs(c, [[88, 98], [92, 104], [96, 108], [104, 108], [108, 104], [112, 98]], 6, false, '#f0e6cc');
      } },
      { name: 'head', z: 9, parent: 'c5', pivot: [100, 60], anim: { type: 'sway', amp: 0.03, speed: 0.3 }, react: { lunge: { dy: 12, s: 0.12 }, recoil: { dy: -10, rot: 0.06 } }, draw: (c) => {
        // swept horns and a crest of spines
        for (const s of [-1, 1]) {
          pane(c, taper([[100 + s * 20, 26], [100 + s * 44, 4], [100 + s * 74, -4], [100 + s * 98, 8]], [12, 2], 6), horn, { lead: 2.2, mattAmt: 0.35, paint: (cc, b) => { for (let i = 0; i < 6; i++) line(cc, [[b.x + i * b.w / 6, b.y], [b.x + i * b.w / 6 + 4, b.y + b.h]], 0.7, TRACE_S, 1); } });
          pane(c, taper([[100 + s * 12, 22], [100 + s * 20, -2], [100 + s * 22, -28]], [9, 1.6], 6), shade(horn, -0.1), { lead: 2 });
          for (let k = 0; k < 3; k++) pane(c, poly([[100 + s * (34 + k * 4), 40 + k * 10], [100 + s * (52 + k * 2), 34 + k * 12], [100 + s * (36 + k * 4), 48 + k * 10]]), gold, { lead: 1.4, tex: false });
        }
        // a long wedge of a skull, seen from the front, narrowing to the snout
        const skull = smooth([[64, 36], [76, 20], [100, 14], [124, 20], [136, 36], [128, 56], [116, 76], [110, 90], [100, 94], [90, 90], [84, 76], [72, 56]], 6);
        pane(c, skull, obs, { lead: 3.4, mattAmt: 0.45, paint: (cc, b) => {
          scales(cc, b, 6, Math.PI / 2, { col: 'rgba(240,190,70,0.6)', mattA: 0.12 });
          smudge(cc, 100, 70, 10, 18, 0.35);
          for (const s of [-1, 1]) { cc.fillStyle = '#0a0606'; cc.beginPath(); cc.ellipse(100 + s * 5, 84, 2.2, 3.4, s * 0.4, 0, TAU); cc.fill(); }
          brush(cc, [[90, 58], [100, 62], [110, 58]], 1.4, TRACE_S);
        } });
        // heavy brow ridges of bone, eyes slanting down to the snout
        for (const s of [-1, 1]) pane(c, taper([[100 + s * 4, 46], [100 + s * 18, 34], [100 + s * 34, 30]], [5, 3], 5), horn, { lead: 2 });
        eyeG(c, 85, 42, 6, { color: '#ffcf6a', angle: 0.5, slit: true, brow: false, open: 0.6 });
        eyeG(c, 115, 42, 6, { color: '#ffcf6a', angle: -0.5, slit: true, brow: false, open: 0.6 });
        eyeG(c, 100, 26, 4.4, { color: '#ff6a3a', angle: Math.PI / 2, slit: true, brow: false, open: 0.7 });
        fangs(c, [[90, 90], [95, 93], [100, 94], [105, 93], [110, 90]], 6, true, '#f0e6cc');
      } },
    ],
  };
}
