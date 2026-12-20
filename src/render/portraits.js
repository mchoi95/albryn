// Hero portraits as lancet windows: canopy, nimbus, grisaille face, garb, attribute, arms below.
import { glass, shapeSmooth, shapePoly, shapeEllipse, shapeTaper, leadLine, leadStroke, paintLines, paintFur, paintScales, eye, LEAD } from './glass.js';
import { makeCanvas, mix, shade, rgba, hue, makeRng, sampleSpline } from './util.js';
import { ELEMENTS } from '../data/elements.js';
import { faceSpec, paintFaceBase, paintFeatures, lockStrokes, lockShape, curl, NEUTRAL, FC, NECK, HEAD_SCALE } from './faces.js';

const W = 200, H = 270;
// pale flesh glass, as the glaziers used it (painted, not coloured, to read as skin)
const SKIN = ['#f8e8da', '#f0dcc8', '#e2c2a4', '#c4ccd0'];
const G = (c, s, color, o = {}) => glass(c, s, { color, lead: 2.6, cell: 40, vary: 0.16, hueVary: 6, edgeDark: 0.4, lightAmt: 0.3, ...o });

function archPath(inset = 0) {
  const x0 = 10 + inset, x1 = W - 10 - inset, y0 = 8 + inset, y1 = H - 8 - inset;
  const p = new Path2D();
  const mid = (x0 + x1) / 2, r = (x1 - x0) * 0.86;
  const springY = y0 + (x1 - x0) * 0.7;
  p.moveTo(x0, y1);
  p.lineTo(x0, springY);
  p.arc(x0 + r, springY, r, Math.PI, Math.PI + Math.acos((x0 + r - mid) / r) * 1, false);
  p.arc(x1 - r, springY, r, -Math.acos((mid - (x1 - r)) / r), 0, false);
  p.lineTo(x1, y1);
  p.closePath();
  return { path: p, bounds: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

function background(c, el, evolved, rng) {
  const Gl = ELEMENTS[el].glass;
  // the field: deep glass, with a diamond lattice of quarries painted over it
  const field = archPath(12);
  G(c, field, evolved ? shade(Gl.base, -0.15) : shade(Gl.deep, 0.05), { pieces: 14, vary: 0.2, lightAmt: 0.25, light: [0.5, 0.35],
    palette: [Gl.deep, shade(Gl.base, -0.25)], paletteChance: 0.35,
    paint: (cc, b) => {
      cc.strokeStyle = 'rgba(20,10,5,0.55)';
      cc.lineWidth = 1.2;
      const s = 22;
      for (let k = -20; k < 20; k++) {
        cc.beginPath(); cc.moveTo(b.x + k * s, b.y); cc.lineTo(b.x + k * s + b.h, b.y + b.h); cc.stroke();
        cc.beginPath(); cc.moveTo(b.x + k * s, b.y); cc.lineTo(b.x + k * s - b.h, b.y + b.h); cc.stroke();
      }
      // little rosettes / rinceaux in the quarries
      cc.fillStyle = evolved ? 'rgba(255,230,150,0.45)' : 'rgba(255,255,255,0.14)';
      for (let k = 0; k < 40; k++) { const x = b.x + rng() * b.w, y = b.y + rng() * b.h; cc.beginPath(); cc.arc(x, y, evolved ? 2.2 : 1.6, 0, Math.PI * 2); cc.fill(); }
    } });
}

function border(c, el, evolved) {
  // the jewelled fillet around the lancet
  const outer = archPath(0), inner = archPath(12);
  c.save();
  const ring = new Path2D();
  ring.addPath(outer.path);
  ring.addPath(inner.path);
  c.clip(ring, 'evenodd');
  const g = c.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, evolved ? '#fff2b0' : '#e8dcc0');
  g.addColorStop(0.5, evolved ? '#d9a21c' : '#b8a888');
  g.addColorStop(1, evolved ? '#8a5a08' : '#6a5a48');
  c.fillStyle = g;
  c.fillRect(0, 0, W, H);
  // jewels along the fillet
  const Gl = ELEMENTS[el].glass;
  const cols = evolved ? ['#c0181f', '#1a4fc4', '#1f8a3b', '#ffe070', '#5d2aa3'] : [Gl.base, '#e8dcc0'];
  for (let i = 0; i < 30; i++) {
    const t = i / 29;
    let x, y;
    if (t < 0.34) { x = 16; y = H - 14 - (t / 0.34) * (H * 0.62); }
    else if (t > 0.66) { x = W - 16; y = H - 14 - ((1 - t) / 0.34) * (H * 0.62); }
    else { const a = Math.PI + ((t - 0.34) / 0.32) * Math.PI; x = W / 2 + Math.cos(a) * (W / 2 - 16); y = 92 + Math.sin(a) * 82; }
    c.fillStyle = cols[i % cols.length];
    c.beginPath(); c.arc(x, y, 3.6, 0, Math.PI * 2); c.fill();
    c.strokeStyle = LEAD; c.lineWidth = 1.2; c.stroke();
  }
  c.restore();
  leadLine(c, outer.path, 3.6);
  leadLine(c, inner.path, 2.6);
}

function canopy(c, evolved) {
  // a gothic canopy over the figure: pinnacles and a cusped arch in white & gold glass
  const col = evolved ? '#ffe9a0' : '#e8e0cc';
  const y = 46;
  for (const x of [40, 160]) {
    G(c, shapePoly([[x - 8, y + 34], [x - 8, y + 4], [x, y - 14], [x + 8, y + 4], [x + 8, y + 34]]), col, { pieces: 2, lead: 2 });
    for (let k = 0; k < 3; k++) G(c, shapePoly([[x - 3, y - 4 - k * 8], [x, y - 12 - k * 8], [x + 3, y - 4 - k * 8]]), evolved ? '#d9a21c' : '#c8b898', { pieces: 1, lead: 1.2, grain: false });
  }
  const arch = new Path2D();
  arch.moveTo(48, 82); arch.quadraticCurveTo(62, 52, 100, 40); arch.quadraticCurveTo(138, 52, 152, 82);
  arch.lineTo(146, 82); arch.quadraticCurveTo(134, 58, 100, 48); arch.quadraticCurveTo(66, 58, 54, 82); arch.closePath();
  c.fillStyle = col; c.fill(arch); leadLine(c, arch, 2);
  G(c, shapePoly([[94, 40], [100, 18], [106, 40]]), evolved ? '#d9a21c' : col, { pieces: 1, lead: 1.8 });
}

function nimbus(c, el, evolved) {
  const cx = 100, cy = 112;
  if (evolved) {
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, r0 = 44, r1 = i % 2 ? 64 : 56;
      G(c, shapePoly([[cx + Math.cos(a - 0.08) * r0, cy + Math.sin(a - 0.08) * r0], [cx + Math.cos(a) * r1, cy + Math.sin(a) * r1], [cx + Math.cos(a + 0.08) * r0, cy + Math.sin(a + 0.08) * r0]]), i % 2 ? '#fff4c2' : '#ffd860', { pieces: 1, lead: 1.4, lightAmt: 0.5 });
    }
  }
  G(c, shapeEllipse(cx, cy, 46, 46), evolved ? '#ffd860' : '#e8c060', { pieces: 1, lead: 2.6, lightAmt: 0.45, light: [0.4, 0.35],
    paint: (cc) => { cc.strokeStyle = 'rgba(120,70,0,0.45)'; cc.lineWidth = 1.4; cc.beginPath(); cc.arc(cx, cy, 40, 0, Math.PI * 2); cc.stroke();
      for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; cc.beginPath(); cc.arc(cx + Math.cos(a) * 43, cy + Math.sin(a) * 43, 1.4, 0, Math.PI * 2); cc.fillStyle = 'rgba(120,70,0,0.5)'; cc.fill(); } } });
}

