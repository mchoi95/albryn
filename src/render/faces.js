// Faces painted the way medieval glass-painters worked: a pale flesh glass, a smoky matt of
// iron-oxide paint badgered across it and scraped back for highlights, then strong dark trace
// lines — arched brows, heavy-lidded almond eyes, a nose drawn in one line from the brow, a small
// solemn mouth — and hair and beards cut into carved, curling locks.
//
// Two parts: paintFaceBase() is static (glass, matting, wrinkles, scars) and is baked into the
// portrait; paintFeatures() draws brows, eyes, nose and mouth for an expression, so battle
// portraits can blink, glance, wince and glare every frame.
import { shapeSmooth, shapePoly, shapeEllipse, glass } from './glass.js';
import { taperPath, sampleSpline, makeRng, makeCanvas, mix, shade, rgba, clamp } from './util.js';

// Face centre in portrait units (portrait window is 200×270); the head group is scaled around NECK.
export const FC = [100, 114];
export const NECK = [100, 152];
export const HEAD_SCALE = 1.2;

const TRACE = '#2a1408'; // iron-oxide trace: a warm brown-black, as on the Met's 15th-c. heads
const TAU = Math.PI * 2;

// ───────── per-hero faces ─────────
// age 0..1 · shape oval|long|square|round|heart · w width · long chin length
// browIn (+ raises the inner ends: weary/sorrowful; − lowers: stern/fierce) · arch · browW thickness · browOut
// lids heaviness 0..1 · open 0.5..1.2 · slant (+ outer corners up) · eyeW · gaze [x,y] · tilt (rad) · turn −1..1
// nose long|hooked|broad|fine|snub · mouthW · smile (+ up / − down) · lips thin|full · mouthY
// wrinkles: forehead, crow, fold (nasolabial), bags, frown · scars [{pts, kind}] · freckles · skin tint · iris colour
export const FACES = {
  caddoc: { age: 0.55, shape: 'square', w: 1.04, browIn: -2.2, arch: 0.6, browW: 2.8, lids: 0.55, open: 0.85, slant: -0.3, gaze: [0, 0], tilt: 0, turn: 0.15, nose: 'long', mouthW: 0.95, smile: -0.7, lips: 'thin',
    wrinkles: { forehead: 0.6, frown: 0.9, fold: 0.6, crow: 0.3 }, scars: [{ kind: 'burn', pts: [[14, 16], [20, 26], [12, 32]] }, { kind: 'cut', pts: [[-17, -16], [-12, -3]] }], mood: 'stern' },
  brannoc: { age: 0.6, shape: 'round', w: 1.12, browIn: 1.2, arch: 1.6, browW: 3, lids: 0.3, open: 0.8, slant: 0.2, gaze: [0, 0], tilt: 0.04, turn: -0.1, nose: 'broad', mouthW: 1.15, smile: 1.4, lips: 'full',
    wrinkles: { forehead: 0.5, crow: 0.9, fold: 0.8, bags: 0.4 }, cheeks: 0.5, mood: 'jovial' },
  ysolde: { age: 0.3, shape: 'long', w: 0.9, long: 0.6, browIn: -0.6, arch: 2.4, browW: 1.6, browOut: -1.2, lids: 0.5, open: 0.95, slant: 0.9, gaze: [0.8, 0], tilt: -0.05, turn: 0.25, nose: 'fine', mouthW: 0.8, smile: 0.5, lips: 'thin', asym: 0.4,
    wrinkles: {}, mood: 'knowing' },
  torvald: { age: 0.4, shape: 'long', w: 1.0, long: 0.3, browIn: -3.2, arch: -0.2, browW: 3.2, lids: 0.35, open: 1.05, slant: 0.4, gaze: [0, 0], tilt: 0.06, turn: -0.2, nose: 'hooked', mouthW: 1.05, smile: -1.2, lips: 'thin', snarl: 0.6,
    wrinkles: { frown: 1, fold: 0.5 }, scars: [{ kind: 'stitch', pts: [[6, -20], [12, -4], [16, 10]] }, { kind: 'cut', pts: [[-16, 14], [-8, 22]] }], mood: 'fierce' },
  maelis: { age: 0.25, shape: 'oval', w: 0.94, browIn: 1.0, arch: 2.0, browW: 1.5, lids: 0.95, open: 0.5, slant: -0.3, gaze: [0, 1], tilt: -0.1, turn: 0, nose: 'fine', mouthW: 0.75, smile: 0.2, lips: 'full',
    wrinkles: {}, mood: 'serene' },
  corvane: { age: 0.5, shape: 'square', w: 1.02, browIn: -1.2, arch: 0.4, browW: 2.6, lids: 0.6, open: 0.55, slant: -0.2, gaze: [-0.5, 0], tilt: 0, turn: -0.3, nose: 'long', mouthW: 0.9, smile: -0.4, lips: 'thin', stubble: 0.6,
    wrinkles: { forehead: 0.4, crow: 1, fold: 0.5 }, scars: [{ kind: 'cut', pts: [[8, 18], [14, 28]] }], mood: 'stoic' },
  isolt: { age: 0.12, shape: 'heart', w: 0.92, browIn: 1.4, arch: 2.2, browW: 1.3, lids: 0.15, open: 1.15, slant: 0.3, eyeW: 1.08, iris: 1.15, gaze: [0.2, -0.7], tilt: 0.12, turn: 0.1, nose: 'fine', mouthW: 0.7, smile: 0.4, lips: 'full',
    wrinkles: {}, iriscol: '#1a3a6a', mood: 'otherworldly' },
  dunmore: { age: 0.9, shape: 'long', w: 0.92, long: 0.8, browIn: 2.6, arch: 0.8, browW: 2.4, browOut: 1.6, lids: 0.85, open: 0.6, slant: -0.9, gaze: [-0.6, 0.6], tilt: -0.14, turn: -0.25, nose: 'long', mouthW: 0.85, smile: -1.1, lips: 'thin',
    wrinkles: { forehead: 1, crow: 0.8, fold: 1, bags: 1 }, hollow: 0.8, mood: 'weary' },
  wren: { age: 0.15, shape: 'heart', w: 0.9, browIn: -2.6, arch: 0.8, browW: 2, browOut: 0.4, lids: 0.3, open: 0.9, slant: 0.8, gaze: [0.95, -0.1], tilt: 0.08, turn: 0.35, nose: 'snub', mouthW: 0.75, smile: -0.5, lips: 'thin',
    wrinkles: { frown: 0.6 }, freckles: 1, mood: 'fierce' },
  bramwell: { age: 0.95, shape: 'round', w: 1.06, browIn: 1.6, arch: 2, browW: 2.6, browOut: 1, lids: 0.6, open: 0.5, slant: -0.4, gaze: [0, 0.2], tilt: 0.1, turn: 0.1, nose: 'broad', mouthW: 0.9, smile: 1.2, lips: 'full',
    wrinkles: { forehead: 1, crow: 1, fold: 0.7, bags: 0.8 }, ears: true, cheeks: 0.4, mood: 'kindly' },
  gerda: { age: 0.4, shape: 'square', w: 1.06, browIn: -1.6, arch: 0.6, browW: 2.6, lids: 0.4, open: 0.85, slant: 0.1, gaze: [0.3, 0], tilt: -0.04, turn: -0.15, nose: 'broad', mouthW: 0.95, smile: -0.3, lips: 'thin',
    wrinkles: { frown: 0.5, crow: 0.3 }, scars: [{ kind: 'cut', pts: [[-18, 4], [-10, 12]] }], cheeks: 0.4, mood: 'determined' },
  aldren: { age: 0.45, shape: 'square', w: 1.0, long: 0.4, browIn: -1.4, arch: 1.0, browW: 2.8, lids: 0.3, open: 1.0, slant: 0.6, gaze: [-0.3, -0.2], tilt: -0.06, turn: -0.1, nose: 'hooked', mouthW: 0.9, smile: 0, lips: 'thin', stubble: 0.8,
    wrinkles: { fold: 0.4, forehead: 0.2 }, iriscol: '#2a5a1a', mood: 'fey' },
  anselm: { age: 0.2, shape: 'square', w: 1.06, browIn: 1.2, arch: 2.2, browW: 2.6, stubble: 0.35, lids: 0.35, open: 0.95, slant: 0, gaze: [-0.4, -0.85], tilt: -0.12, turn: 0.2, nose: 'broad', mouthW: 0.85, smile: 0.6, lips: 'thin',
    wrinkles: {}, ears: true, cheeks: 0.5, mood: 'curious' },
  aurelia: { age: 0.3, shape: 'long', w: 0.92, long: 0.4, browIn: 0.2, arch: 2.6, browW: 1.4, browOut: -0.6, lids: 0.7, open: 0.8, slant: 0.5, gaze: [-0.75, 0.25], tilt: -0.07, turn: -0.25, nose: 'long', mouthW: 0.7, smile: -0.2, lips: 'full',
    wrinkles: {}, mood: 'noble' },
  orla: { age: 0.55, shape: 'round', w: 1.1, browIn: 1.0, arch: 2.4, browW: 2, lids: 0.2, open: 0.8, slant: -0.2, gaze: [0.3, 0], tilt: 0.12, turn: 0.2, nose: 'snub', mouthW: 1.1, smile: 2.2, lips: 'full',
    wrinkles: { crow: 0.9, fold: 0.8, forehead: 0.3 }, cheeks: 0.6, mood: 'merry' },
  godric: { age: 0.7, shape: 'square', w: 1.0, browIn: 1.0, arch: 1.0, browW: 2.6, lids: 0.6, open: 0.75, slant: -0.4, gaze: [0, -0.6], tilt: 0.05, turn: -0.2, nose: 'long', mouthW: 0.9, smile: 0.3, lips: 'thin',
    wrinkles: { forehead: 0.8, crow: 0.7, fold: 0.7, bags: 0.5 }, scars: [{ kind: 'cut', pts: [[15, -12], [18, -2]] }], mood: 'faithful' },
  morrow: { age: 0.45, shape: 'long', w: 0.88, long: 0.7, browIn: 2.6, arch: 1.0, browW: 1.6, lids: 0.9, open: 0.62, slant: -0.3, gaze: [0, 0.9], tilt: -0.08, turn: -0.15, nose: 'long', mouthW: 0.7, smile: -0.5, lips: 'thin',
    wrinkles: { bags: 0.7, fold: 0.4 }, hollow: 0.6, skinTint: '#e8e4e8', tear: 1, mood: 'mournful' },
  vespertine: { age: 0.3, shape: 'heart', w: 0.9, long: 0.3, browIn: -0.8, arch: 2.6, browW: 1.5, browOut: -1.4, lids: 0.75, open: 0.8, slant: 1.0, gaze: [-0.95, 0.1], tilt: 0.1, turn: -0.3, nose: 'fine', mouthW: 0.75, smile: 0.8, lips: 'full', asym: 0.9,
    wrinkles: {}, skinTint: '#ece4ee', iriscol: '#4a1a6a', mood: 'sly' },
  hob: { age: 0.5, shape: 'round', w: 1.1, browIn: 1.8, arch: 2.6, browW: 2.2, browOut: 0.4, lids: 0.2, open: 1.05, slant: 0.4, gaze: [0.85, 0.1], tilt: 0.16, turn: 0.3, nose: 'snub', mouthW: 1.3, smile: 2.2, lips: 'full', asym: 1.6,
    wrinkles: { crow: 1, fold: 1, forehead: 0.6 }, cheeks: 0.8, mood: 'grinning' },
  hallow: { age: 0.6, shape: 'long', w: 0.92, long: 0.5, browIn: -2.4, arch: 0.2, browW: 2.6, lids: 0.2, open: 0.9, slant: 0, gaze: [0, 0], tilt: 0, turn: 0, nose: 'long', mouthW: 0.9, smile: -1, lips: 'thin',
    wrinkles: { frown: 0.8, fold: 0.6 }, hollow: 1, scars: [{ kind: 'stitch', pts: [[-18, -18], [-10, 0], [-14, 20]] }, { kind: 'stitch', pts: [[12, 18], [20, 28]] }], iriscol: '#7dffa0', glowEyes: true, mood: 'grim' },
};
const DEFAULT = { age: 0.3, shape: 'oval', w: 1, long: 0, browIn: 0, arch: 1.2, browW: 2, browOut: 0, lids: 0.4, open: 0.9, slant: 0, eyeW: 1, iris: 1, gaze: [0, 0], tilt: 0, turn: 0, nose: 'long', mouthW: 0.85, smile: 0, lips: 'thin', mouthY: 0, wrinkles: {}, scars: [], asym: 0 };
export function faceSpec(hero) { return { ...DEFAULT, ...(FACES[hero.id] || {}), wrinkles: { ...(FACES[hero.id]?.wrinkles || {}) } }; }

