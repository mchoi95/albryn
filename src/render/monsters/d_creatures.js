// Small creatures of the margins: mandrake, toad, bell-crab, jelly, wisps, owl, bat, moth, spider.
import { frameFor, P, chain, leg, leaf, thorns, furStrokes, batWing, heraldicWing, pane, taper, smooth, poly, ellipse, brush, line, scrape, dot, smudge, glow, scales, plumage, hatch, TRACE, TRACE_S, shade, mix, makeRng, spline, TAU } from './build.js';
import { eyeG, fangs, tongue, talons, flames, pearls, cut, lock, growPts } from './kit.js';
import { face } from './d_figures.js';

const ring = (c, cx, cy, r, w, col, o = {}) => { const q = []; for (let i = 0; i <= 48; i++) { const a = (i / 48) * TAU; q.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } pane(c, taper(q, [w, w], 2, false), col, { lead: o.lead ?? 1.8, mattAmt: 0.3, paint: o.paint }); };
// a fan of long feathers from a root, from angle a0 to a1 (cherubim, owls)
const fanWing = (c, root, a0, a1, n, len, w, cols, eyes = false) => {
  for (let i = n - 1; i >= 0; i--) { const t = n > 1 ? i / (n - 1) : 0, a = a0 + (a1 - a0) * t, L = len * (1 - 0.25 * t);
    const tip = [root[0] + Math.cos(a) * L, root[1] + Math.sin(a) * L], mid = [root[0] + Math.cos(a) * L * 0.55, root[1] + Math.sin(a) * L * 0.55];
    pane(c, taper([root, mid, tip], [w * 0.7, w], 5), cols[i % cols.length], { lead: 2, mattDir: [Math.cos(a), Math.sin(a)], mattAmt: 0.35, paint: (cc) => { brush(cc, [root, mid, tip], 1, TRACE, 'end'); for (let k = 1; k < 5; k++) { const p = [root[0] + Math.cos(a) * L * (0.3 + k * 0.16), root[1] + Math.sin(a) * L * (0.3 + k * 0.16)]; line(cc, [p, [p[0] + Math.cos(a + 2.4) * w * 0.4, p[1] + Math.sin(a + 2.4) * w * 0.4]], 0.6, TRACE_S, 1); } } });
    if (eyes) eyeG(c, root[0] + Math.cos(a) * L * 0.78, root[1] + Math.sin(a) * L * 0.78, w * 0.32, { color: '#7ad8ff', angle: a + Math.PI / 2, browTilt: 0, open: 0.8 }); }
  pane(c, ellipse(root[0], root[1], w * 0.8, w * 0.7), cols[0], { lead: 1.8 });
};
// an eye-spot (on moth wings, seraph wings): rings of glass and a staring pupil
const eyeSpot = (c, x, y, r, cols, look = 0) => {
  pane(c, ellipse(x, y, r, r * 0.86), cols[0], { lead: Math.max(1.2, r * 0.16), mattAmt: 0.2, tex: false });
  pane(c, ellipse(x, y, r * 0.62, r * 0.54), cols[1], { lead: Math.max(1, r * 0.12), mattAmt: 0.15, tex: false, paint: (cc) => { dot(cc, x + look * r * 0.2, y, r * 0.26, '#0c0604'); dot(cc, x + look * r * 0.2 - r * 0.1, y - r * 0.1, r * 0.08, 'rgba(255,255,255,0.85)'); } });
};

// ─────────────── Briarling: a mandrake root-child crowned with a briar rose ───────────────
export function briarling(tpl) {
  const J = P(tpl.element);
  const root = '#c8a06a', root2 = '#ad8450', rose = '#b4142a', rose2 = '#d8283c', leafA = '#2f8a2c', leafB = '#4aa02a';
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [100, 118], glow: J.glow,
    parts: [
      { name: 'legs', z: 0, parent: 'body', pivot: [100, 140], anim: { type: 'sway', amp: 0.05, speed: 0.8 }, draw: (c) => {
        pane(c, taper([[94, 136], [84, 152], [86, 164], [74, 172]], [12, 2], 6), root2, { lead: 2.2, paint: (cc, b) => furStrokes(cc, b, { angle: 1.6, len: 4, n: 6, seed: 2 }) });
        pane(c, taper([[106, 136], [116, 150], [112, 162], [126, 172]], [12, 2], 6), root, { lead: 2.2, paint: (cc, b) => furStrokes(cc, b, { angle: 1.4, len: 4, n: 6, seed: 3 }) });
        for (const [x, y, ex] of [[82, 158, -10], [118, 158, 10], [90, 166, -6]]) pane(c, taper([[x, y], [x + ex, y + 6], [x + ex * 1.6, y + 4]], [2.4, 0.6], 4), root2, { lead: 1, tex: false });
      } },
      { name: 'body', z: 1, pivot: [100, 140], anim: { type: 'breathe', amp: 0.04, speed: 0.7 }, react: { lunge: { dy: 4, dx: -4 }, recoil: { rot: -0.1 } }, draw: (c) => {
        // the root body is the face: a wrinkled screaming mandrake
        pane(c, smooth([[100, 84], [116, 92], [122, 116], [114, 138], [100, 144], [86, 138], [78, 116], [84, 92]], 6), root, { lead: 3, mattDir: [0.6, 0.6], mattAmt: 0.45, paint: (cc, b) => {
          for (let i = 0; i < 6; i++) brush(cc, [[84 + i * 6, 92 + (i % 2) * 4], [82 + i * 6.4, 116], [86 + i * 5.6, 140]], 0.8, TRACE_S, 'both');
          for (const s of [-1, 1]) { cc.fillStyle = '#140a04'; cc.beginPath(); cc.ellipse(100 + s * 8, 108, 4, 5.4, s * 0.3, 0, TAU); cc.fill(); dot(cc, 100 + s * 8, 109, 1.2, '#c9ff7a'); brush(cc, [[100 + s * 3, 100], [100 + s * 9, 99], [100 + s * 14, 103]], 1.6, TRACE); }
          cc.fillStyle = '#140a04'; cc.beginPath(); cc.ellipse(100, 126, 5, 7, 0, 0, TAU); cc.fill();
          brush(cc, [[95, 119], [100, 117], [105, 119]], 1, TRACE);
        } });
        // root arms, reaching to be carried
        pane(c, taper([[82, 112], [66, 104], [56, 92], [50, 94]], [7, 2], 6), root2, { lead: 2 });
        pane(c, taper([[118, 112], [134, 108], [146, 96], [152, 98]], [7, 2], 6), root2, { lead: 2 });
        for (const [x, y, s] of [[52, 92, -1], [150, 96, 1]]) for (let f = -1; f <= 1; f++) pane(c, taper([[x, y], [x + s * 6, y - 4 + f * 4]], [1.8, 0.5], 3), root2, { lead: 0.9, tex: false });
      } },
      { name: 'rose', z: 2, parent: 'body', pivot: [100, 88], anim: { type: 'sway', amp: 0.07, speed: 0.55 }, react: { lunge: { rot: -0.2, dx: -6 }, recoil: { rot: 0.2 } }, draw: (c) => {
        // briar stems with thorns curling up from the head
        for (const [pts, col] of [[[[94, 88], [80, 70], [70, 50], [76, 34]], leafA], [[[106, 88], [122, 72], [134, 56], [130, 38]], leafA]]) { pane(c, taper(pts, [4, 1.4], 6), col, { lead: 1.6, tex: false }); thorns(c, pts, 3, '#6a3a1a', 2); }
        leaf(c, [80, 68], [62, 60], 9, leafB); leaf(c, [124, 70], [142, 62], 9, leafB); leaf(c, [92, 84], [74, 78], 8, leafA); leaf(c, [108, 84], [126, 80], 8, leafA);
        // the heraldic rose: five petals, barbs of green, a gold seed
        const cx = 100, cy = 66;
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + (i / 5) * TAU; pane(c, ellipse(cx + Math.cos(a) * 11, cy + Math.sin(a) * 11, 10, 9, a), i % 2 ? rose : rose2, { lead: 2.2, mattAmt: 0.35, paint: (cc) => brush(cc, [[cx + Math.cos(a) * 6, cy + Math.sin(a) * 6], [cx + Math.cos(a) * 15, cy + Math.sin(a) * 15]], 0.9, TRACE_S) }); }
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + ((i + 0.5) / 5) * TAU; pane(c, poly([[cx + Math.cos(a - 0.2) * 12, cy + Math.sin(a - 0.2) * 12], [cx + Math.cos(a) * 22, cy + Math.sin(a) * 22], [cx + Math.cos(a + 0.2) * 12, cy + Math.sin(a + 0.2) * 12]]), leafA, { lead: 1.2, tex: false }); }
        pane(c, ellipse(cx, cy, 6, 6), '#e0b030', { lead: 1.8, paint: (cc) => { for (let i = 0; i < 6; i++) dot(cc, cx + Math.cos(i) * 3, cy + Math.sin(i) * 3, 0.8, TRACE); } });
      } },
    ],
  };
}