function face(c, a, sp) {
  paintFaceBase(c, sp, SKIN[a.skin || 0]);
}

function hair(c, a, back) {
  const col = a.hair || '#4a3020';
  const st = a.hairStyle || 'short';
  if (st === 'bald' || !a.hair) return;
  const dk = 'rgba(20,10,4,0.8)';
  if (back) {
    if (st === 'long') G(c, shapeSmooth([[72, 100], [76, 78], [100, 70], [124, 78], [128, 100], [134, 150], [126, 178], [112, 152], [88, 152], [74, 178], [66, 150]], 0.45), col, { pieces: 4, paint: (cc) => {
      // long locks falling to curled ends
      for (let i = 4; i >= 0; i--) for (const s2 of [-1, 1]) { const x0 = 100 + s2 * (12 + i * 3.5), x1 = 100 + s2 * (22 + i * 4.5); lockShape(cc, [[x0, 82], [x0 + s2 * 8, 112], [x1 - s2 * 2, 142], [x1, 170 - i * 3]], 9, s2, dk); }
    } });
    if (st === 'braid' || st === 'braids') for (const s of st === 'braids' ? [-1, 1] : [1]) {
      const pts = [[100 + s * 24, 118], [100 + s * 30, 150], [100 + s * 26, 188]];
      G(c, shapeTaper(pts, [12, 7], 6), col, { pieces: 4, paint: (cc) => { const q = sampleSpline(pts, 6); for (let i = 1; i < q.length; i += 2) { cc.strokeStyle = dk; cc.lineWidth = 1.2; cc.beginPath(); cc.moveTo(q[i][0] - 6, q[i][1] - 3); cc.quadraticCurveTo(q[i][0], q[i][1] + 3, q[i][0] + 6, q[i][1] - 2); cc.stroke(); cc.strokeStyle = 'rgba(255,240,200,0.4)'; cc.lineWidth = 0.8; cc.beginPath(); cc.moveTo(q[i][0] - 3, q[i][1] - 3.5); cc.lineTo(q[i][0] + 2, q[i][1] - 2.5); cc.stroke(); } } });
    }
    return;
  }
  // crown of hair over the brow, cut into carved locks that curl at the hairline
  const shape = st === 'short'
    ? [[76, 102], [76, 84], [100, 72], [124, 84], [124, 102], [118, 92], [108, 88], [100, 90], [92, 88], [82, 92]]
    : [[75, 108], [77, 84], [100, 72], [123, 84], [125, 108], [118, 94], [100, 86], [82, 94]];
  G(c, shapeSmooth(shape, 0.45), col, { pieces: 2, paint: (cc) => {
    const n = st === 'short' ? 7 : 6;
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), x = 80 + t * 40, s2 = x < 100 ? -1 : 1;
      const tip = [x + s2 * 3, (st === 'short' ? 92 : 96) - Math.sin(t * Math.PI) * 6];
      lockShape(cc, [[100 + (x - 100) * 0.3, 74], [100 + (x - 100) * 0.75, 81], tip], 7.5, s2, dk);
    }
  } });
}