// expressions: blink 0..1, gaze [x,y] (overrides), wince 0..1, fierce 0..1
export const NEUTRAL = { blink: 0, wince: 0, fierce: 0, gaze: null };

// ───────── geometry ─────────
function outline(sp) {
  const fw = 23 * sp.w, long = sp.long || 0;
  const jawK = { oval: 0.74, long: 0.66, square: 0.9, round: 0.86, heart: 0.56 }[sp.shape] || 0.74;
  const jaw = fw * jawK, chinY = 36 + long * 6;
  const chinW = sp.shape === 'square' ? jaw * 0.62 : sp.shape === 'round' ? jaw * 0.6 : jaw * 0.42;
  const half = [[0, -37], [fw * 0.72, -34], [fw * 0.97, -20], [fw, -3], [fw * (sp.shape === 'heart' ? 0.9 : 0.97), 10], [jaw, 23 + long * 2], [chinW, chinY - 2.5], [0, chinY]];
  const t = sp.turn || 0, k = (s) => 1 - s * t * 0.16; // s=+1 the side the face turns toward
  const pts = half.map(([x, y]) => [x * k(1), y]).concat(half.slice(1, -1).reverse().map(([x, y]) => [-x * k(-1), y]));
  return { pts, fw, jaw, chinY };
}
const P = (x, y) => [FC[0] + x, FC[1] + y];
const TK = 5.5; // how far a turned head shifts its features toward the far side