// ─────────────── Mossback Toad: a boulder of a toad, warts like bezants, moss on its back ───────────────
export function mossback(tpl) {
  const J = P(tpl.element);
  const skin = '#6e7a2e', skin2 = '#56621e', belly = '#d8c47a', wart = '#d6a01e', moss = '#3a8a2a';
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [104, 130], glow: J.glow,
    parts: [
      { name: 'tongue', z: 0, parent: 'body', pivot: [64, 118], react: { lunge: { dx: -46, dy: 6 } }, draw: (c) => {
        pane(c, taper([[96, 118], [70, 120], [48, 122]], [7, 6], 5), '#c83a4a', { lead: 2 });
        pane(c, ellipse(44, 122, 7, 6), '#d84a5a', { lead: 2 });
      } },
      { name: 'hind', z: 1, parent: 'body', pivot: [140, 150], draw: (c) => {
        pane(c, smooth([[128, 126], [158, 126], [166, 152], [150, 168], [126, 164]], 5), skin2, { lead: 2.8, mattAmt: 0.45, paint: (cc, b) => { for (let i = 0; i < 5; i++) dot(cc, b.x + 6 + i * 7, b.y + 10 + (i % 2) * 8, 2, wart); } });
        pane(c, taper([[140, 164], [118, 170], [100, 172]], [10, 7], 4), skin2, { lead: 2.2 });
        talons(c, 98, 172, Math.PI, 4, 9, '#5a5a2a', 0.35);
      } },
      { name: 'body', z: 2, pivot: [106, 160], anim: { type: 'breathe', amp: 0.035, speed: 0.4, wide: 0.8 }, react: { lunge: { dx: -8, dy: 2 }, recoil: { rot: -0.06, dx: 4 } }, draw: (c) => {
        const back = smooth([[70, 120], [84, 92], [116, 80], [150, 90], [166, 120], [160, 152], [130, 164], [92, 162], [72, 148]], 6);
        pane(c, back, skin, { lead: 3.4, mattDir: [0.4, 1], mattAmt: 0.48, paint: (cc, b) => {
          // warts: amber bezants, each ringed in trace
          const r = makeRng(7);
          for (let i = 0; i < 22; i++) { const x = b.x + 12 + r() * (b.w - 24), y = b.y + 8 + r() * (b.h * 0.55); const rr = 2 + r() * 2.6; cc.fillStyle = wart; cc.beginPath(); cc.arc(x, y, rr, 0, TAU); cc.fill(); cc.strokeStyle = TRACE; cc.lineWidth = 1; cc.stroke(); dot(cc, x - rr * 0.3, y - rr * 0.3, rr * 0.3, 'rgba(255,248,226,0.6)'); }
          brush(cc, [[78, 130], [110, 138], [156, 130]], 1.4, TRACE);
        } });
        // the pale belly and the throat sac
        pane(c, smooth([[66, 120], [86, 124], [108, 140], [104, 160], [82, 160], [68, 146]], 5), belly, { lead: 2.6, mattAmt: 0.35, paint: (cc, b) => { for (let i = 0; i < 5; i++) line(cc, [[b.x + 4, b.y + 6 + i * 7], [b.x + b.w - 4, b.y + 8 + i * 7]], 0.7, TRACE_S, 3); } });
        // moss and a fern on the back: he has slept a century
        for (let i = 0; i < 7; i++) leaf(c, [92 + i * 9, 92 - Math.sin(i / 6 * Math.PI) * 10], [88 + i * 9 + (i - 3) * 3, 74 - Math.sin(i / 6 * Math.PI) * 14], 8, i % 2 ? moss : shade(moss, 0.2), { lobes: 2 });
      } },
      { name: 'fore', z: 3, parent: 'body', pivot: [82, 140], react: { lunge: { rot: 0.1 } }, draw: (c) => {
        pane(c, taper([[88, 138], [78, 156], [70, 170]], [12, 8], 5), skin2, { lead: 2.4, mattAmt: 0.4 });
        talons(c, 68, 172, Math.PI * 0.85, 4, 8, '#5a5a2a', 0.4);
      } },
      { name: 'head', z: 4, parent: 'body', pivot: [84, 110], anim: { type: 'sway', amp: 0.02, speed: 0.3 }, react: { lunge: { rot: 0.1, dx: -4 }, recoil: { rot: -0.1 } }, draw: (c) => {
        pane(c, smooth([[56, 112], [62, 96], [80, 86], [100, 90], [104, 112], [92, 124], [66, 124]], 6), skin, { lead: 3, mattAmt: 0.45, paint: (cc) => {
          brush(cc, [[56, 114], [76, 118], [100, 114]], 1.8, TRACE); // the long lipless mouth
          for (let i = 0; i < 4; i++) dot(cc, 66 + i * 8, 104 + (i % 2) * 4, 2, wart);
          dot(cc, 60, 106, 1.3, TRACE);
        } });
        // the bulging golden eye with a bar pupil, under a heavy lid
        pane(c, ellipse(82, 90, 10, 9), '#e0a81e', { lead: 2.6, light: 0.3, mattAmt: 0.15, paint: (cc) => { cc.fillStyle = '#0c0604'; cc.beginPath(); cc.ellipse(80, 91, 6, 2.2, -0.1, 0, TAU); cc.fill(); for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; line(cc, [[82 + Math.cos(a) * 4, 90 + Math.sin(a) * 4], [82 + Math.cos(a) * 8, 90 + Math.sin(a) * 8]], 0.5, TRACE_S, 1); } dot(cc, 78, 87, 1.4, 'rgba(255,255,255,0.8)'); } });
        pane(c, smooth([[70, 88], [80, 78], [94, 82], [92, 88], [80, 85]], 4), skin2, { lead: 2 });
      } },
    ],
  };
}

// ─────────────── Wrack-Crab: a crab wearing a drowned bell for a shell ───────────────
export function wrack_crab(tpl) {
  const J = P(tpl.element);
  const shell = '#a8401e', shell2 = '#c25a2a', bronze = '#b8822a', verd = '#4a9a8a';
  const legPts = (s, i) => { const x0 = 100 + s * 22, y0 = 142 + i * 6; return [[x0, y0], [x0 + s * (24 + i * 2), y0 - 10 + i * 4], [x0 + s * (36 + i * 3), y0 + 16 + i * 3]]; };
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [100, 128], glow: J.glow,
    parts: [
      { name: 'legs', z: 0, parent: 'body', pivot: [100, 146], anim: { type: 'sway', amp: 0.03, speed: 1.1 }, draw: (c) => {
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const q = legPts(s, i); pane(c, taper(q.slice(0, 2), [7, 5], 3), i % 2 ? shell : shell2, { lead: 2 }); pane(c, taper(q.slice(1), [5, 1.4], 3), i % 2 ? shell2 : shell, { lead: 1.8 }); }
      } },
      // the drowned bell he wears, green with verdigris, still ringing faintly
      { name: 'body', z: 1, pivot: [100, 150], anim: { type: 'swaybob', amp: 0.025, speed: 0.6, bob: 1 }, react: { lunge: { dx: -6, dy: 2 }, recoil: { rot: -0.08, dy: -4 } }, draw: (c) => {
        pane(c, smooth([[82, 150], [118, 150], [124, 166], [76, 166]], 4), shell, { lead: 2.4 });
        pane(c, smooth([[86, 72], [114, 72], [122, 100], [138, 146], [62, 146], [78, 100]], 6), bronze, { lead: 3.2, mattDir: [1, 0.3], mattAmt: 0.45, paint: (cc, b) => {
          brush(cc, [[66, 136], [100, 140], [134, 136]], 1.4, TRACE); for (let i = 0; i < 10; i++) dot(cc, 70 + i * 6.6, 140, 1.1, 'rgba(255,248,226,0.6)');
          brush(cc, [[80, 92], [100, 94], [120, 92]], 1.2, TRACE_S);
          // verdigris blooms and barnacles
          const r = makeRng(5); for (let i = 0; i < 7; i++) { const x = 76 + r() * 48, y = 96 + r() * 36; cc.fillStyle = 'rgba(74,154,138,0.75)'; cc.beginPath(); cc.ellipse(x, y, 3 + r() * 4, 2 + r() * 3, r(), 0, TAU); cc.fill(); }
          for (let i = 0; i < 5; i++) { const x = 84 + r() * 32, y = 78 + r() * 50; cc.strokeStyle = TRACE; cc.lineWidth = 1; cc.beginPath(); cc.arc(x, y, 2.2, 0, TAU); cc.stroke(); dot(cc, x, y, 0.8, TRACE); }
          // an inscription band, worn away
          for (let i = 0; i < 6; i++) brush(cc, [[78 + i * 8, 116], [80 + i * 8, 112]], 1, TRACE, 'none');
          scrape(cc, [[88, 78], [80, 130]], 1, 0.5);
        } });
        pane(c, taper([[100, 72], [100, 60]], [6, 6], 2), bronze, { lead: 1.8 });
        ring(c, 100, 56, 5, 3, shade(bronze, -0.2), { lead: 1.4 });
      } },
      // eye-stalks peering out from under the rim
      { name: 'eyes', z: 2, parent: 'body', pivot: [100, 146], anim: { type: 'sway', amp: 0.08, speed: 0.7 }, react: { recoil: { dy: 6 } }, draw: (c) => {
        for (const s of [-1, 1]) { pane(c, taper([[100 + s * 6, 150], [100 + s * 10, 132]], [3, 2.4], 3), shell2, { lead: 1.4, tex: false }); eyeG(c, 100 + s * 10, 130, 3.6, { color: '#d8ff6a', round: true }); }
      } },
      // great claws raised in the heraldic manner
      { name: 'clawL', z: 3, parent: 'body', pivot: [74, 140], anim: { type: 'sway', amp: 0.05, speed: 0.6 }, react: { lunge: { rot: 0.35, dx: -8 }, recoil: { rot: -0.2 } }, draw: (c) => {
        pane(c, taper([[78, 144], [56, 130], [46, 108]], [9, 8], 5), shell, { lead: 2.4 });
        pane(c, smooth([[34, 104], [50, 92], [60, 100], [56, 112], [40, 114]], 5), shell2, { lead: 2.6, mattAmt: 0.4, paint: (cc) => scrape(cc, [[42, 100], [52, 96]], 0.8, 0.5) });
        pane(c, taper([[38, 104], [28, 86], [36, 70]], [8, 2], 5), shell2, { lead: 2.2 });
        pane(c, taper([[50, 94], [50, 80], [42, 72]], [6, 1.6], 5), shell, { lead: 2 });
      } },
      { name: 'clawR', z: 3, parent: 'body', pivot: [126, 140], anim: { type: 'sway', amp: 0.05, speed: 0.6, phase: 1.4 }, react: { lunge: { rot: -0.25 }, recoil: { rot: 0.2 } }, draw: (c) => {
        pane(c, taper([[122, 144], [144, 130], [154, 108]], [9, 8], 5), shell, { lead: 2.4 });
        pane(c, smooth([[166, 104], [150, 92], [140, 100], [144, 112], [160, 114]], 5), shell2, { lead: 2.6, mattAmt: 0.4 });
        pane(c, taper([[162, 104], [172, 86], [164, 70]], [8, 2], 5), shell2, { lead: 2.2 });
        pane(c, taper([[150, 94], [150, 80], [158, 72]], [6, 1.6], 5), shell, { lead: 2 });
      } },
    ],
  };
}