function beard(c, a) {
  if (!a.beard) return;
  const col = a.beardColor || a.hair || '#4a3020';
  const dk = 'rgba(20,10,4,0.8)';
  const kind = a.beard;
  const len = kind === 'long' ? 198 : kind === 'full' ? 176 : 160;
  const s = shapeSmooth([[76, 116], [82, 132], [90, 140], [100, 142], [110, 140], [118, 132], [124, 116], [128, 138], [120, len - 18], [108, len - 4], [100, len], [92, len - 4], [80, len - 18], [72, 138]], 0.45);
  G(c, s, col, { pieces: kind === 'short' ? 2 : 3, paint: (cc, b) => {
    if (kind === 'long') {
      // long locks with curled tips, like the prophets of Augsburg
      for (let i = 0; i < 7; i++) { const x = 82 + i * 6, s2 = x < 100 ? -1 : 1; lockStrokes(cc, [[x, 140], [x + s2 * 2, 160], [x - s2 * 1, len - 14 + Math.abs(x - 100) * -0.3]], 7, i % 2 ? 1 : -1, dk); }
    }
    // carved locks falling from the jaw in gentle S-curves, side by side, each ending in a curl
    const n = kind === 'short' ? 5 : 6;
    const span = kind === 'short' ? 34 : 42;
    const order = [...Array(n).keys()].sort((i, j) => Math.abs(j - (n - 1) / 2) - Math.abs(i - (n - 1) / 2));
    for (const i of order) {
      const t = i / (n - 1), x = 100 - span / 2 + t * span, s2 = x < 100 ? -1 : 1;
      const yTop = 128 - Math.abs(x - 100) * 0.2 + (Math.abs(x - 100) < 6 ? 12 : 2);
      const yEnd = len - 10 - Math.abs(x - 100) * (kind === 'long' ? 0.9 : 0.6);
      const L = yEnd - yTop, sw = i % 2 ? 1 : -1;
      lockShape(cc, [[x, yTop], [x + sw * 2.4, yTop + L * 0.35], [x - sw * 2.0, yTop + L * 0.7], [x + s2 * 1.2, yEnd]], (span / n) * 1.25, s2, dk);
    }
  } });
  // moustache: two drooping locks from beneath the nose
  for (const sx of [-1, 1]) G(c, shapeTaper([[100 + sx * 1.5, 130.5], [100 + sx * 7, 133], [100 + sx * 11.5, 140]], [5, 2], 6), col, { pieces: 1, lead: 1.8, paint: (cc) => lockShape(cc, [[100 + sx * 2, 131], [100 + sx * 7, 133.5], [100 + sx * 11, 139.5]], 4.6, sx, dk) });
}

function headBack(c, a) {
  if (a.head === 'wimple') G(c, shapeSmooth([[58, 200], [62, 104], [74, 74], [100, 62], [126, 74], [138, 104], [142, 200]], 0.4), a.veilColor || '#1a3f8a', { pieces: 4 });
  if (a.head === 'veil') G(c, shapeSmooth([[60, 196], [64, 104], [76, 74], [100, 64], [124, 74], [136, 104], [140, 196]], 0.4), a.veilColor || '#2a0a0a', { pieces: 4, lightAmt: 0.2 });
}