// soft smoky matt: an elliptical radial wash
function smudge(c, x, y, rx, ry, a, col = '60,28,12') {
  if (a <= 0) return;
  c.save();
  c.translate(FC[0] + x, FC[1] + y);
  c.scale(1, ry / rx);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
  g.addColorStop(0, `rgba(${col},${a})`);
  g.addColorStop(0.55, `rgba(${col},${a * 0.55})`);
  g.addColorStop(1, `rgba(${col},0)`);
  c.fillStyle = g;
  c.beginPath(); c.arc(0, 0, rx, 0, TAU); c.fill();
  c.restore();
}
function scrape(c, x, y, rx, ry, a) { smudge(c, x, y, rx, ry, a, '255,250,236'); }

// a tapered brush stroke through local points
function brush(c, pts, w, col = TRACE, taper = 'both') {
  const P2 = pts.map(([x, y]) => P(x, y));
  const fn = taper === 'both' ? (t) => w * (0.25 + 0.75 * Math.sin(Math.PI * t)) : taper === 'start' ? (t) => w * (0.25 + 0.75 * t) : taper === 'end' ? (t) => w * (1 - 0.75 * t) : () => w;
  c.fillStyle = col;
  c.fill(taperPath(P2, fn, 6));
}
function line(c, pts, w, col = TRACE) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath();
  const q = sampleSpline(pts.map(([x, y]) => P(x, y)), 5);
  c.moveTo(...q[0]);
  for (const p of q.slice(1)) c.lineTo(...p);
  c.stroke();
}