// ─────────────── Bell-Jelly: a pale drifting bell of flesh with a sorrowful face, trailing knots ───────────────
export function bell_jelly(tpl) {
  const J = P(tpl.element);
  const bell = '#9ab8e0', bell2 = '#c8b8e8', arm = '#c870a8', tent = '#8ac0d8';
  const tentacles = [];
  for (let i = 0; i < 4; i++) {
    const x = 74 + i * 17, s = i % 2 ? 1 : -1;
    tentacles.push(...chain('t' + i, [[x, 118], [x + s * 10, 138], [x - s * 6, 154], [x + s * 8, 168], [x - s * 4, 184]], [5, 1.6], 3, { z: 0, parent: 'bell', color: tent, color2: shade(tent, 0.15), lead: 1.4, anim: { amp: 0.12, speed: 0.5, lag: 0.9 }, phase: i * 1.3, seed: 70 + i }));
  }
  return {
    frame: frameFor(tpl, { kind: 'round', ground: false }), ground: 200, core: [100, 100], glow: J.glow, floating: true,
    parts: [
      ...tentacles,
      // the frilled oral arms, curling like a stole
      ...chain('arm', [[100, 116], [92, 136], [108, 150], [96, 166], [104, 180]], [12, 4], 3, { z: 1, parent: 'bell', color: arm, color2: shade(arm, 0.12), anim: { amp: 0.08, speed: 0.45, lag: 0.8 }, paint: (cc, b) => { for (let i = 0; i < 4; i++) dot(cc, b.x + b.w / 2 + (i % 2 ? 3 : -3), b.y + 4 + i * b.h / 4, 1.2, 'rgba(255,248,226,0.6)'); } }),
      { name: 'bell', z: 2, pivot: [100, 80], anim: { type: 'pulse', amp: 0.05, speed: 0.55 }, react: { lunge: { dy: 10, s: 0.1 }, recoil: { dy: -8, s: -0.05 } }, draw: (c) => {
        const dome = smooth([[100, 34], [128, 42], [146, 76], [150, 112], [134, 120], [118, 112], [100, 120], [82, 112], [66, 120], [50, 112], [54, 76], [72, 42]], 7);
        pane(c, dome, bell, { lead: 3, light: 0.3, mattDir: [0.4, 1], mattAmt: 0.32, paint: (cc, b) => {
          // radial canals painted through the flesh
          for (let i = 0; i < 9; i++) { const a = Math.PI * (0.1 + 0.8 * i / 8); brush(cc, [[100, 48], [100 - Math.cos(a) * 30, 48 + Math.sin(a) * 34], [100 - Math.cos(a) * 46, 48 + Math.sin(a) * 64]], 0.9, TRACE_S, 'both'); }
          scrape(cc, [[72, 52], [62, 86]], 1.2, 0.5); scrape(cc, [[84, 42], [76, 50]], 1, 0.5);
        } });
        // the face in the bell: tolling, grieving
        face(c, 100, 80, { rx: 15, ry: 19, skin: bell2, eyes: 'closed', tears: true, mouth: 'wail', brow: 1.1, lines: 0.6, hollow: 0.5, lead: 2.4 });
        pearls(c, spline([[52, 114], [66, 122], [82, 114], [100, 122], [118, 114], [134, 122], [148, 114]], 6), 2.6, '#efe6f8', 1.15);
      } },
    ],
  };
}

// ─────────────── Ember Wisp: a horned head of fire, grinning, a spark of the first fire ───────────────
// a tongue of flame as glass-painters cut it: a tall S-curving piece, licked with flowing trace lines
export function flameTongue(c, x, y, h, w, lean, col, seed = 1) {
  const s = lean >= 0 ? 1 : -1;
  const ctr = [[x, y], [x + lean * 0.25 - s * w * 0.3, y - h * 0.3], [x + lean * 0.6 + s * w * 0.28, y - h * 0.62], [x + lean, y - h * 0.86], [x + lean + s * w * 0.4, y - h]];
  const sh = taper(ctr, (t) => w * Math.pow(1 - t, 0.75) * (0.8 + 0.4 * Math.sin(t * 3.1)) + 0.9, 7);
  const q = spline(ctr, 7);
  pane(c, sh, col, { lead: 2.1, cuts: 0, light: 0.75, glow: 0.4, mattAmt: 0.12, model: 0.35, mattDir: [s, 0.2], lightAt: [0.5, 0.75], seed, paint: (cc) => {
    for (const off of [-0.22, 0.2]) brush(cc, q.slice(2, -3).map(([px, py], i, A) => [px + off * w * (1 - i / A.length), py]), Math.max(0.8, w * 0.09), TRACE_S, 'both');
    scrape(cc, q.slice(1, -4).map(([px, py]) => [px - s * w * 0.05, py]), Math.max(0.8, w * 0.1), 0.55);
  } });
}

// ─────────────── Ember Wisp: a devil's head (after the Met's devil, c. 1200–15) in a burning bush ───────────────
export function ember_wisp(tpl) {
  const J = P(tpl.element);
  const red = '#d8501c', R = ['#a8141a', '#c8281a'], O = ['#e0601a', '#ec8a1c'], Y = ['#f4c030', '#f8dc5a'];
  return {
    frame: frameFor(tpl, { kind: 'foil', ground: false }), ground: 200, core: [100, 100], glow: J.glow, floating: true, fill: 1.08,
    parts: [
      { name: 'fire', z: 0, pivot: [100, 160], anim: { type: 'flicker', amp: 0.07, speed: 1.1 }, react: { lunge: { s: 0.12, dy: -4 }, recoil: { s: -0.08 } }, draw: (c) => {
        // tall tongues behind, licking up past the horns; then orange, then yellow at the heart
        const back = [[54, 152, 92, 16, -14], [70, 158, 128, 18, 10], [88, 156, 146, 18, -8], [112, 156, 146, 18, 8], [130, 158, 128, 18, -10], [146, 152, 92, 16, 14], [100, 160, 150, 20, 4]];
        back.forEach(([x, y, h, w, l], i) => flameTongue(c, x, y, h, w, l, R[i % 2], 30 + i));
        const mid = [[64, 156, 70, 15, -10], [80, 160, 92, 16, 8], [120, 160, 92, 16, -8], [136, 156, 70, 15, 10]];
        mid.forEach(([x, y, h, w, l], i) => flameTongue(c, x, y, h, w, l, O[i % 2], 50 + i));
      } },
      { name: 'head', z: 1, pivot: [100, 100], anim: { type: 'drift', amp: 2.5, speed: 0.4 }, react: { lunge: { dx: -10, s: 0.15 }, recoil: { rot: -0.15, dx: 6 } }, draw: (c) => {
        face(c, 100, 92, { rx: 20, ry: 25, skin: red, eyes: 'glow', eyeCol: '#fff4b0', brow: -1.2, browW: 3.8, arch: 2.2, lids: 0.7, nose: 'hooked', mouth: 'fangs', mouthW: 0.85, lines: 0.9, hollow: 0.4, horns: true, hornCol: '#3a1c12', ears: 'pointed', hair: true, beard: true, beardCol: '#e0701a', lead: 3 });
      } },
      { name: 'front', z: 2, pivot: [100, 165], anim: { type: 'flicker', amp: 0.1, speed: 1.4 }, draw: (c) => {
        [[78, 168, 40, 13, -6], [100, 170, 50, 14, 4], [122, 168, 40, 13, 6]].forEach(([x, y, h, w, l], i) => flameTongue(c, x, y, h, w, l, Y[i % 2], 70 + i));
      } },
    ],
  };
}