function headgear(c, a, el, evolved) {
  const steel = evolved ? '#e8e8f0' : '#b8bcc8';
  const Gl = ELEMENTS[el].glass;
  const h = a.head;
  const plate = (pts, col = steel, n = 1) => G(c, shapeSmooth(pts, 0.4), col, { pieces: n, lightAmt: 0.5, light: [0.35, 0.2] });
  switch (h) {
    case 'helm':
      plate([[74, 104], [74, 82], [86, 68], [114, 68], [126, 82], [126, 104], [120, 92], [80, 92]], steel, 2);
      G(c, shapePoly([[98, 92], [102, 92], [102, 124], [98, 124]]), steel, { pieces: 1, lead: 1.4 });
      if (a.plume) G(c, shapeSmooth([[104, 70], [118, 48], [140, 36], [132, 54], [148, 52], [126, 70]], 0.45), Gl.base, { pieces: 3 });
      break;
    case 'greathelm':
      // an open bascinet, visor raised: the Salt-Knight's weathered face looks out
      plate([[70, 150], [70, 88], [84, 68], [116, 68], [130, 88], [130, 150], [119, 156], [122, 110], [114, 92], [100, 88], [86, 92], [78, 110], [81, 156]], steel, 3);
      plate([[74, 90], [86, 74], [114, 74], [126, 90], [126, 96], [100, 86], [74, 96]], shade(steel, -0.1), 1);
      for (let i = 0; i < 7; i++) G(c, shapeEllipse(84 + i * 5.3, 80 - Math.sin(i / 6 * Math.PI) * 3, 1.2, 1.2), '#10121a', { pieces: 1, lead: 0.6, grain: false });
      G(c, shapePoly([[96, 68], [104, 68], [104, 86], [96, 86]]), shade(steel, 0.1), { pieces: 1, lead: 1.4 });
      break;
    case 'barbute':
      // the T-mouthed barbute; the dead face within
      plate([[74, 106], [74, 88], [86, 70], [114, 70], [126, 88], [126, 106], [114, 100], [100, 98], [86, 100]], '#6a6a78', 2);
      for (const sx of [-1, 1]) plate([[100 + sx * 27, 104], [100 + sx * 23, 106], [100 + sx * 17, 120], [100 + sx * 13, 126], [100 + sx * 12, 154], [100 + sx * 26, 150]], '#5e5e6c', 2);
      break;
    case 'crownhelm':
      plate([[76, 100], [76, 82], [88, 70], [112, 70], [124, 82], [124, 100], [118, 90], [82, 90]], steel, 2);
      G(c, shapePoly([[76, 76], [78, 56], [86, 66], [93, 50], [100, 62], [107, 50], [114, 66], [122, 56], [124, 76], [100, 72]]), '#e8b830', { pieces: 3, lead: 2, lightAmt: 0.6 });
      for (const x of [86, 100, 114]) G(c, shapeEllipse(x, 70, 2.6, 2.6), '#c0181f', { pieces: 1, lead: 1, grain: false });
      break;
    case 'kettle':
      G(c, shapeSmooth([[62, 87], [80, 83], [84, 66], [100, 58], [116, 66], [120, 83], [138, 87], [100, 92]], 0.35), steel, { pieces: 2, lightAmt: 0.5 });
      break;
    case 'hood':
      G(c, shapeSmooth([[66, 160], [68, 104], [78, 76], [100, 64], [122, 76], [132, 104], [134, 160], [120, 150], [124, 108], [114, 88], [100, 84], [86, 88], [76, 108], [80, 150]], 0.4), a.veilColor || '#3a3a3a', { pieces: 4 });
      break;
    case 'mothhood':
      G(c, shapeSmooth([[66, 160], [68, 104], [78, 76], [100, 64], [122, 76], [132, 104], [134, 160], [120, 150], [124, 108], [114, 88], [100, 84], [86, 88], [76, 108], [80, 150]], 0.4), '#2a1844', { pieces: 4 });
      for (const s of [-1, 1]) { const pts = [[100 + s * 8, 70], [100 + s * 26, 44], [100 + s * 44, 34]]; leadStroke(c, pts, 2.4, '#c8bce0'); const q = sampleSpline(pts, 6); for (let i = 2; i < q.length; i += 2) leadStroke(c, [q[i], [q[i][0] + s * 5, q[i][1] - 7]], 1.3, '#c8bce0'); }
      break;
    case 'wimple':
      // white wimple framing the face (the veil itself is drawn behind, in headBack)
      G(c, shapeSmooth([[70, 166], [70, 104], [80, 82], [100, 74], [120, 82], [130, 104], [130, 166], [118, 158], [120, 108], [112, 92], [100, 88], [88, 92], [80, 108], [82, 158]], 0.4), '#f4f0e6', { pieces: 3 });
      G(c, shapeSmooth([[82, 146], [100, 156], [118, 146], [120, 166], [100, 172], [80, 166]], 0.4), '#f4f0e6', { pieces: 1 });
      break;
    case 'veil':
      G(c, shapeSmooth([[70, 120], [74, 90], [86, 74], [100, 70], [114, 74], [126, 90], [130, 120], [120, 104], [112, 88], [100, 84], [88, 88], [80, 104]], 0.4), a.veilColor || '#2a0a0a', { pieces: 2, lightAmt: 0.2 });
      break;
    case 'circlet':
      G(c, shapeTaper([[76, 94], [100, 86], [124, 94]], 5, 6), '#e8c860', { pieces: 2, lead: 1.6 });
      G(c, shapeSmooth([[94, 88], [100, 78], [106, 88], [100, 94]], 0.4), Gl.light, { pieces: 1, lead: 1.4 });
      break;
    case 'pelt':
      G(c, shapeSmooth([[64, 150], [66, 96], [80, 70], [100, 62], [120, 70], [134, 96], [136, 150], [122, 120], [118, 92], [100, 84], [82, 92], [78, 120]], 0.4), '#6a5a48', { pieces: 4, paint: (cc, b) => paintFur(cc, b, makeRng(1), { n: 40, len: 8 }) });
      for (const s of [-1, 1]) G(c, shapePoly([[100 + s * 12, 70], [100 + s * 26, 48], [100 + s * 28, 74]]), '#5a4a38', { pieces: 1 });
      eye(c, 92, 74, 3, { color: '#ff9a1a' }); eye(c, 108, 74, 3, { color: '#ff9a1a' });
      break;
    case 'tonsure':
      G(c, shapeSmooth([[76, 100], [76, 86], [84, 80], [90, 90], [110, 90], [116, 80], [124, 86], [124, 100], [118, 94], [82, 94]], 0.4), a.hair || '#7a5a3a', { pieces: 2 });
      break;
    case 'antlerhelm':
      // open-faced helm of the Wild Hunt
      plate([[72, 150], [71, 90], [84, 70], [116, 70], [129, 90], [128, 150], [118, 154], [121, 112], [113, 94], [100, 90], [87, 94], [79, 112], [82, 154]], '#7a8a7a', 3);
      for (const s of [-1, 1]) {
        const t = [[100 + s * 20, 74], [100 + s * 34, 50], [100 + s * 30, 28], [100 + s * 40, 10]];
        G(c, shapeTaper(t, [8, 2], 6), '#e8dcc0', { pieces: 2 });
        G(c, shapeTaper([[100 + s * 32, 46], [100 + s * 50, 38], [100 + s * 58, 26]], [5, 1.5], 5), '#e8dcc0', { pieces: 1 });
      }
      break;
    case 'jester':
      for (const [s, col] of [[-1, Gl.base], [1, '#e8b830']]) {
        G(c, shapeSmooth([[100, 88], [100 + s * 20, 76], [100 + s * 44, 60], [100 + s * 50, 84], [100 + s * 26, 94]], 0.45), col, { pieces: 2 });
        G(c, shapeEllipse(100 + s * 50, 88, 5, 5), '#e8c860', { pieces: 1, lead: 1.4 });
      }
      G(c, shapeSmooth([[76, 100], [100, 84], [124, 100], [100, 94]], 0.4), '#e8b830', { pieces: 1 });
      break;
    default: break;
  }
}