// The texture a badger brush and a stippling brush leave in the matt: fine dark specks, faint
// vertical striations where the hairs dragged, and pin-pricks scratched back to clear glass.
// The tile is in portrait units (×4), so it scales with the portrait.
let MATT_TEX = null;
function mattTexture(c) {
  if (!MATT_TEX) {
    const N = 384, t = makeCanvas(N, N), x = t.getContext('2d'), r = makeRng(1291);
    for (let i = 0; i < 260; i++) { // badger striations
      const px = r() * N, py = r() * N, L = 10 + r() * 34;
      x.strokeStyle = `rgba(60,30,14,${0.04 + r() * 0.07})`; x.lineWidth = 0.8 + r() * 1.6;
      x.beginPath(); x.moveTo(px, py); x.quadraticCurveTo(px + (r() - 0.5) * 4, py + L / 2, px + (r() - 0.5) * 6, py + L); x.stroke();
    }
    for (let i = 0; i < 5200; i++) { // stipple
      const a = 0.04 + r() * 0.08;
      x.fillStyle = `rgba(50,24,10,${a})`; x.beginPath(); x.arc(r() * N, r() * N, 0.5 + r() * 0.8, 0, TAU); x.fill();
    }
    for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(255,248,232,${0.08 + r() * 0.14})`; x.beginPath(); x.arc(r() * N, r() * N, 0.4 + r() * 0.6, 0, TAU); x.fill(); }
    MATT_TEX = t;
  }
  const pat = c.createPattern(MATT_TEX, 'repeat');
  if (pat.setTransform) pat.setTransform(new DOMMatrix().scale(0.25));
  return pat;
}

// ───────── static base: glass, matt, wrinkles, scars ─────────
export function paintFaceBase(c, sp, skin) {
  const o = outline(sp);
  const tint = sp.skinTint || skin;
  const age = sp.age, W = sp.wrinkles;
  const tx = sp.turn * TK;
  // ears (behind the face)
  if (sp.ears) for (const s of [-1, 1]) glass(c, shapeSmooth([P(s * o.fw * 0.94, -8), P(s * (o.fw + 5), -6), P(s * (o.fw + 5.5), 6), P(s * (o.fw + 1), 12), P(s * o.fw * 0.92, 8)], 0.45), { color: shade(tint, -0.08), pieces: 1, lead: 2.2, lightAmt: 0.2, edgeDark: 0.3, grain: false, paint: (cc) => line(cc, [[s * (o.fw + 2), -3], [s * (o.fw + 3.5), 3], [s * (o.fw + 1.5), 7]], 1, 'rgba(40,18,8,0.7)') });
  // neck
  glass(c, shapePoly([P(-10, 26), P(10, 26), P(12, 56), P(-12, 56)]), { color: shade(tint, -0.14), pieces: 1, lead: 2.4, lightAmt: 0.15, edgeDark: 0.35, grain: false,
    paint: (cc) => { smudge(cc, 0, 34, 14, 7, 0.45); if (age > 0.6) line(cc, [[-4, 38], [-2, 50]], 0.8, 'rgba(40,18,8,0.5)'); } });
  glass(c, shapeSmooth(o.pts.map(([x, y]) => P(x, y)), 0.5), {
    color: tint, pieces: 1, lead: 2.0, lightAmt: 0.22, light: [0.45, 0.3], edgeDark: 0.22, grain: true, grainAmt: 0.22, streakAmt: 0.15, hueVary: 0, vary: 0,
    paint: (cc) => {
      // the matt: a thin wash all over, deeper toward the edges, then badgered into the hollows
      cc.fillStyle = 'rgba(70,34,16,0.09)'; cc.fillRect(40, 60, 120, 110);
      // the shadow side of a turned head
      const sh = sp.turn >= 0 ? -1 : 1;
      smudge(cc, sh * o.fw * 0.8, 4, o.fw * 0.7, 34, 0.13 + Math.abs(sp.turn) * 0.18);
      for (const s of [-1, 1]) {
        smudge(cc, s * o.fw * 0.92, -14, 10, 18, 0.22 + age * 0.1);   // temples
        smudge(cc, s * 11 + tx, -4.5, 11.5, 7.5, 0.42 + age * 0.14 + sp.lids * 0.1);
        smudge(cc, s * 5.5 + tx, -6, 4, 6, 0.3); // sockets under the brow
        smudge(cc, s * (o.jaw * 0.92), 18, 9, 14, 0.26 + (sp.hollow || 0) * 0.26 + age * 0.1); // cheek hollows
        if (sp.hollow) smudge(cc, s * o.fw * 0.62, 10, 6, 9, sp.hollow * 0.22);
      }
      const ns = sp.turn >= 0 ? -1 : 1; // shadow side of the nose
      smudge(cc, ns * 4.8 + tx, 3, 4.2, 12, 0.42);
      smudge(cc, tx, 16.5, 7, 3, 0.42);           // under the nose
      smudge(cc, tx, 28.5, 7, 2.8, 0.4);           // under the lower lip
      smudge(cc, 0, o.chinY - 2, o.jaw * 0.7, 4, 0.18); // jaw
      if (sp.stubble) { smudge(cc, 0, 24, o.jaw * 1.05, 12, sp.stubble * 0.28, '40,26,18'); for (let i = 0; i < 70 * sp.stubble; i++) { const rng = Math.sin(i * 91.7) * 0.5 + 0.5, r2 = Math.sin(i * 37.3) * 0.5 + 0.5; const x = (rng - 0.5) * o.jaw * 2, y = 14 + r2 * (o.chinY - 14); cc.fillStyle = 'rgba(40,22,12,0.5)'; cc.fillRect(FC[0] + x, FC[1] + y, 0.6, 0.6); } }
      if (sp.cheeks) for (const s of [-1, 1]) smudge(cc, s * o.fw * 0.55, 10, 7, 5, sp.cheeks * 0.2, '190,60,50');
      // the highlights scraped back out of the matt
      scrape(cc, tx * 0.5, -22, 12, 7, 0.55);
      scrape(cc, tx + (sp.turn >= 0 ? 1.4 : -1.4), 1, 2.2, 10, 0.6);
      for (const s of [-1, 1]) scrape(cc, s * o.fw * 0.5 + tx, 5, 6.5, 3.4, 0.45);
      scrape(cc, tx, o.chinY - 6, 5, 3, 0.3);
      // wrinkles
      const wl = 'rgba(40,18,8,0.55)';
      if (W.forehead) for (let i = 0; i < 1 + Math.round(W.forehead * 2); i++) line(cc, [[-12 + i * 1.5, -21 - i * 4.2], [0, -22.5 - i * 4.2 - W.forehead], [12 - i * 1.5, -21 - i * 4.2]], 0.7 + W.forehead * 0.3, wl);
      if (W.frown) for (const s of [-1, 1]) line(cc, [[s * 2.4 + tx, -12], [s * 2.0 + tx, -5.5]], 0.6 + W.frown * 0.5, wl);
      if (W.fold) for (const s of [-1, 1]) line(cc, [[s * 6.5 + tx, 12], [s * (9.5 + W.fold) + tx, 20], [s * (9 + W.fold) + tx, 27]], 0.6 + W.fold * 0.5, wl);
      if (W.bags) for (const s of [-1, 1]) line(cc, [[s * 7 + tx, 3.5], [s * 11 + tx, 5 + W.bags], [s * 15.5 + tx, 3]], 0.5 + W.bags * 0.4, wl);
      if (W.crow) for (const s of [-1, 1]) for (let k = 0; k < 3; k++) line(cc, [[s * 18.5 + tx, -3 + k * 2.6], [s * (21.5 + W.crow * 1.5) + tx, -4.5 + k * 3.6]], 0.45 + W.crow * 0.25, wl);
      // scars
      for (const sc of sp.scars || []) {
        if (sc.kind === 'burn') {
          const q = sampleSpline(sc.pts.map(([x, y]) => [x, y]), 4);
          for (let i = 0; i < q.length; i++) { smudge(cc, q[i][0], q[i][1], 4.5, 3.6, 0.26, '120,40,20'); if (i % 2) line(cc, [[q[i][0] - 2, q[i][1] - 1], [q[i][0] + 1.5, q[i][1] + 1.2], [q[i][0] + 2.5, q[i][1] - 1]], 0.6, 'rgba(60,20,10,0.6)'); }
        } else {
          line(cc, sc.pts.map(([x, y]) => [x + 0.7, y + 0.4]), 1.6, 'rgba(255,246,230,0.55)');
          line(cc, sc.pts, 1.0, 'rgba(70,20,12,0.85)');
          if (sc.kind === 'stitch') {
            const q = sampleSpline(sc.pts.map(([x, y]) => P(x, y)), 4);
            cc.strokeStyle = 'rgba(30,14,8,0.85)'; cc.lineWidth = 0.7;
            for (let i = 1; i < q.length - 1; i++) { const dx = q[i + 1][0] - q[i - 1][0], dy = q[i + 1][1] - q[i - 1][1], L = Math.hypot(dx, dy) || 1; cc.beginPath(); cc.moveTo(q[i][0] - (dy / L) * 2.4, q[i][1] + (dx / L) * 2.4); cc.lineTo(q[i][0] + (dy / L) * 2.4, q[i][1] - (dx / L) * 2.4); cc.stroke(); }
          }
        }
      }
      if (sp.freckles) { const r = makeRng(7); for (let i = 0; i < 26; i++) { const s = r() < 0.5 ? -1 : 1; const x = s * (3 + r() * 13) + tx, y = 2 + r() * 9; cc.fillStyle = 'rgba(110,50,20,0.55)'; cc.beginPath(); cc.arc(FC[0] + x, FC[1] + y, 0.45 + r() * 0.35, 0, TAU); cc.fill(); } }
      // texture of the brushes in the matt
      cc.save(); cc.fillStyle = mattTexture(cc); cc.globalAlpha = 0.75; cc.fillRect(FC[0] - 40, FC[1] - 50, 80, 100); cc.restore();
      // hatching: fine parallel strokes following the cheek on the shadow side, and under the brows
      {
        const hs = sp.turn >= 0 ? -1 : 1, ha = 0.22 + age * 0.12;
        for (let k = 0; k < 7; k++) {
          const yy = -8 + k * 4.2;
          line(cc, [[hs * (o.fw * 0.94 - 1), yy], [hs * (o.fw * 0.78 - k * 0.3), yy + 2.4], [hs * (o.fw * 0.62 - k * 0.4), yy + 5.2]], 0.42, `rgba(48,22,10,${ha})`);
        }
        for (const s2 of [-1, 1]) for (let k = 0; k < 4; k++) line(cc, [[s2 * (6 + k * 2.6) + tx, -8.6 - k * 0.3], [s2 * (7.2 + k * 2.6) + tx, -6.2]], 0.36, `rgba(48,22,10,${ha * 0.9})`);
      }
      // jaw/chin trace (glass-painters drew the chin with a short curve)
      line(cc, [[-4 + tx, o.chinY - 5.5], [tx, o.chinY - 4.6], [4 + tx, o.chinY - 5.5]], 0.8, 'rgba(40,18,8,0.55)');
    },
  });
}

// ───────── dynamic features ─────────
export function paintFeatures(c, sp, ex = NEUTRAL, skin) {
  const tint = sp.skinTint || skin;
  const tx = sp.turn * TK;
  const fierce = ex.fierce || 0, wince = ex.wince || 0, blink = ex.blink || 0;
  const gz = ex.gaze || sp.gaze;
  const bw = sp.browW;
  // ── brows
  for (const s of [-1, 1]) {
    const asym = s > 0 ? sp.asym : 0; // a raised right brow
    const inY = -10.4 - sp.browIn * 1.3 + fierce * 3.4 - wince * 2.2 - asym * 0.6;
    const midY = -13.2 - sp.arch - asym + fierce * 0.4 + wince * 0.4;
    const outY = -10.5 + (sp.browOut || 0) - fierce * 1.6 + wince * 1.2 - asym * 0.4;
    const inX = s * (4.4 - wince * 1.2 - fierce * 0.6) + tx;
    const bp = [[inX, inY], [s * 10 + tx, midY], [s * 19 + tx, outY]];
    brush(c, bp, bw * 0.95 * (1 + fierce * 0.2), TRACE, 'both');
    // the brow is feathered with short hairs, as medieval painters drew it
    const q = sampleSpline(bp, 6);
    c.strokeStyle = 'rgba(42,20,8,0.75)'; c.lineCap = 'round';
    for (let i = 1; i < q.length - 1; i += 1) {
      const [x0, y0] = q[i], [x1, y1] = q[i + 1], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L, ny = dx / L, up = ny < 0 ? 1 : -1; // normal pointing up
      const hl = bw * (0.9 + 0.5 * Math.sin(i * 2.1));
      c.lineWidth = 0.45;
      c.beginPath(); c.moveTo(FC[0] + x0 - nx * up * hl * 0.5, FC[1] + y0 - ny * up * hl * 0.5);
      c.lineTo(FC[0] + x0 + nx * up * hl + dx / L * hl * 0.9, FC[1] + y0 + ny * up * hl + dy / L * hl * 0.9); c.stroke();
    }
  }
  if (fierce > 0.2 || wince > 0.2) for (const s of [-1, 1]) line(c, [[s * 1.8 + tx, -11.5], [s * 1.5 + tx, -5.5]], 0.6 + Math.max(fierce, wince) * 0.6, `rgba(40,18,8,${Math.max(fierce, wince) * 0.8})`);
  // ── eyes: almond, heavy-lidded, big dark irises
  const open = clamp(sp.open * (1 - blink) * (1 - wince * 0.8) * (1 - fierce * 0.12), 0, 1.3);
  const ew = 7.1 * sp.eyeW;
  for (const s of [-1, 1]) {
    const cx = s * 11 + tx + (s === Math.sign(sp.turn || 1) ? -0.6 * Math.abs(sp.turn) : 0), cy = -1.8;
    const w = ew * (s === Math.sign(sp.turn || 0) ? 1 - Math.abs(sp.turn) * 0.3 : 1);
    const inner = [cx - s * w, cy + 0.6], outer = [cx + s * w, cy - sp.slant * 0.9 - (wince * 0.6)];
    const smq = Math.max(0, (sp.smile - 0.8) * (1 - wince) * (1 - fierce)) * 0.28;
    const upH = 4.9 * open, loH = 2.3 * Math.max(open, 0.25) * (1 - wince * 0.3) * (1 - smq) + wince * 0.3;
    // lid line lowered by heaviness
    const lidDrop = sp.lids * 1.7 * Math.min(1, open);
    const upCtl = [cx - s * w * 0.15, cy - upH * 2 + lidDrop * 2];
    const loCtl = [cx + s * w * 0.1, cy + loH * 1.6];
    const almond = new Path2D();
    const Pi = P(...inner), Po = P(...outer), Pu = P(...upCtl), Pl = P(...loCtl);
    almond.moveTo(...Pi); almond.quadraticCurveTo(...Pu, ...Po); almond.quadraticCurveTo(...Pl, ...Pi); almond.closePath();
    if (open > 0.12) {
      c.save();
      c.clip(almond);
      c.fillStyle = '#f7f2e6'; c.fill(almond);
      // shadow of the lid across the top of the white
      const lg = c.createLinearGradient(0, FC[1] + cy - upH, 0, FC[1] + cy + 1);
      lg.addColorStop(0, 'rgba(70,40,20,0.5)'); lg.addColorStop(1, 'rgba(70,40,20,0)');
      c.fillStyle = lg; c.fill(almond);
      const ri = 3.7 * sp.iris * (1 + fierce * 0.05) * (1 - fierce * 0.12);
      const ix = cx + gz[0] * (w - ri * 0.55), iy = cy + gz[1] * 1.6 + 0.5 - sp.lids * 0.2;
      const col = sp.iriscol || '#2a170c';
      c.fillStyle = col; c.beginPath(); c.arc(FC[0] + ix, FC[1] + iy, ri, 0, TAU); c.fill();
      c.strokeStyle = TRACE; c.lineWidth = 0.7; c.stroke();
      c.fillStyle = sp.glowEyes ? '#eaffef' : '#0a0402'; c.beginPath(); c.arc(FC[0] + ix, FC[1] + iy, ri * 0.48, 0, TAU); c.fill();
      if (!sp.glowEyes) { c.fillStyle = 'rgba(255,252,240,0.85)'; c.beginPath(); c.arc(FC[0] + ix - ri * 0.35, FC[1] + iy - ri * 0.38, ri * 0.2, 0, TAU); c.fill(); }
      c.restore();
      if (sp.glowEyes) { c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(FC[0] + cx, FC[1] + cy, 0, FC[0] + cx, FC[1] + cy, 7); g.addColorStop(0, 'rgba(140,255,170,0.5)'); g.addColorStop(1, 'rgba(140,255,170,0)'); c.fillStyle = g; c.fillRect(FC[0] + cx - 8, FC[1] + cy - 8, 16, 16); c.restore(); }
      // lower lid: a thin line, not quite to the inner corner
      c.strokeStyle = 'rgba(30,14,6,0.8)'; c.lineWidth = 0.75 + wince * 0.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(...P(cx - s * w * 0.55, cy + loH * 0.75)); c.quadraticCurveTo(...Pl, ...Po); c.stroke();
    } else {
      // closed: the lid falls as a soft downward curve
      c.fillStyle = shade(tint, -0.06); c.fill(almond);
    }
    // the heavy upper lid: the main trace line, thick in the middle, and its crease above
    const lid = [inner, [cx - s * w * 0.15, cy - upH * 1.02 + lidDrop], outer];
    if (open <= 0.12) lid[1] = [cx, cy + 1.4];
    brush(c, lid, 2.4 + sp.lids * 0.7 + fierce * 0.4, TRACE, 'both');
    if (open > 0.12) {
      line(c, [[cx - s * w * 0.75, cy - upH * 0.5 - 1.6], [cx - s * w * 0.1, cy - upH * 1.0 - 2.4 + lidDrop * 0.6], [cx + s * w * 0.95, cy - upH * 0.55 - 1.4 - sp.slant * 0.6]], 0.7 + sp.lids * 0.4, 'rgba(36,16,6,0.75)');
      // a flick of lashes at the outer corner
      line(c, [outer, [outer[0] + s * 1.8, outer[1] - 1.2]], 0.9, TRACE);
    }
    if (wince > 0.3) for (let k = 0; k < 3; k++) line(c, [[cx + s * (w + 1), cy - 1.5 + k * 1.8], [cx + s * (w + 4), cy - 2.5 + k * 2.4]], 0.6, `rgba(40,18,8,${wince * 0.7})`);
  }
  if (sp.tear && !fierce) {
    const s = sp.turn >= 0 ? -1 : 1, x = s * 12 + tx, y = 5.5;
    const d = new Path2D(); const [X, Y] = P(x, y);
    d.moveTo(X, Y - 3.2); d.quadraticCurveTo(X + 2.2, Y + 0.6, X, Y + 1.9); d.quadraticCurveTo(X - 2.2, Y + 0.6, X, Y - 3.2);
    c.fillStyle = 'rgba(200,226,240,0.95)'; c.fill(d); c.strokeStyle = TRACE; c.lineWidth = 0.8; c.stroke(d);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.arc(X - 0.5, Y - 0.2, 0.5, 0, TAU); c.fill();
  }
  if (sp.smile > 1 && !wince && !fierce) for (const s of [-1, 1]) scrape(c, s * 10.5 + tx, 8.5, 4.5, 2.6, 0.35 * (sp.smile - 1));
  // ── nose: one line from the brow down the shadow side, curling into the nostril
  const ns = sp.turn >= 0 ? -1 : 1;
  const nb = { long: [3.3, 3.6, 5.6], hooked: [3.2, 4.8, 5.8], broad: [3.8, 4.4, 7.2], fine: [2.8, 3.0, 4.6], snub: [3.4, 3.8, 5.6] }[sp.nose] || [3.3, 3.6, 5.6];
  const tipY = sp.nose === 'snub' ? 11.5 : sp.nose === 'long' ? 13.8 : 13;
  const browInY = -10.4 - sp.browIn * 1.3 + fierce * 3.4 - wince * 2.2;
  // the side of the nose, from the brow
  brush(c, [[ns * 4.6 + tx, browInY + 0.5], [ns * nb[0] + tx, -1], [ns * nb[1] + tx, tipY - 5], [ns * nb[2] + tx, tipY - 0.5]], 1.9, TRACE, 'start');
  // the wing of the nostril curls back on itself
  brush(c, [[ns * nb[2] + tx, tipY - 0.8], [ns * (nb[2] + 0.9) + tx, tipY + 1.6], [ns * (nb[2] - 0.7) + tx, tipY + 3.3], [ns * (nb[2] - 2.4) + tx, tipY + 2.0], [ns * (nb[2] - 1.9) + tx, tipY + 0.4]], 1.7, TRACE, 'end');
  line(c, [[ns * (nb[2] - 2.8) + tx, tipY + 3.0], [ns * 0.5 + tx, tipY + 3.4], [-ns * 1.8 + tx, tipY + 3.0]], 0.8, 'rgba(40,18,8,0.7)');
  // the far nostril, a comma
  brush(c, [[-ns * (nb[2] - 1.2) + tx, tipY + 0.2], [-ns * (nb[2] - 0.6) + tx, tipY + 1.8], [-ns * (nb[2] - 2.4) + tx, tipY + 2.6]], 1.3, TRACE, 'start');
  if (fierce > 0.3 || sp.snarl) for (const s of [-1, 1]) line(c, [[s * (nb[2] + 0.5) + tx, tipY - 3], [s * (nb[2] + 1.6) + tx, tipY + 1]], 0.6, `rgba(40,18,8,${Math.max(fierce, sp.snarl || 0) * 0.6})`);
  // ── mouth: small and solemn
  const mw = 7 * sp.mouthW * (1 + wince * 0.25 + fierce * 0.1);
  const my = 23 + (sp.mouthY || 0) + (sp.long || 0) * 1.5;
  const sm = sp.smile * (1 - wince) * (1 - fierce * 0.6);
  const corner = -sm * 2.1 + wince * 1.4 + fierce * 1.2;
  const lipCol = 'rgba(150,40,30,0.55)';
  if (fierce > 0.35) {
    // the battle-cry: the mouth opens
    const oh = 2.2 + fierce * 2.4;
    c.fillStyle = '#2a0c06';
    c.beginPath(); c.ellipse(FC[0] + tx, FC[1] + my + oh * 0.4, mw * 0.72, oh, 0, 0, TAU); c.fill();
    c.fillStyle = '#f2ead8'; c.fillRect(FC[0] + tx - mw * 0.5, FC[1] + my - oh * 0.45, mw, oh * 0.45);
    brush(c, [[-mw + tx, my + corner], [tx, my - oh * 0.7], [mw + tx, my + corner]], 1.3, TRACE, 'both');
    line(c, [[-mw * 0.6 + tx, my + oh * 1.5], [tx, my + oh * 1.75], [mw * 0.6 + tx, my + oh * 1.5]], 0.9, 'rgba(40,18,8,0.7)');
  } else {
    if (sp.lips === 'full') { c.fillStyle = lipCol; c.beginPath(); c.ellipse(FC[0] + tx, FC[1] + my + 1.8, mw * 0.55, 1.6, 0, 0, TAU); c.fill(); }
    const wav = wince * 0.9;
    const dip = sm * 0.7;
    brush(c, [[-mw + tx, my + corner], [-mw * 0.5 + tx, my - 0.4 + wav + dip * 0.5 + corner * 0.25], [tx, my + 0.2 - wav + dip], [mw * 0.5 + tx, my - 0.4 + wav + dip * 0.5 + corner * 0.25], [mw + tx, my + corner - (sp.asym || 0) * 0.5]], 1.7 + wince * 0.3, TRACE, 'both');
    for (const sx of [-1, 1]) { c.fillStyle = TRACE; c.beginPath(); c.arc(FC[0] + sx * mw + tx, FC[1] + my + corner - (sx > 0 ? (sp.asym || 0) * 0.5 : 0), 0.75, 0, TAU); c.fill(); }
    brush(c, [[-mw * 0.4 + tx, my + 3.6 - wince * 0.8], [tx, my + 4.2 - wince * 0.8], [mw * 0.4 + tx, my + 3.6 - wince * 0.8]], 0.9, 'rgba(40,18,8,0.6)', 'both');
    if (sm > 0.6) for (const s of [-1, 1]) line(c, [[s * (mw + 0.4) + tx, my + corner - 1], [s * (mw + 1.6) + tx, my + corner + 0.8]], 0.6, 'rgba(40,18,8,0.55)');
    if (sp.snarl && !wince) line(c, [[mw * 0.2 + tx, my - 0.5], [mw * 0.75 + tx, my - 1.8]], 0.8, 'rgba(40,18,8,0.6)');
  }
}

// ───────── carved, curling locks ─────────
// A lock: a tapered tongue of hair whose tip turns into a curl. Painted as trace lines with a scraped highlight.
export function lockStrokes(c, pts, w, curl = 1, dark = 'rgba(20,10,4,0.8)', light = 'rgba(255,240,200,0.42)') {
  const q = sampleSpline(pts, 6);
  const n = q.length;
  const end = q[n - 1], prev = q[n - 2];
  const a0 = Math.atan2(end[1] - prev[1], end[0] - prev[0]);
  // spiral at the tip
  const spiral = [];
  const r0 = w * 0.55;
  for (let i = 0; i <= 14; i++) { const t = i / 14; const a = a0 + curl * t * Math.PI * 1.6; const r = r0 * (1 - t * 0.75); spiral.push([end[0] + Math.cos(a + curl * Math.PI / 2) * r - Math.cos(a0 + curl * Math.PI / 2) * r0, end[1] + Math.sin(a + curl * Math.PI / 2) * r - Math.sin(a0 + curl * Math.PI / 2) * r0]); }
  c.lineCap = 'round'; c.lineJoin = 'round';
  // the dark edge of the lock
  c.strokeStyle = dark; c.lineWidth = Math.max(0.8, w * 0.16);
  c.beginPath(); c.moveTo(...q[0]); for (const p of q.slice(1)) c.lineTo(...p); for (const p of spiral) c.lineTo(...p); c.stroke();
  // inner groove
  c.lineWidth = Math.max(0.5, w * 0.08); c.strokeStyle = dark.replace(/[\d.]+\)$/, '0.45)');
  c.beginPath();
  for (let i = 0; i < n; i++) { const p = q[i]; const k = i / (n - 1); const nx = -(q[Math.min(n - 1, i + 1)][1] - q[Math.max(0, i - 1)][1]), ny = q[Math.min(n - 1, i + 1)][0] - q[Math.max(0, i - 1)][0]; const L = Math.hypot(nx, ny) || 1; const off = w * 0.32 * (1 - k * 0.6); if (i === 0) c.moveTo(p[0] + (nx / L) * off, p[1] + (ny / L) * off); else c.lineTo(p[0] + (nx / L) * off, p[1] + (ny / L) * off); }
  c.stroke();
  // highlight scratched out with the stick
  c.strokeStyle = light; c.lineWidth = Math.max(0.5, w * 0.1);
  c.beginPath();
  for (let i = 1; i < n - 1; i++) { const p = q[i]; const nx = -(q[i + 1][1] - q[i - 1][1]), ny = q[i + 1][0] - q[i - 1][0]; const L = Math.hypot(nx, ny) || 1; const off = -w * 0.18; if (i === 1) c.moveTo(p[0] + (nx / L) * off, p[1] + (ny / L) * off); else c.lineTo(p[0] + (nx / L) * off, p[1] + (ny / L) * off); }
  c.stroke();
}

// Spiral curl, for beards and Romanesque fringes
export function curl(c, x, y, r, dir = 1, dark = 'rgba(20,10,4,0.85)', light = 'rgba(255,240,200,0.4)') {
  c.lineCap = 'round';
  c.strokeStyle = dark; c.lineWidth = Math.max(0.7, r * 0.22);
  c.beginPath();
  for (let i = 0; i <= 22; i++) { const t = i / 22; const a = dir * t * TAU * 1.25 - Math.PI / 2; const rr = r * (1 - t * 0.82); const px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr; if (!i) c.moveTo(px, py); else c.lineTo(px, py); }
  c.stroke();
  c.strokeStyle = light; c.lineWidth = Math.max(0.4, r * 0.12);
  c.beginPath(); c.arc(x - dir * r * 0.2, y - r * 0.15, r * 0.55, Math.PI * 1.05, Math.PI * 1.7); c.stroke();
}

// A carved lock as a solid tongue: matt-shaded toward one edge, outlined, a scratched highlight, curled tip.
export function lockShape(c, pts, w, dir = 1, dark = 'rgba(22,10,4,0.85)') {
  const q = sampleSpline(pts, 6);
  const n = q.length;
  const path = taperPath(pts, (t) => w * (1 - t * 0.55), 6);
  // matt toward the shadow edge
  c.save();
  c.clip(path);
  const a = q[0], z = q[n - 1];
  const nx = -(z[1] - a[1]), ny = z[0] - a[0], L = Math.hypot(nx, ny) || 1;
  const mx = (a[0] + z[0]) / 2, my = (a[1] + z[1]) / 2;
  const g = c.createLinearGradient(mx - (nx / L) * w * dir, my - (ny / L) * w * dir, mx + (nx / L) * w * dir, my + (ny / L) * w * dir);
  g.addColorStop(0, 'rgba(30,14,6,0.5)'); g.addColorStop(0.55, 'rgba(30,14,6,0.08)'); g.addColorStop(1, 'rgba(30,14,6,0.3)');
  c.fillStyle = g; c.fill(path);
  c.restore();
  c.strokeStyle = dark; c.lineWidth = Math.max(0.7, w * 0.11); c.lineJoin = 'round'; c.stroke(path);
  // scratched highlight down the middle
  c.strokeStyle = 'rgba(255,244,214,0.55)'; c.lineWidth = Math.max(0.5, w * 0.09); c.lineCap = 'round';
  c.beginPath();
  for (let i = 1; i < n - 2; i++) { const p = q[i]; const o = -w * 0.12 * dir; const dx = q[i + 1][0] - q[i - 1][0], dy = q[i + 1][1] - q[i - 1][1], l = Math.hypot(dx, dy) || 1; const X = p[0] - (dy / l) * o, Y = p[1] + (dx / l) * o; if (i === 1) c.moveTo(X, Y); else c.lineTo(X, Y); }
  c.stroke();
  curl(c, z[0], z[1] - w * 0.25, w * 0.42, dir, dark);
}