// ─────────────── Candlewing: a cherub's head on red wings, a candle burning on its crown ───────────────
export function candlewing(tpl) {
  const J = P(tpl.element);
  const wingA = '#b4142a', wingB = '#2a52b0', skin = '#f0dcc4', wax = '#f4ecd0';
  return {
    frame: frameFor(tpl, { kind: 'round', ground: false }), ground: 200, core: [100, 104], glow: J.glow, floating: true, bloom: true,
    parts: [
      { name: 'wingL', z: 0, parent: 'head', pivot: [90, 112], anim: { type: 'flap', amp: 0.2, speed: 1.2 }, draw: (c) => { fanWing(c, [88, 108], -2.0, -3.0, 5, 58, 11, [wingA, shade(wingA, 0.15)]); fanWing(c, [90, 122], 2.1, 3.0, 4, 40, 10, [wingB, shade(wingB, 0.15)]); } },
      { name: 'wingR', z: 0, parent: 'head', pivot: [110, 112], anim: { type: 'flap', amp: -0.2, speed: 1.2 }, draw: (c) => { fanWing(c, [112, 108], -1.14, -0.14, 5, 58, 11, [wingA, shade(wingA, 0.15)]); fanWing(c, [110, 122], 1.04, 0.14, 4, 40, 10, [wingB, shade(wingB, 0.15)]); } },
      { name: 'head', z: 1, pivot: [100, 110], anim: { type: 'drift', amp: 2.5, speed: 0.45 }, react: { lunge: { dx: -10, s: 0.12 }, recoil: { rot: -0.15, dx: 6 } }, draw: (c) => {
        // curls of gold hair, then the round child's face, eyes rolled white
        for (let i = 0; i < 9; i++) { const a = Math.PI * (1.0 + i / 8); pane(c, ellipse(100 + Math.cos(a) * 15, 110 + Math.sin(a) * 16, 6, 5), i % 2 ? '#d6a01e' : '#e8b83a', { lead: 1.6, paint: (cc) => { cc.strokeStyle = TRACE; cc.lineWidth = 0.9; cc.beginPath(); cc.arc(100 + Math.cos(a) * 15, 110 + Math.sin(a) * 16, 2.6, 0, 4.6); cc.stroke(); } }); }
        face(c, 100, 114, { rx: 15, ry: 18, skin, eyes: 'glow', eyeCol: '#fffbe8', extra: 1, mouth: 'open', brow: 0.8, lines: 0.5, lead: 2.6 });
        // the candle stands in its skull; wax runs down the brow
        pane(c, taper([[100, 98], [100, 62]], [10, 9], 3), wax, { lead: 2.2, mattDir: [1, 0], mattAmt: 0.3 });
        for (const [x, l] of [[95, 18], [104, 12]]) pane(c, taper([[x, 96], [x + 0.5, 96 + l * 0.6], [x - 0.5, 96 + l]], [3.4, 2.2], 4), wax, { lead: 1.3, tex: false });
        brush(c, [[100, 62], [100, 56]], 1.2, TRACE);
      } },
      { name: 'flame', z: 2, parent: 'head', pivot: [100, 60], anim: { type: 'flicker', amp: 0.16, speed: 1.1 }, react: { lunge: { s: 0.5 } }, draw: (c) => {
        pane(c, smooth([[92, 58], [94, 42], [100, 24], [106, 42], [108, 58]], 5), '#f7c43a', { lead: 2, light: 0.5, mattAmt: 0.1 });
        pane(c, smooth([[97, 57], [98, 46], [100, 38], [102, 46], [103, 57]], 4), '#fff4c0', { lead: 1.4, light: 0.6, mattAmt: 0 });
      } },
    ],
  };
}

// ─────────────── Bog Lantern: a crooked hand holds out a lantern; in its flame, an old woman's face ───────────────
export function bog_lantern(tpl) {
  const J = P(tpl.element);
  const iron = '#2a2a30', flame = '#8aff9a', flame2 = '#c8ffb0', hand = '#c8c0a0';
  const lanternBody = (c) => {
        ring(c, 108, 82, 5, 2.4, iron);
        pane(c, taper([[108, 86], [108, 98]], [2.4, 2.4], 2), iron, { lead: 1 });
        // the pierced roof, the four glazed sides, the foot
        pane(c, poly([[88, 112], [108, 96], [128, 112]]), iron, { lead: 2.2, paint: (cc) => { for (let i = 0; i < 4; i++) dot(cc, 98 + i * 6, 108, 1.2, flame2); } });
        pane(c, poly([[90, 112], [126, 112], [122, 156], [94, 156]]), flame, { lead: 0, light: 0.6, mattAmt: 0.05, tex: false });
        face(c, 108, 134, { rx: 14, ry: 18, skin: flame2, eyes: 'stare', eyeCol: '#1a3a1a', mouth: 'grin', brow: 0.8, lines: 1, hollow: 0.8, lead: 1.8 });
        for (const x of [90, 102, 114, 126]) pane(c, taper([[x, 112], [x - (x - 108) * 0.12, 156]], [3, 3], 2), iron, { lead: 1.2, tex: false });
        pane(c, taper([[88, 113], [128, 113]], [4, 4], 2), iron, { lead: 1.2 });
        pane(c, poly([[90, 156], [126, 156], [130, 164], [86, 164]]), iron, { lead: 2 });
        // the old woman's hood of smoke
        flames(c, [108, 124], 14, 20, 3, [flame, flame2, '#5ad87a'], 6);
  };
  return {
    frame: frameFor(tpl, { kind: 'quatre', frame: { ground: '#2a3a22', ground2: '#3a4a2a' } }), ground: 200, core: [100, 96], glow: '#8aff9a', bloom: true, fill: 1,
    parts: [
      // a withered arm reaching out of the mire
      { name: 'arm', z: 2, pivot: [130, 180], anim: { type: 'sway', amp: 0.03, speed: 0.35 }, react: { lunge: { rot: -0.15 }, recoil: { rot: 0.08 } }, draw: (c) => {
        pane(c, taper([[136, 186], [142, 150], [130, 108], [118, 72]], [15, 9], 6), hand, { lead: 2.6, mattAmt: 0.45, paint: (cc, b) => { furStrokes(cc, b, { angle: -1.4, len: 6, n: 10, seed: 3, col: TRACE_S }); } });
        // knuckled fingers hooked over the ring
        for (let f = 0; f < 4; f++) pane(c, taper([[112 + f * 3, 72], [106 + f * 2, 58 - f], [98 + f * 3, 54 - f * 2], [96 + f * 3, 60 - f]], [4.4, 2.2], 5), hand, { lead: 1.6, cuts: 0, tex: false, paint: (cc) => dot(cc, 106 + f * 2, 58 - f, 0.9, TRACE) });
        for (let i = 0; i < 3; i++) pane(c, taper([[130 + i * 6, 176], [126 + i * 8, 164]], [4, 1], 3), '#3a5a2a', { lead: 1.2, tex: false });
      } },
      { name: 'lantern', z: 1, parent: 'arm', pivot: [100, 44], anim: { type: 'sway', amp: 0.1, speed: 0.5 }, react: { lunge: { rot: 0.4, dx: -8 }, recoil: { rot: -0.25 } }, draw: (c) => {
        c.save(); c.translate(100, 40); c.scale(1.35, 1.35); c.translate(-108, -80); lanternBody(c); c.restore(); growPts([[68, 32], [132, 158]]);
      } },
    ],
  };
}