function garb(c, a, el, evolved, rng) {
  const Gl = ELEMENTS[el].glass;
  const steel = evolved ? '#e8e8f0' : '#b8bcc8';
  const cape = a.cape || a.robe || Gl.base;
  // shoulders / mantle behind
  G(c, shapeSmooth([[30, 270], [34, 200], [56, 172], [100, 160], [144, 172], [166, 200], [170, 270]], 0.45), shade(cape, -0.05), { pieces: 5,
    paint: (cc) => { for (let i = 0; i < 6; i++) paintLines(cc, [[[50 + i * 20, 180], [44 + i * 22, 266]]], 1.4, 'rgba(0,0,0,0.25)'); } });
  switch (a.garb) {
    case 'plate':
      G(c, shapeSmooth([[54, 196], [70, 172], [96, 168], [94, 200], [62, 214]], 0.4), steel, { pieces: 2, lightAmt: 0.5 });
      G(c, shapeSmooth([[146, 196], [130, 172], [104, 168], [106, 200], [138, 214]], 0.4), steel, { pieces: 2, lightAmt: 0.5 });
      G(c, shapeSmooth([[70, 200], [100, 186], [130, 200], [126, 262], [74, 262]], 0.35), steel, { pieces: 3, lightAmt: 0.5, paint: (cc) => paintLines(cc, [[[100, 190], [100, 260]], [[78, 230], [100, 226], [122, 230]]], 1.4, 'rgba(30,30,40,0.5)') });
      // tabard in the hero's tincture
      G(c, shapePoly([[82, 214], [118, 214], [122, 270], [78, 270]]), Gl.base, { pieces: 2 });
      break;
    case 'mail':
      G(c, shapeSmooth([[52, 270], [56, 200], [76, 174], [100, 168], [124, 174], [144, 200], [148, 270]], 0.4), '#8a8e98', { pieces: 4, paint: (cc, b) => paintScales(cc, b, 5, 'rgba(20,20,30,0.45)', 0.9) });
      G(c, shapePoly([[78, 206], [122, 206], [126, 270], [74, 270]]), Gl.base, { pieces: 2 });
      break;
    case 'apron':
      G(c, shapeSmooth([[52, 270], [56, 198], [80, 174], [120, 174], [144, 198], [148, 270]], 0.4), '#8a3a2a', { pieces: 3 });
      G(c, shapePoly([[74, 196], [126, 196], [132, 270], [68, 270]]), '#5a3a22', { pieces: 3, paint: (cc) => paintLines(cc, [[[80, 200], [74, 268]], [[120, 200], [126, 268]]], 1.4) });
      break;
    case 'habit':
    case 'robe':
    case 'cloak':
      G(c, shapeSmooth([[54, 270], [58, 198], [80, 172], [100, 166], [120, 172], [142, 198], [146, 270]], 0.4), a.robe || Gl.deep, { pieces: 4,
        paint: (cc) => { for (let i = 0; i < 5; i++) paintLines(cc, [[[80 + i * 10, 180], [70 + i * 15, 268]]], 1.4, 'rgba(0,0,0,0.3)'); } });
      if (a.garb === 'habit') G(c, shapePoly([[88, 172], [112, 172], [114, 270], [86, 270]]), shade(a.robe || Gl.deep, 0.15), { pieces: 2 });
      break;
    case 'leather':
      G(c, shapeSmooth([[54, 270], [58, 198], [80, 172], [120, 172], [142, 198], [146, 270]], 0.4), '#6b4a2a', { pieces: 4 });
      G(c, shapePoly([[70, 230], [130, 230], [130, 238], [70, 238]]), '#3a2a18', { pieces: 1, lead: 1.6 });
      break;
    case 'motley': {
      G(c, shapeSmooth([[54, 270], [58, 198], [80, 172], [120, 172], [142, 198], [146, 270]], 0.4), Gl.base, { pieces: 1,
        paint: (cc, b) => { cc.fillStyle = '#e8b830'; for (let y = 172; y < 270; y += 20) for (let x = 50; x < 150; x += 20) if (((x + y) / 20) % 2 < 1) { cc.beginPath(); cc.moveTo(x, y + 10); cc.lineTo(x + 10, y); cc.lineTo(x + 20, y + 10); cc.lineTo(x + 10, y + 20); cc.fill(); } } });
      for (let i = 0; i < 5; i++) G(c, shapePoly([[70 + i * 14, 170], [77 + i * 14, 186], [84 + i * 14, 170]]), i % 2 ? '#e8b830' : Gl.base, { pieces: 1, lead: 1.4 });
      break;
    }
  }
  if (evolved) {
    // a gilt morse (clasp) and orphrey band, for the Exalted
    G(c, shapePoly([[94, 176], [106, 176], [106, 270], [94, 270]]), '#e8b830', { pieces: 2, lead: 1.8, lightAmt: 0.5 });
    G(c, shapeEllipse(100, 182, 8, 8), Gl.light, { pieces: 1, lead: 2 });
  }
}