// ─────────────── Choir Owl: a white owl of the belfry, frontal, singing the hours ───────────────
export function choir_owl(tpl) {
  const J = P(tpl.element);
  const white = '#e8e4cc', tawny = '#b8781e', tawny2 = '#8a5418', gold = '#d6a01e', branch = '#6a4a2a';
  return {
    frame: frameFor(tpl, { kind: 'foil', ground: false }), ground: 200, core: [100, 104], glow: J.glow, fill: 1.1,
    parts: [
      { name: 'branch', z: 0, pivot: [100, 160], draw: (c) => {
        pane(c, taper([[16, 170], [70, 160], [130, 162], [186, 150]], [10, 7], 6), branch, { lead: 2.6, mattAmt: 0.42, paint: (cc, b) => { for (let i = 0; i < 8; i++) brush(cc, [[b.x + i * b.w / 8, b.y + 3], [b.x + i * b.w / 8 + 6, b.y + b.h - 3]], 0.9, TRACE_S); } });
        for (const [x, y] of [[36, 166], [166, 154]]) leaf(c, [x, y], [x + 8, y - 16], 9, '#2f8a2c');
      } },
      { name: 'body', z: 1, pivot: [100, 156], anim: { type: 'breathe', amp: 0.035, speed: 0.5, wide: 0.7 }, react: { lunge: { dy: -4, s: 0.06 }, recoil: { rot: -0.06, dy: -4 } }, draw: (c) => {
        // folded wings of tawny glass, cut in rows of feathers like scale-armour, the primaries crossing below
        for (const s of [-1, 1]) {
          pane(c, smooth([[100 + s * 14, 82], [100 + s * 40, 94], [100 + s * 44, 128], [100 + s * 34, 162], [100 + s * 14, 152]], 5), tawny, { lead: 2.8, cuts: 2, mattDir: [s * 0.6, 0.6], mattAmt: 0.42, paint: (cc, b) => { plumage(cc, b, 9, Math.PI / 2, { w: 1.2, mattA: 0.35 }); } });
          for (let i = 0; i < 3; i++) pane(c, taper([[100 + s * (26 + i * 4), 140], [100 + s * (20 + i * 3), 160], [100 - s * (2 - i * 4), 176]], [6, 2], 5), i % 2 ? tawny2 : tawny, { lead: 1.8, cuts: 0, paint: (cc, b) => { for (let k = 0; k < 4; k++) line(cc, [[b.x + 1, b.y + 4 + k * 8], [b.x + b.w - 1, b.y + 7 + k * 8]], 1, TRACE, 1); } });
        }
        pane(c, smooth([[100, 80], [120, 90], [124, 126], [114, 154], [100, 158], [86, 154], [76, 126], [80, 90]], 6), white, { lead: 3, cuts: 1, mattAmt: 0.4, paint: (cc, b) => { for (let row = 0; row < 7; row++) for (let i = 0; i < 4 + (row % 2); i++) { const x = 86 + i * 7 + (row % 2 ? -3.5 : 0), y = 98 + row * 7.5; smudge(cc, x, y + 2, 3.5, 2.5, 0.3); brush(cc, [[x - 2.6, y], [x, y + 3.6], [x + 2.6, y]], 1.6, TRACE, 'none'); } } });
        for (const s of [-1, 1]) talons(c, 100 + s * 8, 160, Math.PI / 2, 3, 9, '#2a1a0a', 0.5);
      } },
      { name: 'head', z: 2, parent: 'body', pivot: [100, 84], anim: { type: 'sway', amp: 0.07, speed: 0.25 }, react: { lunge: { dy: 6, s: 0.12 }, recoil: { rot: -0.2 } }, draw: (c) => {
        // the head with its horned ear-tufts
        const h = smooth([[100, 38], [114, 32], [134, 12], [134, 46], [132, 76], [114, 92], [100, 94], [86, 92], [68, 76], [66, 46], [66, 12], [86, 32]], 6);
        pane(c, h, tawny, { lead: 3.4, cuts: 0, mattAmt: 0.42, paint: (cc, b) => { plumage(cc, b, 7, Math.PI / 2, { w: 1, mattA: 0.3 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(cc, [[100 + s * (24 + i * 2), 36 - i * 5], [100 + s * (30 + i), 22 - i * 3]], 1, TRACE, 1); } });
        // facial discs: pale feathers radiating from the eyes, darker at the rim
        for (const s of [-1, 1]) pane(c, ellipse(100 + s * 15, 60, 17, 18), white, { lead: 2.2, cuts: 0, mattAmt: 0.2, paint: (cc) => { smudge(cc, 100 + s * 15, 60, 20, 20, 0); for (let i = 0; i < 22; i++) { const a = (i / 22) * TAU; line(cc, [[100 + s * 15 + Math.cos(a) * 10, 60 + Math.sin(a) * 10], [100 + s * 15 + Math.cos(a) * 17, 60 + Math.sin(a) * 18]], 1, 'rgba(40,18,8,0.7)', 1); } const g = cc.createRadialGradient(100 + s * 15, 60, 10, 100 + s * 15, 60, 18); g.addColorStop(0, 'rgba(38,18,8,0)'); g.addColorStop(1, 'rgba(38,18,8,0.5)'); cc.fillStyle = g; cc.fillRect(100 + s * 15 - 18, 42, 36, 36); } });
        // the great eyes, fixed and staring, the pupils shrunk to points
        for (const s of [-1, 1]) {
          const ex = 100 + s * 15, ey = 60;
          pane(c, ellipse(ex, ey, 8.6, 8.6), '#f2a818', { lead: 2.8, cuts: 0, light: 0.8, glow: 0.4, mattAmt: 0, model: 0, paint: (cc) => { cc.strokeStyle = 'rgba(120,50,8,0.7)'; cc.lineWidth = 0.7; for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; cc.beginPath(); cc.moveTo(ex + Math.cos(a) * 3, ey + Math.sin(a) * 3); cc.lineTo(ex + Math.cos(a) * 7.6, ey + Math.sin(a) * 7.6); cc.stroke(); } dot(cc, ex, ey, 2.3, '#080402'); dot(cc, ex - 1.6, ey - 2, 0.9, 'rgba(255,255,240,0.9)'); } });
          // heavy brows meeting in a V over the beak: a scowl, feathered
          const bp = [[100 + s * 2, 52], [100 + s * 12, 43], [100 + s * 30, 42]];
          brush(c, bp, 5, TRACE, 'end');
          for (let i = 0; i < 7; i++) { const t = i / 6, x = bp[0][0] + (bp[2][0] - bp[0][0]) * t, y = 52 - 10 * Math.sin(t * 1.6); line(c, [[x, y], [x + s * 3, y - 4]], 0.9, TRACE, 1); }
        }
        // the hooked beak, open on a held note
        pane(c, smooth([[94, 64], [106, 64], [104, 76], [100, 86], [97, 78]], 4), '#3a2a1a', { lead: 2, cuts: 0, paint: (cc) => scrape(cc, [[99, 66], [99.5, 78]], 1, 0.5) });
        pane(c, poly([[97, 82], [103, 82], [100, 90]]), '#a5121e', { lead: 1.4, cuts: 0 });
      } },
    ],
  };
}

// ─────────────── Fen Bat: a bat with a weeping human face ───────────────
export function fen_bat(tpl) {
  const J = P(tpl.element);
  const fur = '#4a3a4a', mem = '#5a2a6a', mem2 = '#7a3a7a', bone = '#2a1a2a', skin = '#c8b8b0';
  return {
    frame: frameFor(tpl, { kind: 'round', ground: false }), ground: 200, core: [100, 100], glow: J.glow, floating: true,
    parts: [
      { name: 'wingL', z: 0, parent: 'body', pivot: [90, 96], anim: { type: 'flap', amp: 0.28, speed: 1.3 }, react: { lunge: { rot: 0.3 } }, draw: (c) => batWing(c, [90, 96], [54, 64], [[14, 70], [18, 104], [36, 130], [60, 132]], { membrane: mem, membrane2: mem2, bone, armW: 6, root: [90, 124] }) },
      { name: 'wingR', z: 0, parent: 'body', pivot: [110, 96], anim: { type: 'flap', amp: -0.28, speed: 1.3 }, react: { lunge: { rot: -0.3 } }, draw: (c) => batWing(c, [110, 96], [146, 64], [[186, 70], [182, 104], [164, 130], [140, 132]], { membrane: mem, membrane2: mem2, bone, armW: 6, root: [110, 124] }) },
      { name: 'body', z: 1, pivot: [100, 100], anim: { type: 'bob', amp: 3, speed: 0.65 }, react: { lunge: { dx: -10, dy: 6, s: 0.1 }, recoil: { rot: -0.15, dy: -6 } }, draw: (c) => {
        pane(c, smooth([[88, 96], [112, 96], [116, 124], [106, 146], [94, 146], [84, 124]], 5), fur, { lead: 2.8, mattAmt: 0.45, paint: (cc, b) => furStrokes(cc, b, { angle: Math.PI / 2, len: 5, n: 18, seed: 4 }) });
        for (const s of [-1, 1]) talons(c, 100 + s * 6, 146, Math.PI / 2, 3, 6, bone, 0.4);
        // the ears and the human face
        for (const s of [-1, 1]) pane(c, poly([[100 + s * 6, 74], [100 + s * 22, 50], [100 + s * 18, 80]]), fur, { lead: 2, paint: (cc) => brush(cc, [[100 + s * 10, 74], [100 + s * 18, 60]], 1, TRACE_S) });
        face(c, 100, 84, { rx: 13, ry: 17, skin, eyes: 'stare', eyeCol: '#3a1a3a', mouth: 'wail', brow: 1, hollow: 0.6, lead: 2.4 });
        // tears in clear glass
        for (const s of [-1, 1]) pane(c, taper([[100 + s * 6, 84], [100 + s * 7, 92], [100 + s * 6, 98]], [2.4, 1.6], 4), '#d8f0ff', { lead: 1, tex: false, light: 0.5 });
        fangs(c, [[97, 95], [103, 95]], 2, true, '#fff');
      } },
    ],
  };
}

// ─────────────── Mothling: a death's-head moth as large as a hound ───────────────
export function mothling(tpl) {
  const J = P(tpl.element);
  const w1 = '#6a4a2a', w2 = '#8a6a3a', hind = '#c88a1a', body = '#3a2a24', bone = '#e8dcc0';
  const wing = (s, fore) => (c) => {
    const pts = fore ? [[100 + s * 8, 92], [100 + s * 50, 50], [100 + s * 86, 56], [100 + s * 78, 92], [100 + s * 12, 110]] : [[100 + s * 8, 112], [100 + s * 56, 108], [100 + s * 70, 138], [100 + s * 44, 158], [100 + s * 10, 128]];
    pane(c, smooth(pts, 5), fore ? w1 : hind, { lead: 3, mattDir: [s, 0.3], mattAmt: 0.42, paint: (cc, b) => { if (fore) { for (let i = 0; i < 5; i++) brush(cc, [[100 + s * 10, 96], [100 + s * (40 + i * 9), 56 + i * 8]], 0.9, TRACE_S); } else { for (let i = 0; i < 4; i++) brush(cc, [[100 + s * 14, 120], [100 + s * (30 + i * 10), 150 - i * 8]], 0.9, TRACE_S); hatch(cc, b, 0.3, 6, 1.6, 'rgba(30,14,6,0.55)'); } } });
    if (fore) { cut(c, [[100 + s * 20, 100], [100 + s * 60, 70]], 2, 3); eyeSpot(c, 100 + s * 60, 78, 11, ['#2a52b0', '#e8dcc0'], -s); pane(c, smooth([[100 + s * 70, 56], [100 + s * 86, 58], [100 + s * 80, 72]], 3), w2, { lead: 1.8 }); }
    else eyeSpot(c, 100 + s * 46, 134, 7, ['#1a1a1a', '#e0b030'], -s);
  };
  return {
    frame: frameFor(tpl, { kind: 'round', ground: false }), ground: 200, core: [100, 104], glow: J.glow, floating: true,
    parts: [
      { name: 'hindL', z: 0, parent: 'body', pivot: [94, 116], anim: { type: 'flap', amp: 0.12, speed: 0.9, phase: 0.3 }, draw: wing(-1, false) },
      { name: 'hindR', z: 0, parent: 'body', pivot: [106, 116], anim: { type: 'flap', amp: -0.12, speed: 0.9, phase: 0.3 }, draw: wing(1, false) },
      { name: 'foreL', z: 1, parent: 'body', pivot: [94, 96], anim: { type: 'flap', amp: 0.16, speed: 0.9 }, react: { lunge: { rot: 0.3 } }, draw: wing(-1, true) },
      { name: 'foreR', z: 1, parent: 'body', pivot: [106, 96], anim: { type: 'flap', amp: -0.16, speed: 0.9 }, react: { lunge: { rot: -0.3 } }, draw: wing(1, true) },
      { name: 'body', z: 2, pivot: [100, 110], anim: { type: 'drift', amp: 3, speed: 0.35 }, react: { lunge: { dy: 8, s: 0.1 }, recoil: { rot: -0.1, dy: -6 } }, draw: (c) => {
        // abdomen, banded amber and black
        pane(c, taper([[100, 116], [100, 140], [100, 164]], [16, 6], 6), hind, { lead: 2.6, paint: (cc, b) => { for (let i = 0; i < 5; i++) { cc.fillStyle = TRACE; cc.fillRect(b.x, b.y + 4 + i * 9, b.w, 3); } } });
        // the thorax with its skull
        pane(c, ellipse(100, 100, 13, 16), body, { lead: 2.8, paint: (cc, b) => furStrokes(cc, b, { angle: Math.PI / 2, len: 4, n: 14, seed: 5, col: 'rgba(200,180,150,0.4)' }) });
        pane(c, smooth([[92, 92], [108, 92], [109, 102], [104, 110], [96, 110], [91, 102]], 4), bone, { lead: 1.8, paint: (cc) => { dot(cc, 96.5, 99, 2.2, TRACE); dot(cc, 103.5, 99, 2.2, TRACE); line(cc, [[100, 103], [100, 105]], 1, TRACE, 1); for (let i = -1; i <= 1; i++) line(cc, [[100 + i * 2, 107], [100 + i * 2, 109.5]], 0.6, TRACE, 1); } });
        // head, eyes, feathered antennae
        pane(c, ellipse(100, 80, 9, 7), body, { lead: 2.2 });
        for (const s of [-1, 1]) { eyeG(c, 100 + s * 6, 79, 3.4, { color: '#e83a2a', round: true }); const q = [[100 + s * 4, 74], [100 + s * 14, 56], [100 + s * 26, 46]]; pane(c, taper(q, [2, 1], 5), body, { lead: 1, tex: false }); for (let i = 1; i < 6; i++) { const t = i / 6, x = q[0][0] + (q[2][0] - q[0][0]) * t, y = q[0][1] + (q[2][1] - q[0][1]) * t; brush(c, [[x, y], [x + s * 4, y + 3]], 1, '#6a4a2a'); brush(c, [[x, y], [x - s * 1, y - 5]], 1, '#6a4a2a'); } }
      } },
    ],
  };
}

// ─────────────── Grave Spider: a shroud-spinner with a skull upon its back, hung in a web of lead ───────────────
export function grave_spider(tpl) {
  const J = P(tpl.element);
  const body = '#2a2230', body2 = '#3a3044', bone = '#e0d8c4', silk = '#d8d8e8';
  const legs = (s) => (c) => {
    for (let i = 0; i < 4; i++) {
      const a = -0.9 + i * 0.6, hip = [100 + s * 10, 104 + i * 6];
      const knee = [100 + s * (36 + i * 4), 70 + i * 22 - 18];
      const foot = [100 + s * (60 + (i % 2) * 8), 92 + i * 26 - 8];
      pane(c, taper([hip, knee], [6, 4.4], 3), i % 2 ? body : body2, { lead: 2, paint: (cc) => scrape(cc, [hip, knee], 0.7, 0.4) });
      pane(c, taper([knee, foot], [4.4, 1.2], 3), i % 2 ? body2 : body, { lead: 1.8 });
      dot(c, knee[0], knee[1], 2, '#a5121e');
      void a;
    }
  };
  return {
    frame: frameFor(tpl, { kind: 'round', ground: false }), ground: 200, core: [100, 112], glow: J.glow, floating: true,
    parts: [
      // the web: silk threads leaded like tracery
      { name: 'web', z: 0, pivot: [100, 100], draw: (c) => {
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; pane(c, taper([[100, 100], [100 + Math.cos(a) * 80, 100 + Math.sin(a) * 80]], [1.6, 1.6], 2), silk, { lead: 1, tex: false, light: 0.4, mattAmt: 0 }); }
        for (const r of [26, 46, 66]) { const q = []; for (let i = 0; i <= 8; i++) { const a = (i / 8) * TAU + 0.2; q.push([100 + Math.cos(a) * r, 100 + Math.sin(a) * r]); } pane(c, taper(q, [1.4, 1.4], 2, false), silk, { lead: 0.9, tex: false, light: 0.4, mattAmt: 0 }); }
      } },
      { name: 'thread', z: 1, pivot: [100, 14], anim: { type: 'sway', amp: 0.04, speed: 0.4 }, draw: (c) => { pane(c, taper([[100, 14], [100, 92]], [1.8, 1.8], 2), silk, { lead: 1, tex: false, light: 0.4 }); } },
      { name: 'legsL', z: 2, parent: 'body', pivot: [90, 110], anim: { type: 'sway', amp: 0.05, speed: 0.9 }, react: { lunge: { rot: 0.2 } }, draw: legs(-1) },
      { name: 'legsR', z: 2, parent: 'body', pivot: [110, 110], anim: { type: 'sway', amp: -0.05, speed: 0.9 }, react: { lunge: { rot: -0.2 } }, draw: legs(1) },
      { name: 'body', z: 3, pivot: [100, 96], anim: { type: 'swaybob', amp: 0.04, speed: 0.4, bob: 2 }, react: { lunge: { dy: 14, s: 0.12 }, recoil: { dy: -8, rot: -0.1 } }, draw: (c) => {
        // the abdomen, swollen, carrying a skull in bone-white glass
        pane(c, ellipse(100, 136, 24, 28), body2, { lead: 3, mattAmt: 0.45, paint: (cc, b) => furStrokes(cc, b, { angle: Math.PI / 2, len: 4, n: 16, seed: 9, col: 'rgba(200,190,220,0.25)' }) });
        pane(c, smooth([[88, 124], [112, 124], [114, 140], [108, 152], [92, 152], [86, 140]], 5), bone, { lead: 2, paint: (cc) => { for (const s of [-1, 1]) { cc.fillStyle = '#0a0606'; cc.beginPath(); cc.ellipse(100 + s * 6, 136, 4, 4.6, 0, 0, TAU); cc.fill(); } cc.fillStyle = '#0a0606'; cc.beginPath(); cc.moveTo(100, 142); cc.lineTo(97, 147); cc.lineTo(103, 147); cc.fill(); for (let i = -2; i <= 2; i++) line(cc, [[100 + i * 2.4, 149], [100 + i * 2.4, 152]], 0.8, TRACE, 1); } });
        // cephalothorax, eight red eyes, fangs
        pane(c, ellipse(100, 102, 14, 13), body, { lead: 2.8, mattAmt: 0.4 });
        for (let i = 0; i < 8; i++) { const x = 100 + (i % 4 - 1.5) * 5, y = 96 + Math.floor(i / 4) * 5; eyeG(c, x, y, i % 4 === 1 || i % 4 === 2 ? 2.4 : 1.7, { color: '#ff3a2a', round: true, pupilR: 0.2 }); }
        fangs(c, [[95, 112], [105, 112]], 5, true, '#d8d0c0', 0.4);
      } },
    ],
  };
}

// ─────────────── AURIVANE: the six-winged seraph of the Sunspire, eyes in every feather ───────────────
export function seraph(tpl) {
  const J = P(tpl.element);
  const gold = '#d6a01e', gold2 = '#e8b83a', ruby = '#b4142a', ruby2 = '#d0283c', cobalt = '#1c48a8', white = '#f4ecd0';
  const F = frameFor(tpl, { r: 90, cy: 104, kind: 'foil', ground: false, frame: { bg: '#163c94' }, gaps: [[-2.95, -2.2], [-0.95, -0.2], [2.2, 2.95], [0.2, 0.95]] });
  const eyedWing = (root, a0, a1, n, len, w, cols) => (c) => fanWing(c, root, a0, a1, n, len, w, cols, true);
  return {
    frame: F, ground: 206, core: [100, 100], glow: '#ffe9a0', boss: true, bodyScale: 1.2, bodyOrigin: [100, 104], floating: true,
    parts: [
      // the wheel within a wheel: rings of gold, studded with eyes
      { name: 'wheel', z: 0, pivot: [100, 100], anim: { type: 'spin', amp: 0.15, speed: 0.06 }, draw: (c) => {
        ring(c, 100, 100, 56, 7, gold, { lead: 2.2, paint: (cc) => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; dot(cc, 100 + Math.cos(a) * 56, 100 + Math.sin(a) * 56, 1.4, TRACE); } } });
        for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU; eyeG(c, 100 + Math.cos(a) * 56, 100 + Math.sin(a) * 56, 4.6, { color: '#7ad8ff', angle: a + Math.PI / 2, browTilt: 0 }); }
        ring(c, 100, 100, 42, 5, gold2, { lead: 2 });
        for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; pane(c, poly([[100 + Math.cos(a - 0.08) * 45, 100 + Math.sin(a - 0.08) * 45], [100 + Math.cos(a) * 60, 100 + Math.sin(a) * 60], [100 + Math.cos(a + 0.08) * 45, 100 + Math.sin(a + 0.08) * 45]]), i % 2 ? '#f7c43a' : '#f09a1a', { lead: 1.2, tex: false, light: 0.4 }); }
      } },
      // two wings crossed below over the feet, two outstretched, two crossed above over the face
      // the four lesser wings (crossed below over the feet, crossed above) baked as one piece: they barely stir
      { name: 'wingsX', z: 1, parent: 'body', pivot: [100, 108], anim: { type: 'breathe', amp: 0.02, speed: 0.35 }, react: { recoil: { s: -0.03 } }, draw: (c) => { (eyedWing([94, 122], 2.0, 1.25, 5, 66, 13, [cobalt, shade(cobalt, 0.18)]))(c); (eyedWing([106, 122], 1.14, 1.89, 5, 66, 13, [cobalt, shade(cobalt, 0.18)]))(c); (eyedWing([92, 92], -1.15, -1.9, 5, 70, 13, [ruby2, gold]))(c); (eyedWing([108, 92], -1.99, -1.24, 5, 70, 13, [ruby2, gold]))(c); } },
      { name: 'wingML', z: 2, parent: 'body', pivot: [90, 100], anim: { type: 'flap', amp: 0.14, speed: 0.4 }, react: { lunge: { rot: 0.2 }, recoil: { rot: -0.15 } }, draw: eyedWing([88, 104], -2.75, -3.6, 6, 92, 15, [ruby, ruby2]) },
      { name: 'wingMR', z: 2, parent: 'body', pivot: [110, 100], anim: { type: 'flap', amp: -0.14, speed: 0.4 }, react: { lunge: { rot: -0.2 }, recoil: { rot: 0.15 } }, draw: eyedWing([112, 104], -0.39, 0.46, 6, 92, 15, [ruby, ruby2]) },
      { name: 'body', z: 3, pivot: [100, 110], anim: { type: 'swaybob', amp: 0.02, speed: 0.3, bob: 2 }, react: { lunge: { dy: 8, s: 0.08 }, recoil: { rot: -0.05, dy: -6 } }, draw: (c) => {
        // the face: a golden mask, calm, burning eyes, flames for a beard
        flames(c, [100, 132], 22, 30, 5, ['#f7c43a', '#f09a1a', '#fff1a8', '#e8501a'], 3);
        face(c, 100, 106, { rx: 17, ry: 21, skin: gold, eyes: 'glow', eyeCol: '#bfe8ff', extra: 2, brow: 0.1, lids: 0.85, mouth: 'grim', lines: 0.1, lead: 3 });
        ring(c, 100, 106, 24, 4, white, { lead: 1.8 });
      } },
    ],
  };
}