function attribute(c, a, el, evolved) {
  const Gl = ELEMENTS[el].glass;
  const steel = '#d8dce8', gold = '#e8c050', wood = '#7a5530';
  const hand = (x, y) => G(c, shapeEllipse(x, y, 7, 6), SKIN[a.skin || 0], { pieces: 1, lead: 1.8, grain: false });
  switch (a.item) {
    case 'sword':
      G(c, shapeTaper([[142, 268], [142, 120], [142, 60]], [10, 2], 4, false), steel, { pieces: 2, lightAmt: 0.6, paint: (cc) => paintLines(cc, [[[142, 262], [142, 70]]], 1, 'rgba(40,40,60,0.5)') });
      G(c, shapePoly([[126, 196], [158, 196], [158, 203], [126, 203]]), gold, { pieces: 1, lead: 1.6 });
      G(c, shapeEllipse(142, 192, 5, 5), Gl.light, { pieces: 1, lead: 1.4 });
      hand(142, 212);
      break;
    case 'spear':
      G(c, shapeTaper([[144, 270], [144, 80]], 4, 3, false), wood, { pieces: 2 });
      G(c, shapeSmooth([[144, 40], [152, 66], [144, 82], [136, 66]], 0.3), steel, { pieces: 1, lightAmt: 0.6 });
      hand(144, 206);
      break;
    case 'hammer':
      G(c, shapeTaper([[146, 268], [146, 110]], 6, 3, false), wood, { pieces: 2 });
      G(c, shapePoly([[126, 96], [166, 96], [166, 124], [126, 124]]), '#5a5a66', { pieces: 2, lightAmt: 0.4 });
      hand(146, 210);
      break;
    case 'axe':
      G(c, shapeTaper([[146, 268], [146, 90]], 6, 3, false), wood, { pieces: 2 });
      G(c, shapeSmooth([[148, 96], [172, 82], [180, 112], [172, 138], [148, 124]], 0.3), steel, { pieces: 2, lightAmt: 0.6 });
      hand(146, 212);
      break;
    case 'bow':
      G(c, shapeTaper([[150, 260], [168, 200], [168, 130], [150, 70]], [6, 6], 6), wood, { pieces: 3 });
      leadStroke(c, [[150, 260], [146, 165], [150, 70]], 1.2, '#f0ead8');
      hand(160, 166);
      break;
    case 'staff':
      G(c, shapeTaper([[146, 270], [146, 60]], 5, 3, false), wood, { pieces: 3 });
      G(c, shapeEllipse(146, 54, 10, 10), Gl.light, { pieces: 2, lightAmt: 0.7 });
      hand(146, 204);
      break;
    case 'trident':
      G(c, shapeTaper([[146, 270], [146, 70]], 4, 3, false), gold, { pieces: 2 });
      for (const dx of [-12, 0, 12]) G(c, shapePoly([[146 + dx - 3, 74], [146 + dx, 46], [146 + dx + 3, 74]]), gold, { pieces: 1, lead: 1.4 });
      G(c, shapePoly([[132, 72], [160, 72], [160, 78], [132, 78]]), gold, { pieces: 1, lead: 1.4 });
      hand(146, 210);
      break;
    case 'oar':
      G(c, shapeTaper([[146, 270], [146, 100]], 5, 3, false), wood, { pieces: 2 });
      G(c, shapeSmooth([[146, 104], [158, 70], [146, 40], [134, 70]], 0.4), shade(wood, 0.1), { pieces: 2 });
      hand(146, 206);
      break;
    case 'book':
    case 'quill':
      G(c, shapePoly([[64, 222], [100, 214], [136, 222], [136, 258], [100, 250], [64, 258]]), '#f4ecd8', { pieces: 2, lead: 2.2,
        paint: (cc) => { for (let i = 0; i < 5; i++) paintLines(cc, [[[70, 228 + i * 5], [96, 222 + i * 5]], [[104, 222 + i * 5], [130, 228 + i * 5]]], 0.9, i === 0 ? 'rgba(160,20,10,0.8)' : 'rgba(40,20,10,0.5)'); } });
      leadStroke(c, [[100, 214], [100, 250]], 2.2);
      if (a.item === 'quill') G(c, shapeSmooth([[124, 240], [150, 180], [158, 150], [146, 186]], 0.4), '#f4f0e6', { pieces: 1, lead: 1.6 });
      if (a.item === 'book' && el === 0) for (let i = 0; i < 3; i++) G(c, shapeSmooth([[80 + i * 20, 220], [86 + i * 20, 196 - i * 4], [92 + i * 20, 220]], 0.4), i % 2 ? '#ffb347' : '#ff5a2a', { pieces: 1, lead: 1.4 });
      hand(64, 240); hand(136, 240);
      break;
    case 'lantern':
      leadStroke(c, [[146, 150], [146, 176]], 2, '#3a3228');
      G(c, shapePoly([[134, 176], [158, 176], [162, 212], [130, 212]]), '#fff0b0', { pieces: 2, lightAmt: 0.9, lead: 2.6 });
      G(c, shapePoly([[130, 172], [162, 172], [156, 164], [136, 164]]), '#4a3e30', { pieces: 1 });
      hand(146, 150);
      break;
    case 'bell':
      G(c, shapeSmooth([[124, 232], [130, 212], [132, 196], [144, 188], [156, 196], [158, 212], [164, 232], [144, 236]], 0.45), gold, { pieces: 2, lightAmt: 0.6 });
      hand(144, 184);
      break;
    case 'shield': {
      const sh = shapeSmooth([[60, 190], [140, 186], [140, 228], [124, 256], [100, 268], [76, 256], [60, 228]], 0.3);
      G(c, sh, Gl.base, { pieces: 3, lead: 3, palette: ['#d4f3ff'], paletteChance: 0.2 });
      break;
    }
    case 'keys':
      for (let i = 0; i < 5; i++) { const p = new Path2D(); p.ellipse(122 + i * 6, 226 + (i % 2) * 6, 4, 6, 0.3, 0, Math.PI * 2); leadLine(c, p, 2.4, gold); }
      G(c, shapeTaper([[150, 230], [150, 258]], 3, 2, false), gold, { pieces: 1 });
      hand(118, 222);
      break;
    case 'dice':
      for (const [x, y, r] of [[126, 226, 0.3], [146, 236, -0.2]]) {
        G(c, shapePoly([[x - 8, y - 8], [x + 8, y - 8], [x + 8, y + 8], [x - 8, y + 8]]), '#f4f0e6', { pieces: 1, lead: 1.8 });
        c.fillStyle = '#1a1010'; for (const [dx, dy] of [[-4, -4], [4, 4], [0, 0]]) { c.beginPath(); c.arc(x + dx, y + dy, 1.4, 0, Math.PI * 2); c.fill(); }
      }
      hand(136, 214);
      break;
  }
}

// ───────── heraldic charges for the arms at the base ─────────
function charge(c, kind, x, y, s, col) {
  const g = (shape) => glass(c, shape, { color: col, pieces: 1, lead: 1.6, lightAmt: 0.5, grain: false });
  const P = (pts) => pts.map(([a, b]) => [x + a * s, y + b * s]);
  switch (kind) {
    case 'flame': case 'pyre': g(shapeSmooth(P([[0, -10], [3, -4], [6, -7], [6, 2], [3, 8], [-3, 8], [-6, 2], [-5, -6], [-2, -3]]), 0.4)); break;
    case 'wave': case 'boat': g(shapeSmooth(P([[-9, 4], [-6, -2], [-2, -6], [3, -6], [6, -2], [3, 0], [0, -2], [-2, 2], [4, 5], [9, 3], [7, 8], [-8, 8]]), 0.4)); break;
    case 'stag': case 'wolf': g(shapeSmooth(P([[-8, 6], [-6, -2], [-2, -6], [2, -9], [4, -4], [8, -2], [6, 2], [2, 0], [0, 6]]), 0.4)); break;
    case 'oak': g(shapeSmooth(P([[0, -9], [6, -4], [4, 0], [7, 4], [2, 6], [0, 9], [-2, 6], [-7, 4], [-4, 0], [-6, -4]]), 0.45)); break;
    case 'sun': case 'lamp': case 'lantern': {
      const pts = []; for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; const r = i % 2 ? 4.5 : 9; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      g(shapePoly(P(pts))); break;
    }
    case 'moth': case 'moon': { const p = new Path2D(); p.arc(x, y, 8 * s, Math.PI * 0.3, Math.PI * 1.7); p.arc(x + 3.5 * s, y - 1.5 * s, 6.5 * s, Math.PI * 1.5, Math.PI * 0.5, true); p.closePath(); g({ path: p, bounds: { x: x - 8 * s, y: y - 8 * s, w: 16 * s, h: 16 * s } }); break; }
    case 'anvil': g(shapePoly(P([[-9, -5], [8, -5], [6, -1], [3, 0], [3, 4], [6, 8], [-6, 8], [-3, 4], [-3, 0], [-9, -2]]))); break;
    case 'tower': g(shapePoly(P([[-6, 9], [-6, -6], [-8, -6], [-8, -10], [-4, -10], [-4, -8], [-1, -8], [-1, -10], [1, -10], [1, -8], [4, -8], [4, -10], [8, -10], [8, -6], [6, -6], [6, 9]]))); break;
    case 'key': g(shapePoly(P([[-2, -9], [2, -9], [2, 4], [6, 4], [6, 7], [2, 7], [2, 9], [-2, 9]]))); break;
    case 'skull': g(shapeSmooth(P([[0, -8], [6, -5], [6, 2], [3, 4], [3, 8], [-3, 8], [-3, 4], [-6, 2], [-6, -5]]), 0.5)); break;
    case 'bell': g(shapeSmooth(P([[-8, 7], [-5, 2], [-5, -4], [0, -8], [5, -4], [5, 2], [8, 7]]), 0.4)); break;
    case 'dice': g(shapePoly(P([[-7, -7], [7, -7], [7, 7], [-7, 7]]))); break;
    default: g(shapeEllipse(x, y, 7 * s, 7 * s));
  }
}

function arms(c, a, el, evolved) {
  const Gl = ELEMENTS[el].glass;
  const x = 100, y = 246;
  const sh = shapeSmooth([[x - 22, y - 20], [x + 22, y - 20], [x + 22, y + 2], [x + 12, y + 16], [x, y + 22], [x - 12, y + 16], [x - 22, y + 2]], 0.3);
  glass(c, sh, { color: Gl.base, pieces: 2, lead: 3, lightAmt: 0.4, vary: 0.1 });
  if (evolved) leadStroke(c, [[x - 22, y - 9], [x + 22, y - 9]], 0, LEAD);
  charge(c, a.charge, x, y - 2, 1.25, evolved ? '#ffe070' : Gl.pale);
}

function headT(ctx, sp) {
  ctx.translate(NECK[0], NECK[1]);
  ctx.rotate(sp.tilt || 0);
  ctx.scale(HEAD_SCALE, HEAD_SCALE);
  ctx.translate(-NECK[0], -NECK[1]);
}