// ─────────────── MOTHER NOCTURNE: the first Grave-Warden, now a veiled queen of moths ───────────────
// a lidded eye painted on a wing, as if the moth had stolen it: bone ring, almond white, a heavy lid, lashes
const lidEye = (c, x, y, r, ang, iris = '#7a1426') => {
  pane(c, ellipse(x, y, r * 1.25, r * 0.95, ang), '#d8ccb4', { lead: Math.max(1.4, r * 0.14), cuts: 0, mattAmt: 0.3, light: 0.4, paint: (cc) => {
    cc.save(); cc.translate(x, y); cc.rotate(ang);
    const al = new Path2D(); al.moveTo(-r, r * 0.1); al.quadraticCurveTo(-r * 0.1, -r * 1.05, r, -r * 0.05); al.quadraticCurveTo(r * 0.05, r * 0.85, -r, r * 0.1); al.closePath();
    cc.fillStyle = '#f4eee0'; cc.fill(al); cc.save(); cc.clip(al);
    const lg = cc.createLinearGradient(0, -r, 0, r * 0.3); lg.addColorStop(0, 'rgba(60,30,20,0.55)'); lg.addColorStop(1, 'rgba(60,30,20,0)'); cc.fillStyle = lg; cc.fill(al);
    cc.fillStyle = iris; cc.beginPath(); cc.arc(-r * 0.05, r * 0.02, r * 0.46, 0, TAU); cc.fill();
    cc.fillStyle = '#0a0404'; cc.beginPath(); cc.arc(-r * 0.05, r * 0.02, r * 0.22, 0, TAU); cc.fill();
    cc.fillStyle = 'rgba(255,250,240,0.9)'; cc.beginPath(); cc.arc(-r * 0.2, -r * 0.14, r * 0.09, 0, TAU); cc.fill();
    cc.restore();
    brush(cc, [[-r, r * 0.1], [-r * 0.1, -r * 0.62], [r, -r * 0.05]], r * 0.3, TRACE, 'both');
    line(cc, [[-r * 0.8, -r * 0.4], [-r * 0.1, -r * 0.86], [r * 0.9, -r * 0.35]], r * 0.09, 'rgba(36,16,6,0.8)');
    line(cc, [[-r * 0.6, r * 0.42], [0, r * 0.52], [r, -r * 0.05]], r * 0.08, 'rgba(36,16,6,0.8)');
    for (let i = 0; i < 7; i++) { const t = 0.12 + i * 0.13, px = -r + 2 * r * t, py = -r * 0.62 * Math.sin(Math.PI * t) - r * 0.05; line(cc, [[px, py], [px + (t - 0.5) * r * 0.5, py - r * 0.34]], r * 0.07, TRACE, 1); }
    brush(cc, [[-r * 1.1, -r * 0.78], [0, -r * 1.12], [r * 1.05, -r * 0.7]], r * 0.22, TRACE, 'both');
    cc.restore();
  } });
};