// Layers: everything beneath the painted features, and everything above them (helms, attribute, frame).
function renderLayers(hero, evolved, px) {
  const a = hero.art;
  const el = hero.element;
  const sp = faceSpec(hero);
  const rng = makeRng(hero.id.length * 11 + (evolved ? 5 : 0));
  const mk = () => { const c = makeCanvas(px, px * (H / W)); const x = c.getContext('2d'); x.scale(px / W, px / W); return [c, x]; };
  const [under, ctx] = mk();
  const clip = archPath(0);
  ctx.save();
  ctx.clip(clip.path);
  background(ctx, el, evolved, rng);
  canopy(ctx, evolved);
  if (a.wings === 'moth' && evolved) {
    for (const s of [-1, 1]) glass(ctx, shapeSmooth([[100, 170], [100 + s * 40, 120], [100 + s * 84, 96], [100 + s * 90, 150], [100 + s * 60, 200]], 0.45), { color: '#5d2aa3', pieces: 6, lead: 2.4, lightAmt: 0.4, palette: ['#a46cf0', '#2fb59a'], paletteChance: 0.3 });
  }
  ctx.save(); headT(ctx, { tilt: (sp.tilt || 0) * 0.5 }); nimbus(ctx, el, evolved); ctx.restore();
  garb(ctx, a, el, evolved, rng);
  ctx.save();
  headT(ctx, sp);
  headBack(ctx, a);
  hair(ctx, a, true);
  face(ctx, a, sp);
  hair(ctx, a, false);
  beard(ctx, a);
  ctx.restore();
  ctx.restore();
  const [over, o] = mk();
  o.save();
  o.clip(clip.path);
  o.save();
  headT(o, sp);
  headgear(o, a, el, evolved);
  if (evolved && !['crownhelm', 'jester', 'antlerhelm', 'mothhood'].includes(a.head)) {
    // the Exalted wear a gilt fillet-crown
    glass(o, shapePoly([[80, 78], [82, 64], [88, 72], [94, 58], [100, 68], [106, 58], [112, 72], [118, 64], [120, 78], [100, 74]]), { color: '#ffd860', pieces: 2, lead: 1.8, lightAmt: 0.6 });
  }
  o.restore();
  attribute(o, a, el, evolved);
  arms(o, a, el, evolved);
  o.restore();
  border(o, el, evolved);
  return { under, over, sp, skin: SKIN[a.skin || 0], px };
}

// Paint the living features (brows, eyes, nose, mouth) for an expression, in portrait units.
function features(ctx, L, expr) {
  ctx.save();
  headT(ctx, L.sp);
  paintFeatures(ctx, L.sp, expr || NEUTRAL, L.skin);
  ctx.restore();
}

const layerCache = new Map();
function layers(hero, evolved, px) {
  const key = hero.id + (evolved ? '+' : '') + px;
  if (!layerCache.has(key)) layerCache.set(key, renderLayers(hero, evolved, px));
  return layerCache.get(key);
}

function render(hero, evolved, px, expr) {
  const L = layers(hero, evolved, px);
  const c = makeCanvas(px, px * (H / W));
  const x = c.getContext('2d');
  x.drawImage(L.under, 0, 0);
  x.save(); x.scale(px / W, px / W); features(x, L, expr); x.restore();
  x.drawImage(L.over, 0, 0);
  return c;
}

const cache = new Map();
// expr: optional named expression ('fierce' for the skill cutscene) or an expression object
export function portrait(hero, evolved, px, expr = null) {
  const key = hero.id + (evolved ? '+' : '') + px + (expr ? (typeof expr === 'string' ? expr : JSON.stringify(expr)) : '');
  if (!cache.has(key)) cache.set(key, render(hero, evolved, px, typeof expr === 'string' ? EXPRS[expr] : expr));
  return cache.get(key);
}
export const EXPRS = { fierce: { fierce: 1, blink: 0, wince: 0 }, wince: { wince: 1, blink: 0, fierce: 0 } };

export const PORTRAIT_ASPECT = H / W;

// The face is the heart of the bust: a square crop around the (scaled) head.
const CROP = 98;
const CX = FC[0], CY = NECK[1] + (FC[1] - NECK[1]) * HEAD_SCALE + 1;
const CROP_X = CX - CROP / 2, CROP_Y = CY - CROP / 2;
const bustCache = new Map();
export function bust(hero, evolved, px) {
  const key = hero.id + (evolved ? '+' : '') + px;
  if (bustCache.has(key)) return bustCache.get(key);
  const c = makeCanvas(px, px);
  drawBust(c.getContext('2d'), hero, evolved, 0, 0, px, null, px);
  bustCache.set(key, c);
  return c;
}

// Draw a living bust: the baked layers with features painted live for this expression.
// devPx = the size in device pixels the layers should be prepared for.
export function drawBust(ctx, hero, evolved, x, y, size, expr, devPx = size * 2) {
  const lpx = Math.round((devPx * W) / CROP);
  const L = layers(hero, evolved, lpx);
  const k = lpx / W; // layer px per portrait unit
  ctx.drawImage(L.under, CROP_X * k, CROP_Y * k, CROP * k, CROP * k, x, y, size, size);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, size, size); ctx.clip();
  ctx.translate(x, y);
  ctx.scale(size / CROP, size / CROP);
  ctx.translate(-CROP_X, -CROP_Y);
  features(ctx, L, expr);
  ctx.restore();
  ctx.drawImage(L.over, CROP_X * k, CROP_Y * k, CROP * k, CROP * k, x, y, size, size);
}