// ─────────────── Mother Nocturne: a veiled, crowned woman's face on a moth's furred body, her wings full of eyes ───────────────
export function moth_queen(tpl) {
  const J = P(tpl.element);
  const WC = ['#3a1c4c', '#56245e', '#26163a', '#64244a', '#40205a', '#4a4256'], fur = '#2a2026', fur2 = '#3a2a30', plume = '#a89a8a', veil = '#1c2034', skin = '#d8d0cc', gold = '#d6a01e', bone = '#e8dcc0';
  const F = frameFor(tpl, { r: 92, cy: 104, kind: 'quatre', ground: false, frame: { bg: '#141824' }, gaps: [[-2.8, -2.0], [-1.1, -0.35], [2.1, 2.9], [0.25, 1.0]] });
  // one wing (fore and hind together) cut along its veins into pieces of different glass
  const wing = (s) => (c) => {
    const R = [100 + s * 12, 108];
    const raw = spline([[100 + s * 16, 86], [100 + s * 40, 44], [100 + s * 76, 16], [100 + s * 108, 14], [100 + s * 116, 44], [100 + s * 104, 80], [100 + s * 108, 98], [100 + s * 92, 112], [100 + s * 100, 140], [100 + s * 86, 170], [100 + s * 60, 188], [100 + s * 34, 176], [100 + s * 18, 140]], 8);
    // a scalloped outer edge
    const E = raw.map((p, i) => { if (i < 8 || i > raw.length - 6) return p; const q = raw[Math.min(raw.length - 1, i + 1)], o = raw[i - 1], dx = q[0] - o[0], dy = q[1] - o[1], L = Math.hypot(dx, dy) || 1, b = Math.abs(Math.sin(i * 0.55)) * 3.2; return [p[0] - (dy / L) * b * s, p[1] + (dx / L) * b * s]; });
    const N = 8, step = (E.length - 1) / N;
    const ash = (cc) => {
      for (const [rad, col, w] of [[44, 'rgba(232,222,240,0.5)', 1.6], [80, 'rgba(232,222,240,0.42)', 1.4], [48, TRACE, 1.2]]) { const q = []; for (let i = 0; i <= 40; i++) { const an = -Math.PI / 2 - s * 0.1 + s * (i / 40) * Math.PI * 1.1, rr = rad + (i % 2 ? 5 : -2); q.push([R[0] + Math.cos(an) * rr, R[1] + Math.sin(an) * rr]); } line(cc, q, w, col, 1); }
    };
    for (let k = 0; k < N; k++) {
      const seg = E.slice(Math.round(k * step), Math.round((k + 1) * step) + 1);
      pane(c, poly([R, ...seg]), WC[(k * 3) % WC.length], { lead: 2.6, cuts: 0, mattDir: [-s, 0.1], mattAmt: 0.5, light: 0.3, glow: 0.12, lightAt: [s > 0 ? 0.7 : 0.3, 0.4], paint: (cc, b) => {
        const r = makeRng(40 + k);
        for (let i = 0; i < 40; i++) dot(cc, b.x + r() * b.w, b.y + r() * b.h, 0.5 + r() * 0.7, `rgba(${r() < 0.5 ? '230,220,240' : '20,10,20'},${0.25 + r() * 0.25})`);
        const m = seg[seg.length >> 1]; line(cc, [R, [(R[0] + m[0]) / 2, (R[1] + m[1]) / 2 + 3], m], 0.9, TRACE_S);
        smudge(cc, R[0], R[1], 40, 40, 0.5);
        ash(cc);
      } });
    }
    lidEye(c, 100 + s * 70, 56, 15, s * -0.35);
    lidEye(c, 100 + s * 62, 152, 10, s * 0.4, '#2a4a1a');
    // death's-heads on the wing-tips
    pane(c, smooth([[100 + s * 98, 24], [100 + s * 108, 24], [100 + s * 109, 33], [100 + s * 103, 39], [100 + s * 97, 33]], 3), bone, { lead: 1.6, cuts: 0, paint: (cc) => { dot(cc, 100 + s * 100.5, 30, 1.8, TRACE); dot(cc, 100 + s * 105.5, 30, 1.8, TRACE); for (let i = 0; i < 3; i++) line(cc, [[100 + s * (100 + i * 2), 35], [100 + s * (100 + i * 2), 38]], 0.6, TRACE, 1); } });
  };
  return {
    frame: F, ground: 206, core: [100, 100], glow: J.glow, boss: true, bodyScale: 1.28, bodyOrigin: [100, 104], floating: true,
    parts: [
      { name: 'wingL', z: 0, parent: 'body', pivot: [94, 104], anim: { type: 'flap', amp: 0.07, speed: 0.35 }, react: { lunge: { rot: 0.18 }, recoil: { rot: -0.1 } }, draw: wing(-1) },
      { name: 'wingR', z: 0, parent: 'body', pivot: [106, 104], anim: { type: 'flap', amp: -0.07, speed: 0.35 }, react: { lunge: { rot: -0.18 }, recoil: { rot: 0.1 } }, draw: wing(1) },
      { name: 'abdomen', z: 1, parent: 'body', pivot: [100, 128], anim: { type: 'sway', amp: 0.05, speed: 0.4 }, react: { lunge: { rot: 0.08 }, recoil: { rot: -0.1 } }, draw: (c) => {
        // a long furred body in segments, each fringed with pale hair, curling at the tip
        const ctr = [[100, 126], [101, 146], [99, 166], [103, 186], [110, 202]];
        const q = spline(ctr, 6);
        for (let i = 7; i >= 0; i--) {
          const t = i / 8, p = q[Math.round(t * (q.length - 1))], w = 26 * (1 - t * 0.78);
          pane(c, ellipse(p[0], p[1] + 3, w / 2, 7.5 - t * 2.5), i % 2 ? fur : fur2, { lead: 2.2, cuts: 0, mattAmt: 0.4, model: 0.4, light: 0.18, glow: 0.05, paint: (cc, b) => { furStrokes(cc, b, { angle: Math.PI / 2, len: 4, n: 10, seed: 60 + i, col: 'rgba(225,215,235,0.4)' }); line(cc, [[b.x + 2, b.y + b.h * 0.75], [p[0], b.y + b.h + 1], [b.x + b.w - 2, b.y + b.h * 0.75]], 1, TRACE_S); } });
        }
      } },
      { name: 'body', z: 2, pivot: [100, 110], anim: { type: 'swaybob', amp: 0.015, speed: 0.3, bob: 2 }, react: { lunge: { dy: 10, s: 0.08 }, recoil: { rot: -0.05, dy: -6 } }, draw: (c) => {
        // the furred thorax, marked with a death's-head
        pane(c, smooth([[82, 92], [118, 92], [124, 112], [114, 132], [86, 132], [76, 112]], 6), fur, { lead: 3, cuts: 0, light: 0.18, glow: 0.05, paint: (cc, b) => furStrokes(cc, b, { angle: Math.PI / 2, len: 5, n: 34, seed: 8, col: 'rgba(220,210,240,0.38)' }) });
        pane(c, smooth([[92, 102], [108, 102], [112, 112], [106, 122], [100, 126], [94, 122], [88, 112]], 5), bone, { lead: 2, cuts: 0, mattAmt: 0.35, paint: (cc) => { pane(cc, ellipse(95, 111, 3.2, 3.6), '#120a10', { lead: 0.8, cuts: 0, model: 0, glow: 0, tex: false }); pane(cc, ellipse(105, 111, 3.2, 3.6), '#120a10', { lead: 0.8, cuts: 0, model: 0, glow: 0, tex: false }); brush(cc, [[100, 114], [99, 118]], 1.4, TRACE); for (let i = -2; i <= 2; i++) line(cc, [[100 + i * 2, 120], [100 + i * 2, 124]], 0.7, TRACE, 1); } });
        // thin arms, too many, clasped as if in prayer
        for (let k = 0; k < 3; k++) for (const s of [-1, 1]) pane(c, taper([[100 + s * 16, 98 + k * 10], [100 + s * 28, 108 + k * 10], [100 + s * 5, 116 + k * 6]], [3.4, 1.4], 5), skin, { lead: 1.4, cuts: 0, tex: false });
      } },
      { name: 'head', z: 3, parent: 'body', pivot: [100, 92], anim: { type: 'sway', amp: 0.025, speed: 0.25 }, react: { lunge: { dy: 6, s: 0.08 }, recoil: { rot: -0.1 } }, draw: (c) => {
        // feathered antennae rising from the crown, plumed like ferns
        for (const s of [-1, 1]) {
          const q = spline([[100 + s * 6, 40], [100 + s * 16, 12], [100 + s * 38, -6], [100 + s * 58, -4]], 6);
          for (let i = 2; i < q.length - 1; i++) { const p = q[i], t = i / (q.length - 1), L = 10 * Math.sin(Math.PI * Math.min(1, t * 1.1)) + 2; for (const side of [-1, 1]) pane(c, taper([p, [p[0] + side * 3 + s * L * 0.4, p[1] - side * L * 0.9 + 2]], [2.4, 0.8], 3, true), plume, { lead: 0.9, cuts: 0, model: 0, tex: false, glow: 0, mattAmt: 0.1 }); }
          pane(c, taper(q, [2.6, 1.2], 1), '#5a4a40', { lead: 1.2, cuts: 0, tex: false, model: 0 });
        }
        // the veil, falling to her shoulders
        pane(c, smooth([[100, 40], [122, 48], [132, 82], [128, 104], [100, 98], [72, 104], [68, 82], [78, 48]], 6), veil, { lead: 3, cuts: 2, mattDir: [0, 1], mattAmt: 0.45, paint: (cc, b) => { for (let i = 0; i < 7; i++) brush(cc, [[76 + i * 8, 56], [74 + i * 8.6, 80], [76 + i * 8.2, 102]], 1.1, 'rgba(200,190,220,0.3)', 'both'); } });
        face(c, 100, 72, { rx: 15, ry: 20, skin, eyes: 'stare', eyeCol: '#2a0a2a', iris: 0.8, brow: 0.9, lids: 0.2, mouth: 'grim', lines: 0.4, hollow: 0.7, lead: 2.4, paint: (cc, T, k) => {
          // a black net veil over the face
          cc.strokeStyle = 'rgba(20,14,30,0.4)'; cc.lineWidth = 0.6;
          for (let i = -6; i <= 6; i++) { cc.beginPath(); cc.moveTo(...T(i * 6 - 20, -32)); cc.lineTo(...T(i * 6 + 20, 32)); cc.stroke(); cc.beginPath(); cc.moveTo(...T(i * 6 + 20, -32)); cc.lineTo(...T(i * 6 - 20, 32)); cc.stroke(); }
        } });
        // her crown
        pane(c, poly([[84, 52], [85, 32], [92, 44], [100, 24], [108, 44], [115, 32], [116, 52]]), gold, { lead: 2.2, cuts: 0, paint: (cc) => { for (const x of [90, 100, 110]) dot(cc, x, 47, 1.9, '#a5121e'); } });
      } },
    ],
  };
}
