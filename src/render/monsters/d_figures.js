// Figures: the drowned and the hollow, wild men, sea-folk, empty knights, devils, the Green Man.
// Gothic proportions: long bodies, small heads, robes falling in hooked folds.
import { frameFor, P, chain, leg, mane, leaf, thorns, furStrokes, folds, ribs, batWing, heraldicWing, pane, taper, smooth, poly, ellipse, brush, line, scrape, dot, smudge, glow, scales, plumage, hatch, TRACE, TRACE_S, shade, mix, makeRng, spline, resample, tangentAt, TAU } from './build.js';
import { eyeG, fangs, tongue, talons, flames, pearls, cut, lock } from './kit.js';
import { body } from './beastkit.js';

// A face painted the way thirteenth-century glass-painters did it (as on the heroes): a pane of flesh,
// bone or stone glass; a smoky matt badgered into sockets, cheek hollows and the shadow side, with
// highlights scraped back; then heavy trace — arched brows feathered with hairs, almond eyes under a
// thick lid, the nose in one line from the brow curling into the nostril, a small hard mouth.
// Monsters get it wrong on purpose: staring whites, eyes too many or too low, sorrow, hunger.
// Units follow src/render/faces.js (eyes at ±11, mouth at ~21) scaled to rx × ry.
// o: { rx, ry, skin, tilt, lead,
//      eyes: 'open'|'stare'|'blank'|'closed'|'hollow'|'glow', eyeCol, extra (0..3 more eyes), eyeY, eyeW,
//      brow (-1 fierce … 1 grief), browW, lids 0..1, nose: 'long'|'hooked'|'broad', mouth: 'grim'|'open'|'wail'|'grin'|'fangs'|'sewn',
//      mouthW, hollow 0..1 (sunken cheeks), lines 0..1 (age), tears, beard (locks), horns, ears: 'pointed', paint(cc, T) }
export function face(c, cx, cy, o = {}) {
  const rx = o.rx || 12, ry = o.ry || 15, qx = rx / 19, qy = ry / 29, kr = (qx + qy) / 2, k = kr * (o.weight ?? 1.6);
  const a = o.tilt || 0, ca = Math.cos(a), sa = Math.sin(a);
  const T = (x, y) => { const X = x * qx, Y = y * qy; return [cx + X * ca - Y * sa, cy + X * sa + Y * ca]; };
  const W = (pts) => pts.map((p) => T(p[0], p[1]));
  const skin = o.skin || '#e6d2bc', lead = o.lead ?? 2.6;
  const browIn = (o.brow ?? -0.3) * 2.6, bw = (o.browW ?? 2.8) * k, lids = o.lids ?? 0.5;
  const eyes = o.eyes || 'open', eyeY = o.eyeY ?? -2, eyeW = o.eyeW ?? 1;
  const hollow = o.hollow ?? 0, age = o.lines ?? 0.4;
  // horns rise from the temples behind the face, ribbed like a ram's
  if (o.horns) for (const s of [-1, 1]) {
    const hp = W([[s * 11, -22], [s * 20, -36], [s * 30, -42], [s * 34, -54]]);
    const q = spline(hp, 6);
    pane(c, taper(hp, (t) => (9 - 7 * t) * kr, 6), o.hornCol || '#3a2416', { lead: lead * 0.8, cuts: 0, mattAmt: 0.3, paint: (cc) => { for (let i = 2; i < q.length - 1; i += 2) { const [tx, ty] = tangentAt(q, i), w = (9 - 7 * i / (q.length - 1)) * kr * 0.55; line(cc, [[q[i][0] - ty * w, q[i][1] + tx * w], [q[i][0] + ty * w, q[i][1] - tx * w]], 1.2 * k, TRACE, 1); } scrape(cc, q.slice(1, -2), 1.1 * k, 0.4); } });
  }
  if (o.ears === 'pointed') for (const s of [-1, 1]) pane(c, poly(W([[s * 16, -12], [s * 30, -24], [s * 22, -2], [s * 17, 4]])), shade(skin, -0.1), { lead: lead * 0.8, cuts: 0, mattAmt: 0.4, paint: (cc) => line(cc, W([[s * 18, -6], [s * 26, -20]]), 1.4 * k, TRACE_S) });
  const outline = smooth(W(o.outline || [[0, -30], [11, -27], [17, -19], [19, -6], [18, 6], [15, 17], [9, 25], [0, 29], [-9, 25], [-15, 17], [-18, 6], [-19, -6], [-17, -19], [-11, -27]]), 6);
  pane(c, outline, skin, { lead, cuts: 0, mattDir: [0.5, 0.8], mattAmt: 0.24, light: 0.35, edge: 0.4, glow: 0.12, model: 0.55, lightAt: [0.42, 0.3], paint: (cc) => {
    const sm = (x, y, rX, rY, al, col) => smudge(cc, ...T(x, y), rX * kr, rY * kr, al, col);
    // the matt: sockets, temples, cheek hollows, the shadow side of the nose, under nose and lip
    for (const s of [-1, 1]) {
      sm(s * 17, -14, 9, 16, 0.26);
      sm(s * 11, eyeY - 3, 12, 8, 0.5 + lids * 0.12 + (eyes === 'stare' ? 0.12 : 0));
      sm(s * 5.5, eyeY - 5, 4, 6, 0.36);
      sm(s * 14, 14, 8, 12, 0.24 + hollow * 0.4);
      if (hollow) sm(s * 11, 9, 6, 9, hollow * 0.3);
    }
    sm(-4.8, 3, 4.2, 12, 0.46); sm(0, 15, 7, 3, 0.42); sm(0, 25, 7, 3, 0.4);
    // highlights scraped out: brow ridge, the bridge of the nose, cheekbones, chin
    glow(cc, ...T(0, -21), 12 * kr, 6 * kr, 0.4); glow(cc, ...T(1.4, 1), 2.2 * kr, 10 * kr, 0.5);
    for (const s of [-1, 1]) glow(cc, ...T(s * 10, 6), 6 * kr, 3 * kr, 0.32);
    // stickwork hatching down the shadow cheek and under the brows
    for (let i = 0; i < 7; i++) { const y = -8 + i * 4.2; line(cc, W([[-18, y], [-15 + i * 0.3, y + 2.4], [-12 + i * 0.4, y + 5.2]]), 0.6 * k, 'rgba(48,22,10,0.42)', 3); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) line(cc, W([[s * (6 + i * 2.6), -8.6 + eyeY + 2], [s * (7.2 + i * 2.6), -6.2 + eyeY + 2]]), 0.5 * k, 'rgba(48,22,10,0.4)', 2);
    // lines of age, grief or hunger
    const wl = 'rgba(40,18,8,0.6)';
    for (let i = 0; i < 1 + Math.round(age * 2); i++) line(cc, W([[-11 + i * 1.5, -20 - i * 4], [0, -21.5 - i * 4 - age - Math.max(0, browIn) * 0.4], [11 - i * 1.5, -20 - i * 4]]), (0.8 + age * 0.4) * k, wl);
    for (const s of [-1, 1]) {
      line(cc, W([[s * 6.5, 11], [s * (10 + age), 18], [s * (9.5 + age), 26]]), (0.8 + age * 0.5) * k, wl);
      line(cc, W([[s * 7, eyeY + 5.5], [s * 11, eyeY + 7 + age], [s * 15.5, eyeY + 5]]), (0.6 + age * 0.5) * k, wl);
      if (browIn < -0.5) line(cc, W([[s * 2.2, -13], [s * 1.8, -6]]), 1.1 * k, wl);
    }
    // brows: arched, thick in the middle, feathered with short hairs
    for (const s of [-1, 1]) {
      const inY = -10.4 + eyeY + 2 - browIn * 1.3, midY = -13.4 + eyeY + 2 - (o.arch ?? 1.4), outY = -10.5 + eyeY + 2 + Math.min(0, browIn) * 0.5;
      const bp = [[s * 4.2, inY], [s * 10, midY], [s * 19, outY]];
      brush(cc, W(bp), bw * 1.05, TRACE, 'both');
      const q = spline(W(bp), 5);
      cc.strokeStyle = 'rgba(42,20,8,0.8)'; cc.lineWidth = 0.55 * k; cc.lineCap = 'round';
      for (let i = 1; i < q.length - 1; i++) { const [x0, y0] = q[i], [x1, y1] = q[i + 1], dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, up = ny < 0 ? 1 : -1, hl = bw * (0.8 + 0.4 * Math.sin(i * 2.1)); cc.beginPath(); cc.moveTo(x0 - nx * up * hl * 0.4, y0 - ny * up * hl * 0.4); cc.lineTo(x0 + nx * up * hl + dx / L * hl * 0.8, y0 + ny * up * hl + dy / L * hl * 0.8); cc.stroke(); }
    }
    // eyes
    const eye = (ex, ey, w, s, vertical = false, scl = 1) => {
      const stare = eyes === 'stare', open = stare ? 1.25 : eyes === 'closed' ? 0 : 0.9;
      const upH = 4.9 * open * scl, loH = (stare ? 3.6 : 2.3) * Math.max(open, 0.25) * scl, lidDrop = (stare ? 0 : lids * 1.7) * scl;
      const L2 = (x, y) => vertical ? T(ex + (y - ey), ey + (x - ex) * 1) : T(x, y);
      const inner = L2(ex - s * w, ey + 0.6), outer = L2(ex + s * w, ey - 0.4), up = L2(ex - s * w * 0.15, ey - upH * 2 + lidDrop * 2), lo = L2(ex + s * w * 0.1, ey + loH * 1.6);
      const al = new Path2D(); al.moveTo(...inner); al.quadraticCurveTo(...up, ...outer); al.quadraticCurveTo(...lo, ...inner); al.closePath();
      if (eyes === 'closed') {
        brush(cc, [inner, L2(ex, ey + 1.6), outer], 2.6 * k * scl, TRACE, 'both');
        line(cc, [L2(ex - s * w * 0.6, ey - 2.4), L2(ex, ey - 3.6), L2(ex + s * w * 0.8, ey - 2.2)], 0.9 * k, 'rgba(36,16,6,0.7)');
        if (o.tears) for (let i = 0; i < 2; i++) brush(cc, [L2(ex + s * (i * 2 - 1), ey + 2), L2(ex + s * (i * 2 - 0.6), ey + 9), L2(ex + s * (i * 2 - 1.4), ey + 16)], 1.3 * k, 'rgba(26,12,5,0.7)', 'start');
        return;
      }
      if (eyes === 'hollow') {
        cc.fillStyle = '#070405'; cc.fill(al); cc.save(); cc.clip(al); smudge(cc, ...L2(ex, ey), w * kr * 1.1, w * kr * 0.8, 0.5, '0,0,0'); cc.restore();
        brush(cc, [L2(ex, ey + 2.5), L2(ex + s * 0.6, ey + 10), L2(ex - s * 0.4, ey + 18)], 1.8 * k, 'rgba(8,4,4,0.85)', 'start');
      } else {
        cc.save(); cc.clip(al);
        if (eyes === 'glow') { const [gx, gy] = L2(ex, ey); const g = cc.createRadialGradient(gx, gy, 0, gx, gy, w * kr * 1.1); g.addColorStop(0, '#ffffff'); g.addColorStop(0.45, o.eyeCol || '#fff1a8'); g.addColorStop(1, shade(o.eyeCol || '#fff1a8', -0.35)); cc.fillStyle = g; cc.fill(al); }
        else { cc.fillStyle = eyes === 'blank' ? '#dfe4dc' : '#f7f2e6'; cc.fill(al); }
        const [tx0, ty0] = L2(ex, ey - upH); const lg = cc.createLinearGradient(tx0, ty0, ...L2(ex, ey + 1)); lg.addColorStop(0, 'rgba(70,40,20,0.55)'); lg.addColorStop(1, 'rgba(70,40,20,0)'); cc.fillStyle = lg; cc.fill(al);
        if (eyes === 'open' || eyes === 'stare' || eyes === 'glow') {
          const ri = (stare ? 2.5 : 3.7) * (o.iris ?? 1) * scl, [ix, iy] = L2(ex + (o.gaze || 0) * (w - ri), ey + (stare ? 0 : 0.5));
          if (eyes !== 'glow') { cc.fillStyle = o.eyeCol || '#2a170c'; cc.beginPath(); cc.arc(ix, iy, ri * kr, 0, TAU); cc.fill(); cc.strokeStyle = TRACE; cc.lineWidth = 0.8 * k; cc.stroke(); }
          cc.fillStyle = '#0a0402'; cc.beginPath(); cc.arc(ix, iy, ri * kr * (eyes === 'glow' ? 0.3 : 0.5), 0, TAU); cc.fill();
          if (eyes !== 'glow') { cc.fillStyle = 'rgba(255,252,240,0.9)'; cc.beginPath(); cc.arc(ix - ri * kr * 0.35, iy - ri * kr * 0.38, ri * kr * 0.22, 0, TAU); cc.fill(); }
        }
        cc.restore();
        if (eyes === 'glow') { cc.save(); cc.globalCompositeOperation = 'lighter'; smudge(cc, ...L2(ex, ey), w * kr * 1.4, w * kr, 0.35, '255,236,170'); cc.restore(); }
        cc.strokeStyle = 'rgba(30,14,6,0.85)'; cc.lineWidth = 0.9 * k * scl; cc.lineCap = 'round'; cc.beginPath(); cc.moveTo(...L2(ex - s * w * 0.55, ey + loH * 0.75)); cc.quadraticCurveTo(...lo, ...outer); cc.stroke();
      }
      // the heavy upper lid, its crease above, a flick of lash at the outer corner
      brush(cc, [inner, L2(ex - s * w * 0.15, ey - upH * 1.02 + lidDrop), outer], (2.8 + lids * 0.8) * k * scl, TRACE, 'both');
      line(cc, [L2(ex - s * w * 0.75, ey - upH * 0.5 - 1.8), L2(ex - s * w * 0.1, ey - upH - 2.6 + lidDrop * 0.6), L2(ex + s * w * 0.95, ey - upH * 0.55 - 1.6)], (0.8 + lids * 0.5) * k, 'rgba(36,16,6,0.78)');
      line(cc, [outer, L2(ex + s * (w + 2), ey - 1.6)], 1.1 * k, TRACE);
    };
    const ew = 7.1 * eyeW;
    for (const s of [-1, 1]) eye(s * 11, eyeY, ew, s);
    if (o.extra >= 1) eye(0, -17, 5, 1, true, 0.8);         // a third eye, upright, in the brow
    if (o.extra >= 2) for (const s of [-1, 1]) eye(s * 12, 9, 4.5, s, false, 0.62); // more, in the cheeks
    // nose: one line from the brow down the shadow side, curling into the nostril
    const ns = -1, hook = o.nose === 'hooked', broad = o.nose === 'broad';
    const nb = hook ? [3.2, 5.6, 6.2] : broad ? [3.8, 4.6, 7.4] : [3.3, 3.6, 5.6], tipY = hook ? 14.5 : 13.6;
    const bI = -10.4 + eyeY + 2 - browIn * 1.3;
    brush(cc, W([[ns * 4.6, bI + 0.5], [ns * nb[0], -1], [ns * nb[1], tipY - 5], [ns * nb[2], tipY - 0.5]]), 2.3 * k, TRACE, 'start');
    brush(cc, W([[ns * nb[2], tipY - 0.8], [ns * (nb[2] + 0.9), tipY + 1.6], [ns * (nb[2] - 0.7), tipY + 3.3], [ns * (nb[2] - 2.4), tipY + 2], [ns * (nb[2] - 1.9), tipY + 0.4]]), 2 * k, TRACE, 'end');
    if (hook) brush(cc, W([[ns * 1, tipY - 2], [1.5, tipY + 1.5], [0, tipY + 4]]), 1.6 * k, TRACE, 'both');
    line(cc, W([[ns * (nb[2] - 2.8), tipY + 3], [ns * 0.5, tipY + 3.4], [-ns * 1.8, tipY + 3]]), 1 * k, 'rgba(40,18,8,0.75)');
    brush(cc, W([[-ns * (nb[2] - 1.2), tipY + 0.2], [-ns * (nb[2] - 0.6), tipY + 1.8], [-ns * (nb[2] - 2.4), tipY + 2.6]]), 1.6 * k, TRACE, 'start');
    // mouth
    const m = o.mouth || 'grim', mw = 7 * (o.mouthW ?? 1), my = 21.5;
    if (m === 'open' || m === 'wail') {
      const oh = m === 'wail' ? 6.5 : 3.6, ow = m === 'wail' ? mw * 0.55 : mw * 0.75;
      cc.fillStyle = '#1a0604'; cc.beginPath(); cc.ellipse(...T(0, my + oh * 0.4), ow * qx, oh * qy, a, 0, TAU); cc.fill();
      brush(cc, W([[-ow - 1, my + oh * 0.1], [0, my - oh * 0.75], [ow + 1, my + oh * 0.1]]), 1.8 * k, TRACE, 'both');
      line(cc, W([[-ow * 0.7, my + oh * 1.6], [0, my + oh * 1.85], [ow * 0.7, my + oh * 1.6]]), 1 * k, 'rgba(40,18,8,0.7)');
    } else if (m === 'grin' || m === 'fangs') {
      // too wide, the teeth set like a fence: hunger
      const gw = mw * 1.5;
      const gp = new Path2D(); gp.moveTo(...T(-gw, my - 2)); gp.quadraticCurveTo(...T(0, my + 1), ...T(gw, my - 2)); gp.quadraticCurveTo(...T(0, my + 7), ...T(-gw, my - 2)); gp.closePath();
      cc.fillStyle = '#1a0604'; cc.fill(gp);
      cc.save(); cc.clip(gp); cc.fillStyle = '#efe6cc'; for (let i = -4; i <= 4; i++) { const [x0, y0] = T(i * gw / 4.6, my - 1); cc.fillRect(x0 - 1.1 * kr, y0 - 2 * kr, 2.2 * kr, 3.6 * kr); } cc.restore();
      for (let i = -4; i <= 4; i++) line(cc, W([[i * gw / 4.6 + gw / 9.2, my - 1.4], [i * gw / 4.6 + gw / 9.2, my + 2]]), 0.7 * k, TRACE, 1);
      brush(cc, W([[-gw - 1, my - 2.8], [0, my + 0.4], [gw + 1, my - 2.8]]), 1.9 * k, TRACE, 'both');
      if (m === 'fangs') for (const s of [-1, 1]) pane(cc, poly(W([[s * gw * 0.55, my], [s * gw * 0.8, my], [s * gw * 0.66, my + 8]])), '#efe6cc', { lead: 1, cuts: 0, model: 0, tex: false, glow: 0, mattAmt: 0.2 });
      for (const s of [-1, 1]) line(cc, W([[s * (gw + 0.5), my - 4], [s * (gw + 2), my]]), 0.9 * k, 'rgba(40,18,8,0.7)');
    } else if (m === 'sewn') {
      brush(cc, W([[-mw, my], [0, my + 0.4], [mw, my]]), 1.8 * k, TRACE, 'both');
      for (let i = -3; i <= 3; i++) line(cc, W([[i * 2, my - 2.4], [i * 2 + 0.4, my + 2.6]]), 0.9 * k, TRACE, 1);
    } else {
      const corner = o.smile ? -o.smile * 2 : 1.6;
      brush(cc, W([[-mw, my + corner], [-mw * 0.5, my - 0.4 + corner * 0.25], [0, my + 0.2], [mw * 0.5, my - 0.4 + corner * 0.25], [mw, my + corner]]), 2 * k, TRACE, 'both');
      for (const sx of [-1, 1]) dot(cc, ...T(sx * mw, my + corner), 0.9 * k);
      brush(cc, W([[-mw * 0.4, my + 3.6], [0, my + 4.2], [mw * 0.4, my + 3.6]]), 1.1 * k, 'rgba(40,18,8,0.6)', 'both');
    }
    line(cc, W([[-4, 25], [0, 25.8], [4, 25]]), 0.9 * k, 'rgba(40,18,8,0.55)');
    // hair in carved, curling locks low over the brow (the Met devil)
    if (o.hair) for (let i = -4; i <= 4; i++) { const x = i * 4.4; lock(cc, T(x, -32), T(x + (i % 2 ? 2.5 : -2.5), -19 + Math.abs(i) * 0.8), 7 * kr * 1.4, i % 2 ? 1 : -1); }
    if (o.paint) o.paint(cc, T, k);
  } });
  // a beard cut into carved, curling locks, as on the Met's devil
  if (o.beard) {
    const bs = smooth(W([[-15, 14], [-12, 30], [-6, 44], [0, 52], [6, 44], [12, 30], [15, 14], [8, 26], [0, 29], [-8, 26]]), 6);
    pane(c, bs, o.beardCol || shade(skin, -0.28), { lead: lead * 0.9, cuts: 0, mattAmt: 0.35, paint: (cc) => {
      for (let i = -3; i <= 3; i++) lock(cc, T(i * 3.6, 24 + Math.abs(i) * -1.5), T(i * 2.2 + (i % 2 ? 2 : -2), 44 - Math.abs(i) * 2.6), 7 * kr * 1.3, i % 2 ? 1 : -1);
    } });
  }
}

// ─────────────── The Drowned Brother: a hooded monk, water pouring from his mouth ───────────────
export function drowned_monk(tpl) {
  const J = P(tpl.element);
  const robe = '#2e5468', robe2 = '#3c6a7a', cowl = '#22404e', skin = '#bccbb4', water = '#5ab0d8', kelp = '#3a6a2a';
  return {
    frame: frameFor(tpl, { kind: 'quatre', ground: false }), ground: 200, core: [100, 100], glow: J.glow, floating: true,
    parts: [
      { name: 'robe', z: 1, pivot: [100, 120], anim: { type: 'swaybob', amp: 0.02, speed: 0.3, bob: 1.5 }, react: { lunge: { dy: 6, s: 0.06 }, recoil: { rot: -0.04, dy: -4 } }, draw: (c) => {
        // the hem dissolves into scalloped waves
        const hem = []; for (let i = 0; i <= 8; i++) hem.push([60 + i * 10, 172 + (i % 2 ? 8 : 0)]);
        const body = smooth([[86, 70], [114, 70], [128, 96], [140, 140], [140, 172], ...hem.slice().reverse(), [60, 172], [60, 140], [72, 96]], 5);
        pane(c, body, robe, { lead: 3, mattDir: [0.8, 0.5], mattAmt: 0.42, paint: (cc, b) => { folds(cc, b, 6, { top: 0.25, w: 1.7, seed: 4 }); for (let i = 0; i < 8; i++) line(cc, [[64 + i * 10, 168], [69 + i * 10, 164], [74 + i * 10, 168]], 0.8, 'rgba(255,248,226,0.4)', 2); } });
        cut(c, [[100, 100], [98, 140], [101, 172]], 2, 7);
        // sleeves, and the book with its red cross held in clasped hands
        pane(c, smooth([[70, 96], [86, 104], [100, 122], [92, 130], [76, 120], [66, 108]], 5), robe2, { lead: 2.6, mattAmt: 0.4, paint: (cc, b) => folds(cc, b, 3, { w: 1.2, seed: 9 }) });
        pane(c, smooth([[130, 96], [114, 104], [100, 122], [108, 130], [124, 120], [134, 108]], 5), robe2, { lead: 2.6, mattAmt: 0.4, paint: (cc, b) => folds(cc, b, 3, { w: 1.2, seed: 10 }) });
        pane(c, poly([[88, 110], [112, 110], [114, 132], [86, 132]]), '#6b2a1a', { lead: 2.4, paint: (cc) => { brush(cc, [[100, 114], [100, 128]], 2, '#e0b030', 'none'); brush(cc, [[93, 119], [107, 119]], 2, '#e0b030', 'none'); } });
        for (const [x, s] of [[84, -1], [116, 1]]) pane(c, ellipse(x + s * -2, 124, 5, 4), skin, { lead: 2, mattAmt: 0.3 });
        // kelp trailing from the sleeves
        for (const [x, y, s] of [[66, 112, -1], [134, 112, 1]]) pane(c, taper([[x, y], [x + s * 6, y + 18], [x + s * 2, y + 34], [x + s * 8, y + 50]], [5, 1.4], 5), kelp, { lead: 1.6, tex: false });
      } },
      { name: 'water', z: 2, parent: 'head', pivot: [100, 70], anim: { type: 'flicker', amp: 0.08, speed: 0.9 }, react: { lunge: { s: 0.3, dy: 6 } }, draw: (c) => {
        for (const [dx, w, col] of [[-5, 7, water], [1, 9, '#8fd0ea'], [6, 6, water], [-1, 4, '#d8f2fa']]) pane(c, taper([[100 + dx * 0.3, 70], [101 + dx, 86], [98 + dx * 1.6, 104], [102 + dx * 2.4, 128], [98 + dx * 3, 150]], [w, w * 0.7], 6), col, { lead: 1.8, light: 0.3, mattAmt: 0.15, tex: false, paint: (cc) => { scrape(cc, [[99 + dx, 68], [100 + dx * 1.6, 104], [99 + dx * 3, 146]], 0.9, 0.6); for (let i = 0; i < 4; i++) line(cc, [[96 + dx * 1.5, 84 + i * 16], [100 + dx * 1.7, 88 + i * 16]], 0.7, TRACE_S, 1); } });
        for (const [x, y] of [[82, 152], [118, 156], [92, 166], [110, 140]]) pane(c, ellipse(x, y, 2.4, 3.2), '#d8f2fa', { lead: 1.2, tex: false });
      } },
      { name: 'head', z: 3, parent: 'robe', pivot: [100, 70], anim: { type: 'sway', amp: 0.04, speed: 0.35 }, react: { lunge: { dy: 4, s: 0.06 }, recoil: { rot: -0.12 } }, draw: (c) => {
        // the cowl, deep, with his face sunk in it
        pane(c, smooth([[100, 20], [124, 32], [130, 62], [122, 82], [100, 88], [78, 82], [70, 62], [76, 32]], 6), cowl, { lead: 3, mattDir: [0, 1], mattAmt: 0.5, paint: (cc, b) => { folds(cc, b, 3, { top: 0.05, w: 1.2, seed: 2 }); smudge(cc, 100, 56, 20, 22, 0.55); } });
        face(c, 100, 55, { rx: 17, ry: 22, skin, eyes: 'blank', mouth: 'wail', brow: 1, lids: 0.8, hollow: 0.7, lines: 0.7, tilt: 0.1, lead: 2.6 });
        // drowned hair, lank, under the hood
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) brush(c, [[100 + s * (6 + i * 2), 42], [100 + s * (10 + i * 2), 56], [100 + s * (9 + i * 2), 68]], 1.4, '#22301a', 'both');
      } },
    ],
  };
}

// ─────────────── The Hollow Saint: a saint's statue with a black halo and nothing behind its face ───────────────
export function hollow_saint(tpl) {
  const J = P(tpl.element);
  const robe = '#dcdcca', robe2 = '#c8cab4', flesh = '#e8dcc8', gold = '#d6a01e', black = '#07040a', niche = '#16245e';
  // a hand with too many fingers, too long
  const hand = (c, x, y, a, n, len, col) => {
    pane(c, ellipse(x, y, 4.6, 7, a + Math.PI / 2), col, { lead: 2, cuts: 0, mattAmt: 0.6, light: 0.3, paint: (cc) => { line(cc, [[x - Math.sin(a) * 3, y + Math.cos(a) * 3], [x + Math.cos(a) * 3, y + Math.sin(a) * 3]], 0.8, TRACE_S, 1); } });
    for (let i = 0; i < n; i++) {
      const t = n > 1 ? i / (n - 1) - 0.5 : 0, aa = a + t * 0.7, bx = x + Math.cos(aa) * 5, by = y + Math.sin(aa) * 5;
      const L = len * (1 - Math.abs(t) * 0.35), mid = [bx + Math.cos(aa) * L * 0.5 + Math.cos(aa + 1.57) * 1.2, by + Math.sin(aa) * L * 0.5 + Math.sin(aa + 1.57) * 1.2], tip = [bx + Math.cos(aa - 0.12) * L, by + Math.sin(aa - 0.12) * L];
      pane(c, taper([[bx, by], mid, tip], [3, 1.6], 5), col, { lead: 1.3, cuts: 0, model: 0, tex: false, glow: 0.1, mattAmt: 0.25, paint: (cc) => { for (const u of [0.35, 0.68]) { const px = bx + (tip[0] - bx) * u, py = by + (tip[1] - by) * u; line(cc, [[px - Math.sin(aa) * 1.6, py + Math.cos(aa) * 1.6], [px + Math.sin(aa) * 1.6, py - Math.cos(aa) * 1.6]], 0.7, TRACE, 1); } } });
    }
  };
  return {
    frame: frameFor(tpl, { kind: 'foil', ground: false, frame: { bg: '#2a0f2a', bg2: '#1c0a1e', diaper: 'stars', band: gold, band2: '#9c6e10', border: 'fillet' } }), ground: 200, core: [100, 100], glow: '#b8a8ff', floating: true, fill: 1,
    parts: [
      { name: 'niche', z: 0, pivot: [100, 100], draw: (c) => {
        // the niche he stands in: a pointed arch of night-blue glass, edged in gold
        const arch = smooth([[72, 192], [70, 70], [76, 40], [88, 22], [100, 10], [112, 22], [124, 40], [130, 70], [128, 192]], 6);
        pane(c, arch, niche, { lead: 3, cuts: 2, light: 0.35, mattAmt: 0.3, paint: (cc, b) => { for (let i = 0; i < 18; i++) { const x = 76 + (i % 4) * 16 + (Math.floor(i / 4) % 2) * 8, y = 40 + Math.floor(i / 4) * 34; dot(cc, x, y, 1.6, 'rgba(255,240,190,0.55)'); } } });
        pane(c, taper([[70, 192], [70, 70], [76, 40], [88, 22], [100, 10], [112, 22], [124, 40], [130, 70], [130, 192]], [5, 5], 6, false), gold, { lead: 1.8, cuts: 0, model: 0 });
      } },
      { name: 'halo', z: 1, parent: 'head', pivot: [100, 44], anim: { type: 'spin', amp: 0.05, speed: 0.06 }, draw: (c) => {
        // a gilded halo, cracked through, a piece of it gone
        const q = []; for (let i = 0; i <= 60; i++) { const a = -1.2 + (i / 60) * (TAU - 0.7); q.push([100 + Math.cos(a) * 28, 44 + Math.sin(a) * 28]); }
        pane(c, taper(q, [10, 10], 1, false), gold, { lead: 2.4, cuts: 3, light: 0.8, glow: 0.35, paint: (cc) => { for (let i = 0; i < 20; i++) { const a = -1.1 + i * 0.27; dot(cc, 100 + Math.cos(a) * 28, 44 + Math.sin(a) * 28, 1.3, TRACE); } } });
        for (const a of [0.6, 2.3, 4.1]) cut(c, [[100 + Math.cos(a) * 22, 44 + Math.sin(a) * 22], [100 + Math.cos(a + 0.08) * 28, 44 + Math.sin(a + 0.08) * 28], [100 + Math.cos(a - 0.05) * 34, 44 + Math.sin(a - 0.05) * 34]], 2.2, 9);
        // the broken shard, hanging loose
        pane(c, poly([[100 + Math.cos(-1.75) * 24, 44 + Math.sin(-1.75) * 24], [100 + Math.cos(-1.4) * 33, 44 + Math.sin(-1.4) * 33 - 4], [100 + Math.cos(-1.25) * 25, 44 + Math.sin(-1.25) * 25 - 6]]), gold, { lead: 1.8, cuts: 0 });
      } },
      { name: 'robe', z: 2, pivot: [100, 186], anim: { type: 'sway', amp: 0.012, speed: 0.22 }, react: { lunge: { dy: 4, s: 0.03 }, recoil: { rot: -0.03, dy: -3 } }, draw: (c) => {
        // a body too tall and too narrow; the robe falls in long parallel folds
        const folds = (cc, x0, x1) => { for (let x = x0; x < x1; x += 3.2) { brush(cc, [[x + (x - 100) * 0.05, 78], [x + (x - 100) * 0.1, 130], [x + (x - 100) * 0.22, 184]], 1.1, 'rgba(30,16,8,0.62)', 'both'); } };
        // a ruby mantle hangs from the shoulders behind him, its hood framing the head
        const mantle = smooth([[82, 70], [78, 52], [82, 28], [100, 19], [118, 28], [122, 52], [118, 70], [128, 110], [136, 150], [140, 190], [118, 193], [100, 190], [82, 193], [60, 190], [64, 150], [72, 110]], 6);
        pane(c, mantle, '#8c1424', { lead: 3.4, cuts: 3, seed: 33, light: 0.7, glow: 0.3, mattAmt: 0.75, paint: (cc) => { for (const s of [-1, 1]) for (let i = 0; i < 4; i++) brush(cc, [[100 + s * (19 + i * 3), 76], [100 + s * (22 + i * 4.2), 130], [100 + s * (24 + i * 5.2), 186]], 1.2, 'rgba(20,4,6,0.6)', 'both'); for (let y = 90; y < 186; y += 14) for (const s of [-1, 1]) dot(cc, 100 + s * (31 + (y - 90) * 0.08), y, 1.4, 'rgba(255,205,90,0.7)'); } });
        body(c, [[89, 70], [100, 66], [111, 70], [112, 110], [114, 150], [116, 188], [100, 192], [84, 188], [86, 150], [88, 110]], [
          [[94, 60], [93.5, 120], [92, 200]], [[106, 60], [106.5, 120], [108, 200]],
        ], [
          { color: robe2, mattDir: [1, 0.2], paint: (cc) => folds(cc, 83, 94) },
          { color: robe, paint: (cc) => { folds(cc, 95, 106); for (let y = 84; y < 186; y += 12) dot(cc, 100, y, 1.8, 'rgba(165,18,30,0.8)'); } },
          { color: robe2, mattDir: [-1, 0.2], paint: (cc) => folds(cc, 107, 117) },
        ], { seed: 21, lead: 3.4, cutLead: 2.4 });
        // the long neck, longer than any neck should be
        pane(c, taper([[100, 72], [100, 58]], [9, 8], 2), flesh, { lead: 2, cuts: 0, mattAmt: 0.4 });
        // the other hand, low at his side, holds a face: his own, serene, smiling
        pane(c, taper([[114, 76], [120, 102], [118, 122]], [9, 7], 5), robe2, { lead: 2.4, cuts: 0, paint: (cc, b) => { for (let i = 0; i < 4; i++) line(cc, [[118 + i * 1.6, 82], [121 + i * 1.6, 118]], 0.8, TRACE_S, 1); } });
        face(c, 124, 142, { rx: 12, ry: 16, skin: '#f0e6d2', eyes: 'open', eyeCol: '#2a3a6a', brow: 0.2, lids: 0.6, mouth: 'grim', smile: 0.8, lines: 0, lead: 2.4 });
        hand(c, 118, 124, Math.PI * 0.42, 5, 18, flesh);
      } },
      { name: 'head', z: 3, parent: 'robe', pivot: [100, 62], anim: { type: 'sway', amp: 0.035, speed: 0.2 }, react: { lunge: { dy: 5, s: 0.06 }, recoil: { rot: -0.12 } }, draw: (c) => {
        // a beautiful face from the nose up — eyes painted shut, weeping black — and below, nothing
        face(c, 100, 44, { rx: 14.5, ry: 20, skin: flesh, eyes: 'closed', brow: 0.6, lids: 0.6, mouth: 'grim', lines: 0.1, lead: 2.6, paint: (cc, T, k) => {
          const hole = [T(-20, 10), T(-12, 7), T(-6, 11), T(-2, 6), T(3, 10), T(8, 6), T(13, 10), T(20, 7), T(22, 34), T(-22, 34)];
          const p = new Path2D(); p.moveTo(...hole[0]); for (const v of hole) p.lineTo(...v); p.closePath();
          cc.fillStyle = black; cc.fill(p);
          const g = cc.createRadialGradient(...T(0, 20), 1, ...T(0, 20), 14); g.addColorStop(0, 'rgba(120,90,200,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); cc.fillStyle = g; cc.fill(p);
          cc.strokeStyle = '#15100c'; cc.lineWidth = 2.6; cc.lineJoin = 'miter'; cc.beginPath(); cc.moveTo(...hole[0]); for (let i = 1; i < 8; i++) cc.lineTo(...hole[i]); cc.stroke();
          // black tears run from the sealed eyes down into the dark
          for (const s of [-1, 1]) { brush(cc, [T(s * 8, -3), T(s * 9.5, 2), T(s * 8.5, 8)], 2.8 * k / 1.6, 'rgba(6,3,6,0.95)', 'start'); dot(cc, ...T(s * 8.5, 8.5), 1.6 * k / 1.6, 'rgba(6,3,6,0.95)'); }
        } });
      } },
      { name: 'blessing', z: 4, parent: 'robe', pivot: [86, 80], anim: { type: 'sway', amp: 0.05, speed: 0.3 }, react: { lunge: { rot: 0.3 }, recoil: { rot: -0.15 } }, draw: (c) => {
        // the blessing hand raised: six fingers, each too long
        pane(c, taper([[86, 80], [74, 82], [66, 66]], [10, 8], 5), robe2, { lead: 2.4, cuts: 0, paint: (cc) => { for (let i = 0; i < 3; i++) line(cc, [[84 - i * 3, 80], [70 - i * 1, 70]], 0.8, TRACE_S, 1); } });
        hand(c, 65, 60, -Math.PI / 2, 6, 24, flesh);
      } },
    ],
  };
}

// ─────────────── ABBESS MERROWYN, the Drowned: she rings the drowned bell still ───────────────
export function abbess(tpl) {
  const J = P(tpl.element);
  const habit = '#1c2a3e', veil = '#24365a', wimple = '#e0e2d6', skin = '#b8cad0', bronze = '#b8822a', sea = '#1f6a8a', sea2 = '#2a88a8', gold = '#d6a01e';
  const F = frameFor(tpl, { r: 92, cy: 104, kind: 'quatre', ground: false, gaps: [[-1.9, -1.3], [-0.65, -0.1], [2.5, 3.1]] });
  return {
    frame: F, ground: 206, core: [100, 96], glow: J.glow, boss: true, bodyScale: 1.25, bodyOrigin: [100, 110], floating: true,
    parts: [
      // the great bell, drowned, hanging behind her
      { name: 'bell', z: 0, pivot: [134, -10], anim: { type: 'sway', amp: 0.06, speed: 0.22 }, react: { recoil: { rot: 0.1 } }, draw: (c) => {
        pane(c, taper([[134, -40], [134, -14]], [4, 4], 3), '#5a5a62', { lead: 1.6 });
        pane(c, smooth([[118, -12], [150, -12], [158, 20], [170, 46], [98, 46], [110, 20]], 6), bronze, { lead: 3, mattDir: [1, 0.3], mattAmt: 0.45, paint: (cc, b) => { brush(cc, [[104, 36], [134, 40], [164, 36]], 1.4, TRACE); for (let i = 0; i < 9; i++) dot(cc, 108 + i * 6.4, 40, 1, 'rgba(255,248,226,0.5)'); brush(cc, [[116, 4], [134, 6], [152, 4]], 1.2, TRACE_S); scrape(cc, [[122, -6], [114, 30]], 1, 0.5); } });
        pane(c, ellipse(134, 50, 7, 7), shade(bronze, -0.25), { lead: 2 });
      } },
      // the sea she has become, curling in waves
      ...chain('sea', [[100, 140], [86, 168], [100, 190], [132, 192], [156, 176], [160, 150]], [36, 10], 4, {
        z: 1, color: sea, color2: sea2, anim: { amp: 0.04, speed: 0.3, lag: 0.8 },
        paint: (cc, b) => { for (let i = 0; i < 5; i++) line(cc, [[b.x + i * b.w / 5, b.y + b.h * 0.4], [b.x + i * b.w / 5 + 6, b.y + b.h * 0.3], [b.x + i * b.w / 5 + 12, b.y + b.h * 0.4]], 0.9, 'rgba(255,248,226,0.45)', 2); },
        tip: (c, q) => { const e = q[q.length - 1]; for (let i = 0; i < 3; i++) pane(c, smooth([[e[0] - 8 + i * 6, e[1] + 4], [e[0] - 10 + i * 8, e[1] - 12], [e[0] - 2 + i * 8, e[1] - 16], [e[0] + 2 + i * 6, e[1] + 2]], 4), i % 2 ? sea2 : '#c8e8f0', { lead: 1.6, tex: false }); },
      }),
      { name: 'veilBack', z: 2, parent: 'robe', pivot: [100, 40], anim: { type: 'sway', amp: 0.04, speed: 0.25 }, draw: (c) => {
        pane(c, smooth([[100, 14], [130, 22], [150, 60], [160, 110], [138, 130], [116, 100], [84, 100], [62, 130], [40, 110], [50, 60], [70, 22]], 6), veil, { lead: 3, mattDir: [0, 1], mattAmt: 0.5, paint: (cc, b) => folds(cc, b, 8, { top: 0.15, w: 1.6, seed: 12 }) });
      } },
      { name: 'robe', z: 3, pivot: [100, 120], anim: { type: 'swaybob', amp: 0.015, speed: 0.22, bob: 1.5 }, react: { lunge: { dy: 8, s: 0.06 }, recoil: { rot: -0.04, dy: -6 } }, draw: (c) => {
        pane(c, smooth([[84, 66], [116, 66], [128, 96], [132, 140], [116, 152], [84, 152], [68, 140], [72, 96]], 6), habit, { lead: 3, mattDir: [0.6, 0.6], mattAmt: 0.45, paint: (cc, b) => folds(cc, b, 6, { top: 0.15, w: 1.5, seed: 14 }) });
        // pectoral cross and the bell-rope wound round her hands
        pane(c, poly([[97, 80], [103, 80], [103, 88], [110, 88], [110, 93], [103, 93], [103, 108], [97, 108], [97, 93], [90, 93], [90, 88], [97, 88]]), gold, { lead: 1.6, tex: false });
        pane(c, taper([[134, 40], [128, 70], [112, 110], [100, 118]], [4, 4], 6), '#8a6a3a', { lead: 1.4, paint: (cc, b) => { for (let i = 0; i < 10; i++) line(cc, [[b.x + i * b.w / 10, b.y + i * b.h / 10 - 2], [b.x + i * b.w / 10 + 3, b.y + i * b.h / 10 + 2]], 0.6, TRACE_S, 1); } });
        for (const [x, y] of [[96, 118], [112, 112]]) pane(c, ellipse(x, y, 6, 5), skin, { lead: 2, mattAmt: 0.3 });
      } },
      // the crozier, gold, its crook a curled serpent
      { name: 'crozier', z: 4, parent: 'robe', pivot: [70, 120], anim: { type: 'sway', amp: 0.03, speed: 0.3 }, react: { lunge: { rot: 0.25 }, recoil: { rot: -0.15 } }, draw: (c) => {
        pane(c, taper([[72, 160], [66, 60], [62, 20]], [5, 5], 6), gold, { lead: 2, paint: (cc) => { for (const y of [140, 110, 80]) brush(cc, [[60, y], [74, y - 2]], 1, TRACE); } });
        pane(c, taper([[62, 22], [58, 2], [40, -6], [26, 4], [28, 20], [40, 24], [44, 14]], [6, 3], 6), gold, { lead: 2.2, paint: (cc, b) => scales(cc, b, 4, 0, { mattA: 0.1 }) });
        eyeG(c, 44, 13, 2.4, { color: '#c8ff8a', round: true });
        pane(c, ellipse(65, 62, 7, 5), shade(gold, 0.1), { lead: 2 });
      } },
      { name: 'head', z: 5, parent: 'robe', pivot: [100, 60], anim: { type: 'sway', amp: 0.03, speed: 0.25 }, react: { lunge: { dy: 6, s: 0.08 }, recoil: { rot: -0.12 } }, draw: (c) => {
        pane(c, smooth([[100, 22], [122, 28], [127, 54], [120, 80], [100, 85], [80, 80], [73, 54], [78, 28]], 6), wimple, { lead: 3, mattAmt: 0.36, paint: (cc, b) => folds(cc, b, 4, { top: 0.6, w: 1.1, seed: 2 }) });
        face(c, 100, 52, { rx: 15, ry: 20, skin, eyes: 'stare', eyeCol: '#1a4a5a', extra: 1, mouth: 'open', brow: 1.1, lids: 0.2, lines: 0.6, hollow: 0.6, lead: 2.6 });
        // seaweed hair spilling from under the wimple
        for (const s of [-1, 1]) for (let i = 0; i < 3; i++) pane(c, taper([[100 + s * (14 + i * 3), 44], [100 + s * (20 + i * 4), 62], [100 + s * (16 + i * 5), 82], [100 + s * (22 + i * 5), 100]], [4, 1.2], 5), i % 2 ? '#2a5a2a' : '#3a7a3a', { lead: 1.4, tex: false });
        pane(c, smooth([[78, 26], [100, 16], [122, 26], [118, 32], [100, 26], [82, 32]], 4), '#101a2a', { lead: 2 });
      } },
    ],
  };
}

// ─────────────── Wodewose: the wild man of the wood, shaggy with locks, club raised ───────────────
export function wodewose(tpl) {
  const J = P(tpl.element);
  const fur = '#6a7a3a', fur2 = '#56682e', skin = '#d8b896', ash = '#8a6a3a', leafC = '#2f8a2c';
  const shag = (c, b, n, seed) => { const r = makeRng(seed), sz = 6.5; let row = 0;
    for (let y = b.y + 3; y < b.y + b.h - 2; y += sz * 0.85, row++) for (let x = b.x + (row % 2 ? sz * 0.5 : 0) + 2; x < b.x + b.w - 1; x += sz) {
      const j = (r() - 0.5) * 1.6; c.strokeStyle = TRACE; c.lineWidth = 1.3; c.lineCap = 'round';
      c.beginPath(); c.arc(x + j, y, sz * 0.42, 0.1, Math.PI * 1.25); c.stroke();
      c.strokeStyle = TRACE_S; c.lineWidth = 0.7; c.beginPath(); c.arc(x + j + 0.8, y - 0.6, sz * 0.2, 0.3, Math.PI * 1.4); c.stroke();
      scrape(c, [[x + j - sz * 0.25, y - sz * 0.3], [x + j + sz * 0.15, y - sz * 0.42]], 0.6, 0.35); } };
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [100, 110], glow: J.glow,
    parts: [
      { name: 'legs', z: 0, parent: 'body', pivot: [100, 140], draw: (c) => {
        pane(c, taper([[90, 132], [80, 152], [74, 170]], [18, 12], 5), fur2, { lead: 2.6, mattAmt: 0.4, paint: (cc, b) => shag(cc, b, 10, 2) });
        pane(c, taper([[112, 132], [122, 152], [128, 170]], [18, 12], 5), fur, { lead: 2.6, mattAmt: 0.4, paint: (cc, b) => shag(cc, b, 10, 3) });
        for (const [x, s] of [[72, -1], [130, 1]]) pane(c, smooth([[x - 8, 166], [x + 8, 166], [x + s * 10, 174], [x - s * 8, 174]], 3), skin, { lead: 2 });
      } },
      { name: 'body', z: 1, pivot: [100, 130], anim: { type: 'breathe', amp: 0.03, speed: 0.5 }, react: { lunge: { dy: 4 }, recoil: { rot: -0.05 } }, draw: (c) => {
        pane(c, smooth([[80, 72], [120, 72], [128, 100], [122, 136], [100, 142], [78, 136], [72, 100]], 6), fur, { lead: 3, mattDir: [0.6, 0.6], mattAmt: 0.4, paint: (cc, b) => shag(cc, b, 34, 5) });
        // a girdle of leaves
        for (let i = 0; i < 7; i++) leaf(c, [78 + i * 7.4, 128], [76 + i * 7.4 + (i - 3) * 1.5, 146], 8, i % 2 ? leafC : shade(leafC, 0.15));
      } },
      { name: 'armL', z: 2, parent: 'body', pivot: [80, 80], anim: { type: 'sway', amp: 0.05, speed: 0.5 }, draw: (c) => {
        pane(c, taper([[80, 80], [64, 104], [58, 124]], [16, 11], 5), fur2, { lead: 2.6, mattAmt: 0.4, paint: (cc, b) => shag(cc, b, 8, 7) });
        pane(c, ellipse(58, 128, 6, 6), skin, { lead: 2 });
      } },
      { name: 'head', z: 3, parent: 'body', pivot: [100, 70], anim: { type: 'sway', amp: 0.04, speed: 0.4 }, react: { lunge: { dx: -4, dy: 3 }, recoil: { rot: -0.12 } }, draw: (c) => {
        // shaggy hair and a forked beard, a wreath of holly
        pane(c, smooth([[100, 24], [120, 32], [126, 56], [118, 72], [100, 76], [82, 72], [74, 56], [80, 32]], 6), fur2, { lead: 3, mattAmt: 0.4, paint: (cc, b) => shag(cc, b, 16, 9) });
        face(c, 100, 50, { rx: 11, ry: 13.5, skin, eyes: 'open', eyeCol: '#7a1a10', mouth: 'open', brow: -1, lead: 2.4 });
        pane(c, smooth([[88, 60], [112, 60], [114, 80], [104, 94], [100, 86], [96, 94], [86, 80]], 5), '#5a4a2a', { lead: 2.4, paint: (cc, b) => shag(cc, b, 8, 11) });
        for (let i = 0; i < 6; i++) leaf(c, [82 + i * 7, 32 - Math.sin(i / 5 * Math.PI) * 6], [80 + i * 7 + (i - 2.5) * 2, 18 - Math.sin(i / 5 * Math.PI) * 6], 7, i % 2 ? leafC : shade(leafC, -0.15));
        for (const x of [88, 104, 116]) pane(c, ellipse(x, 30 - (x === 104 ? 6 : 0), 2.6, 2.6), J.e, { lead: 1.2, tex: false });
      } },
      // the club of living ash, raised to strike
      { name: 'armR', z: 4, parent: 'body', pivot: [120, 80], anim: { type: 'sway', amp: 0.05, speed: 0.5, phase: 1 }, react: { lunge: { rot: -1.0 }, recoil: { rot: 0.2 } }, draw: (c) => {
        pane(c, taper([[120, 80], [138, 62], [146, 44]], [16, 11], 5), fur, { lead: 2.6, mattAmt: 0.4, paint: (cc, b) => shag(cc, b, 8, 13) });
        pane(c, taper([[150, 56], [146, 30], [138, 6], [128, -12]], [8, 16], 6), ash, { lead: 2.6, mattDir: [1, 0], mattAmt: 0.42, paint: (cc, b) => { for (let i = 0; i < 6; i++) brush(cc, [[b.x + 3, b.y + 6 + i * 10], [b.x + b.w * 0.5, b.y + 9 + i * 10], [b.x + b.w - 3, b.y + 5 + i * 10]], 0.9, TRACE_S); } });
        for (const [x, y, a] of [[130, -6, -0.6], [140, 12, 0.6], [134, 26, -0.4]]) leaf(c, [x, y], [x + Math.sin(a) * 18, y - 10], 8, leafC);
        pane(c, ellipse(147, 46, 7, 6), skin, { lead: 2 });
      } },
    ],
  };
}

// ─────────────── Merrow: a sea-man in a red cap, his fish-tail coiled, trident raised ───────────────
export function merrow(tpl) {
  const J = P(tpl.element);
  const scale = '#2a7a7a', scale2 = '#1f6066', skin = '#a8c0a8', cap = '#a5121e', fin = '#6fb0b0';
  return {
    frame: frameFor(tpl, { kind: 'round', frame: { ground: '#1d5a74', ground2: '#2a7088' } }), ground: 200, core: [96, 104], glow: J.glow,
    parts: [
      ...chain('tail', [[96, 130], [104, 156], [128, 170], [154, 160], [158, 136], [140, 124], [126, 136], [140, 150], [164, 152], [178, 136]], [26, 8], 4, {
        z: 0, color: scale, color2: scale2, scale: 6, anim: { amp: 0.05, speed: 0.4, lag: 0.8 },
        tip: (c, q) => { const e = q[q.length - 1]; pane(c, smooth([[e[0] - 4, e[1] + 4], [e[0] + 4, e[1] - 22], [e[0] + 14, e[1] - 8], [e[0] + 22, e[1] - 20], [e[0] + 18, e[1] + 6]], 4), fin, { lead: 2, paint: (cc, b) => { for (let i = 0; i < 5; i++) line(cc, [[e[0] + 2, e[1]], [e[0] + 4 + i * 4, e[1] - 18 + i * 2]], 0.6, TRACE_S, 1); } }); },
      }),
      { name: 'body', z: 1, pivot: [96, 130], anim: { type: 'breathe', amp: 0.03, speed: 0.5 }, react: { lunge: { dy: 4, dx: -4 }, recoil: { rot: -0.06 } }, draw: (c) => {
        pane(c, smooth([[80, 74], [110, 72], [118, 98], [112, 134], [94, 140], [78, 130], [74, 100]], 6), skin, { lead: 3, mattDir: [0.6, 0.6], mattAmt: 0.42, paint: (cc, b) => { scales(cc, b, 5, Math.PI / 2, { mattA: 0.14, scrape: false }); ribs(cc, 82, 108, 96, 118, 3, 1); } });
        pane(c, taper([[80, 116], [96, 122], [114, 116]], [10, 10], 5), scale2, { lead: 2.2 });
      } },
      { name: 'armL', z: 2, parent: 'body', pivot: [80, 84], anim: { type: 'sway', amp: 0.06, speed: 0.5 }, draw: (c) => {
        pane(c, taper([[80, 82], [62, 100], [52, 112]], [12, 9], 5), skin, { lead: 2.4, mattAmt: 0.4 });
        pane(c, smooth([[46, 106], [58, 108], [56, 122], [44, 124], [40, 116]], 4), skin, { lead: 2, paint: (cc) => { for (let i = 0; i < 3; i++) line(cc, [[46 + i * 4, 116], [43 + i * 4, 124]], 0.7, TRACE_S, 1); } });
      } },
      { name: 'head', z: 3, parent: 'body', pivot: [94, 72], anim: { type: 'sway', amp: 0.05, speed: 0.4 }, react: { lunge: { dx: -6, dy: 2, rot: 0.06 }, recoil: { rot: -0.14 } }, draw: (c) => {
        // fins for ears
        for (const s of [-1, 1]) pane(c, smooth([[94 + s * 12, 52], [94 + s * 26, 40], [94 + s * 24, 58], [94 + s * 12, 62]], 4), fin, { lead: 1.8, paint: (cc) => { for (let i = 0; i < 3; i++) line(cc, [[94 + s * 12, 56], [94 + s * (20 + i * 2), 42 + i * 5]], 0.6, TRACE_S, 1); } });
        const skull = smooth([[94, 30], [108, 36], [112, 56], [106, 72], [94, 76], [82, 72], [76, 56], [80, 36]], 6);
        pane(c, skull, skin, { lead: 3, mattAmt: 0.4, paint: (cc, b) => { scales(cc, b, 4, Math.PI / 2, { mattA: 0.12, scrape: false }); brush(cc, [[84, 64], [94, 68], [104, 64]], 1.6, TRACE); for (let i = 0; i < 5; i++) line(cc, [[86 + i * 4, 64.5], [86 + i * 4, 67]], 0.5, TRACE, 1); for (const y of [58, 62]) brush(cc, [[109, y], [106, y + 3]], 0.8, TRACE_S); } });
        eyeG(c, 87, 50, 4.4, { color: '#d0ff8c', round: true, pupilR: 0.45 });
        eyeG(c, 102, 50, 4.4, { color: '#d0ff8c', round: true, pupilR: 0.45 });
        pane(c, smooth([[78, 36], [94, 22], [110, 36], [104, 40], [94, 34], [84, 40]], 4), cap, { lead: 2.4, paint: (cc, b) => hatch(cc, b, 0.8, 3, 0.5) });
      } },
      { name: 'trident', z: 4, parent: 'body', pivot: [114, 88], anim: { type: 'sway', amp: 0.04, speed: 0.5, phase: 1 }, react: { lunge: { rot: -0.4, dx: -6 }, recoil: { rot: 0.15 } }, draw: (c) => {
        pane(c, taper([[132, 170], [126, 90], [120, 22]], [4, 4], 5), '#9a7a3a', { lead: 1.8 });
        for (const dx of [-10, 0, 10]) pane(c, taper([[120 + dx * 0.4, 30], [120 + dx, 16], [120 + dx, -4]], [3.6, 1], 4), '#c99a2a', { lead: 1.6, tex: false });
        pane(c, taper([[110, 30], [130, 30]], [5, 5], 3), '#c99a2a', { lead: 1.6, tex: false });
        pane(c, taper([[110, 84], [124, 92]], [11, 9], 4), skin, { lead: 2.2 });
        pane(c, ellipse(126, 92, 6, 5), skin, { lead: 2 });
      } },
    ],
  };
}

// ─────────────── Knights: empty armour (censer), a barrow-king (wight), a warden wound in chains ───────────────
function knight(tpl, v) {
  const J = P(tpl.element);
  const metal = v === 'censer' ? '#d6a01e' : v === 'wight' ? '#6a6458' : '#7a7e8a';
  const metal2 = shade(metal, -0.25), coat = v === 'censer' ? '#f0e6c8' : v === 'wight' ? '#3a4a2a' : '#2a2a3a';
  const shieldCol = v === 'censer' ? '#163c94' : v === 'wight' ? '#5a1a2a' : '#1a1a22';
  const charge = v === 'censer' ? '#d6a01e' : v === 'wight' ? '#c8c0a8' : '#8a8e9a';
  const drawHead = (c) => {
        if (v === 'wight') {
          // no helm: a skull in a rusted crown
          pane(c, smooth([[100, 36], [114, 42], [116, 60], [110, 74], [100, 78], [90, 74], [84, 60], [86, 42]], 6), '#d8d0b8', { lead: 3, mattAmt: 0.45, paint: (cc) => { for (const s of [-1, 1]) { cc.fillStyle = '#0a0606'; cc.beginPath(); cc.ellipse(100 + s * 6, 56, 4, 4.4, 0, 0, TAU); cc.fill(); glow(cc, 100 + s * 6, 56, 3, 3, 0.9); dot(cc, 100 + s * 6, 56, 1.4, '#a4ffb4'); } cc.fillStyle = '#0a0606'; cc.beginPath(); cc.moveTo(100, 62); cc.lineTo(97, 68); cc.lineTo(103, 68); cc.fill(); for (let i = -2; i <= 2; i++) line(cc, [[100 + i * 2.4, 71], [100 + i * 2.4, 75]], 0.8, TRACE, 1); scrape(cc, [[92, 44], [108, 42]], 0.9, 0.5); } });
          pane(c, poly([[84, 44], [86, 28], [92, 38], [100, 24], [108, 38], [114, 28], [116, 44]]), '#a8781e', { lead: 2.2, paint: (cc) => { for (const x of [92, 100, 108]) dot(cc, x, 40, 1.5, '#5a8a6a'); } });
        } else {
          // a great helm with a dark sight — nothing inside but smoke, or nothing at all
          pane(c, smooth([[84, 40], [100, 30], [116, 40], [118, 70], [100, 78], [82, 70]], 6), metal, { lead: 3, mattDir: [0.8, 0.4], mattAmt: 0.4, paint: (cc) => { cc.fillStyle = '#050304'; cc.fillRect(86, 52, 28, 4.5); if (v === 'censer') { glow(cc, 100, 54, 12, 3, 0.7); } else { dot(cc, 93, 54, 1.4, '#a4ffb4'); dot(cc, 107, 54, 1.4, '#a4ffb4'); } line(cc, [[100, 34], [100, 76]], 1, TRACE_S, 1); for (let i = 0; i < 4; i++) dot(cc, 92 + i * 5, 66, 1, TRACE); scrape(cc, [[88, 42], [96, 36]], 0.9, 0.5); } });
          if (v === 'censer') pane(c, smooth([[96, 30], [100, 10], [104, 30]], 3), '#f0e6c8', { lead: 1.6 });
        }
      };
  return {
    frame: frameFor(tpl, { kind: v === 'censer' ? 'foil' : 'quatre' }), ground: 200, core: [100, 104], glow: J.glow,
    parts: [
      ...(v === 'wight' ? [{ name: 'cloak', z: 0, parent: 'body', pivot: [100, 70], anim: { type: 'sway', amp: 0.04, speed: 0.3 }, draw: (c) => {
        const hem = []; for (let i = 0; i <= 8; i++) hem.push([62 + i * 9.5, 166 + (i % 2 ? -8 : 4)]);
        pane(c, smooth([[84, 66], [116, 66], [140, 110], [142, 160], ...hem.slice().reverse(), [58, 160], [60, 110]], 5), '#2a3a22', { lead: 3, mattAmt: 0.5, paint: (cc, b) => folds(cc, b, 6, { w: 1.4, seed: 21 }) });
      } }] : []),
      { name: 'legs', z: 1, parent: 'body', pivot: [100, 140], draw: (c) => {
        for (const s of [-1, 1]) {
          pane(c, taper([[100 + s * 10, 132], [100 + s * 13, 154], [100 + s * 14, 172]], [14, 9], 5), metal2, { lead: 2.4, mattAmt: 0.4, paint: (cc, b) => { for (let i = 0; i < 4; i++) line(cc, [[b.x, b.y + i * b.h / 4], [b.x + b.w, b.y + i * b.h / 4 + 2]], 0.8, TRACE_S, 1); } });
          pane(c, smooth([[100 + s * 7, 170], [100 + s * 20, 170], [100 + s * 26, 177], [100 + s * 7, 177]], 3), metal2, { lead: 2 });
        }
      } },
      { name: 'body', z: 2, pivot: [100, 130], anim: { type: 'breathe', amp: 0.02, speed: 0.45 }, react: { lunge: { dy: 6, s: 0.05 }, recoil: { rot: -0.05, dy: -4 } }, draw: (c) => {
        // surcoat over mail, cut in long panes
        const coatS = smooth([[82, 76], [118, 76], [126, 110], [128, 140], [100, 146], [72, 140], [74, 110]], 6);
        pane(c, coatS, coat, { lead: 3, mattDir: [0.6, 0.6], mattAmt: 0.42, paint: (cc, b) => { folds(cc, b, 5, { top: 0.45, w: 1.4, seed: 4 }); if (v === 'chain') hatch(cc, b, 0.7, 3.4, 0.5); } });
        pane(c, taper([[76, 112], [100, 116], [124, 112]], [6, 6], 4), '#6a3a1a', { lead: 2, paint: (cc) => dot(cc, 100, 116, 2, '#e0b030') });
        // pauldrons
        for (const s of [-1, 1]) pane(c, smooth([[100 + s * 14, 72], [100 + s * 30, 72], [100 + s * 34, 86], [100 + s * 22, 92], [100 + s * 14, 86]], 4), metal, { lead: 2.6, mattAmt: 0.38, paint: (cc, b) => { for (let i = 0; i < 3; i++) line(cc, [[b.x, b.y + 4 + i * 5], [b.x + b.w, b.y + 6 + i * 5]], 0.8, TRACE_S, 1); scrape(cc, [[b.x + 3, b.y + 3], [b.x + b.w - 3, b.y + 3]], 0.8, 0.5); } });
        if (v === 'chain') for (const [y0, y1, x0, x1] of [[76, 132, 70, 130], [132, 84, 70, 130], [104, 112, 66, 134]]) { const n = 11; for (let i = 0; i < n; i++) { const t = i / (n - 1), x = x0 + t * (x1 - x0), y = y0 + (y1 - y0) * t; const a = Math.atan2(y1 - y0, x1 - x0); const e = ellipse(x, y, i % 2 ? 3 : 5.4, i % 2 ? 2 : 3.4, a); pane(c, e, '#4a4e58', { lead: 1.8, tex: false, mattAmt: 0.3, paint: (cc) => { if (!(i % 2)) { cc.fillStyle = '#0c0a0e'; cc.beginPath(); cc.ellipse(x, y, 2.6, 1.1, a, 0, TAU); cc.fill(); } scrape(cc, [[x - 2, y - 2], [x + 1, y - 2.6]], 0.7, 0.5); } }); } }
      } },
      { name: 'shield', z: 3, parent: 'body', pivot: [76, 100], anim: { type: 'sway', amp: 0.03, speed: 0.45 }, react: { lunge: { dx: -6, rot: -0.1 }, recoil: { rot: 0.1, dx: 4 } }, draw: (c) => {
        const sh = smooth([[56, 82], [90, 82], [90, 108], [80, 128], [73, 134], [66, 128], [56, 108]], 6);
        pane(c, sh, shieldCol, { lead: 3.2, mattAmt: 0.35, paint: (cc, b) => { hatch(cc, b, 0.7, 4, 0.5, 'rgba(20,10,6,0.35)'); } });
        // the charge: a sun (censer), a crowned skull (wight), a fetterlock (chain)
        if (v === 'censer') { for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; pane(c, poly([[73 + Math.cos(a - 0.2) * 7, 104 + Math.sin(a - 0.2) * 7], [73 + Math.cos(a) * 14, 104 + Math.sin(a) * 14], [73 + Math.cos(a + 0.2) * 7, 104 + Math.sin(a + 0.2) * 7]]), charge, { lead: 1, tex: false, contour: 0 }); } pane(c, ellipse(73, 104, 7.5, 7.5), charge, { lead: 1.6, paint: (cc) => { dot(cc, 70.5, 102.5, 1, TRACE); dot(cc, 75.5, 102.5, 1, TRACE); brush(cc, [[70, 107], [73, 108], [76, 107]], 0.8, TRACE); } }); }
        else if (v === 'wight') { pane(c, smooth([[66, 98], [80, 98], [82, 110], [76, 118], [70, 118], [64, 110]], 4), charge, { lead: 1.6, paint: (cc) => { dot(cc, 70, 106, 2, TRACE); dot(cc, 76, 106, 2, TRACE); line(cc, [[73, 109], [73, 112]], 1, TRACE, 1); } }); pane(c, poly([[64, 98], [66, 90], [70, 95], [73, 88], [76, 95], [80, 90], [82, 98]]), '#d6a01e', { lead: 1.4, tex: false }); }
        else { pane(c, poly([[64, 96], [82, 96], [82, 118], [64, 118]]), charge, { lead: 1.6, paint: (cc) => { cc.fillStyle = '#1a1a22'; cc.fillRect(68, 100, 10, 14); } }); pane(c, taper([[66, 98], [73, 88], [80, 98]], [3, 3], 5), charge, { lead: 1.4, tex: false }); }
        pane(c, ellipse(73, 83, 15, 2.5), metal, { lead: 1.4, tex: false });
      } },
      { name: 'head', z: 4, parent: 'body', pivot: [100, 74], anim: { type: 'sway', amp: 0.03, speed: 0.4 }, react: { lunge: { dy: 3, dx: -3 }, recoil: { rot: -0.12 } }, draw: (c) => {
        c.save(); c.translate(100, 78); c.scale(0.8, 0.8); c.translate(-100, -78); drawHead(c); c.restore();
      } },
      // the weapon arm: censer on a chain, sword, or flail
      { name: 'arm', z: 5, parent: 'body', pivot: [124, 84], anim: { type: 'sway', amp: v === 'censer' ? 0.12 : 0.04, speed: 0.45 }, react: { lunge: { rot: -0.8 }, recoil: { rot: 0.2 } }, draw: (c) => {
        pane(c, taper([[124, 82], [134, 100], [134, 116]], [12, 9], 5), metal, { lead: 2.4, mattAmt: 0.4 });
        pane(c, ellipse(134, 120, 6, 6), metal2, { lead: 2 });
        if (v === 'censer') {
          for (let i = 0; i < 6; i++) pane(c, ellipse(136 + i * 2, 128 + i * 6, 2.4, 3.4, 0.2), '#c99a2a', { lead: 1.2, tex: false });
          pane(c, smooth([[140, 160], [158, 160], [162, 176], [149, 184], [136, 176]], 5), '#d6a01e', { lead: 2.4, paint: (cc) => { for (let i = 0; i < 4; i++) dot(cc, 142 + i * 4.5, 170, 1.5, '#200a04'); glow(cc, 149, 172, 6, 4, 0.7); } });
          for (const [k, col] of [[0, '#d8d0c8'], [1, '#b8b0c0']]) pane(c, taper([[150 + k * 4, 160], [160 + k * 6, 140], [150 + k * 8, 122], [164 + k * 6, 104], [158 + k * 4, 86], [168, 72]], [6 - k, 2], 7), col, { lead: 1.4, tex: false, light: 0.3, paint: (cc, b) => scrape(cc, [[b.x + 2, b.y + b.h - 4], [b.x + b.w * 0.5, b.y + 4]], 0.8, 0.5) });
          for (const [x, y, r] of [[170, 70, 5], [162, 100, 3.6]]) { c.strokeStyle = '#d8d0c8'; c.lineWidth = 2.4; c.beginPath(); c.arc(x, y, r, 0.5, 5.4); c.stroke(); }
        } else if (v === 'wight') {
          pane(c, taper([[134, 128], [138, 60], [140, 10]], [7, 2.4], 5), '#a8a8b0', { lead: 2, paint: (cc) => line(cc, [[136, 120], [140, 20]], 0.8, 'rgba(255,248,226,0.5)', 2) });
          pane(c, taper([[124, 124], [146, 120]], [5, 5], 3), '#a8781e', { lead: 1.8 });
        } else {
          pane(c, taper([[134, 128], [138, 96], [140, 76]], [5, 5], 4), '#6a4a2a', { lead: 1.8 });
          for (let i = 0; i < 4; i++) pane(c, ellipse(146 + i * 5, 70 - i * 3, 3, 2, 0.6), '#9a9ea8', { lead: 1.2, tex: false });
          pane(c, ellipse(168, 58, 9, 9), '#5a5e68', { lead: 2.4, paint: (cc) => scrape(cc, [[163, 54], [168, 51]], 0.8, 0.5) });
          for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; pane(c, poly([[168 + Math.cos(a - 0.3) * 8, 58 + Math.sin(a - 0.3) * 8], [168 + Math.cos(a) * 15, 58 + Math.sin(a) * 15], [168 + Math.cos(a + 0.3) * 8, 58 + Math.sin(a + 0.3) * 8]]), '#8a8e9a', { lead: 1.2, tex: false, contour: 0 }); }
        }
      } },
    ],
  };
}
export const censer_knight = (tpl) => knight(tpl, 'censer');
export const barrow_wight = (tpl) => knight(tpl, 'wight');
export const chain_warden = (tpl) => knight(tpl, 'chain');

// ─────────────── Forge Imp: a devil with a second face on its belly, bat wings, goat legs, bellows ───────────────
export function forge_imp(tpl) {
  const J = P(tpl.element);
  const red = '#b0161c', red2 = shade(red, -0.3), horn = '#2a2024', wing = '#5a1410', wing2 = '#7a2a14';
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [100, 108], glow: J.glow,
    parts: [
      { name: 'wings', z: 0, parent: 'body', pivot: [100, 84], anim: { type: 'flap', amp: 0.16, speed: 0.9 }, react: { recoil: { rot: 0.2 } }, draw: (c) => {
        batWing(c, [92, 84], [62, 44], [[24, 34], [20, 64], [36, 90]], { membrane: wing, membrane2: wing2, bone: horn, armW: 8, root: [84, 100] });
        batWing(c, [108, 84], [138, 44], [[176, 34], [180, 64], [164, 90]], { membrane: wing, membrane2: wing2, bone: horn, armW: 8, root: [116, 100] });
      } },
      ...chain('tail', [[110, 136], [134, 150], [150, 138], [148, 120], [162, 112]], [6, 3], 2, { z: 0, parent: 'body', color: red2, anim: { amp: 0.12, speed: 0.7 }, tip: (c, q) => { const e = q[q.length - 1]; pane(c, poly([[e[0] - 4, e[1] + 4], [e[0] + 4, e[1] - 10], [e[0] + 10, e[1] + 4]]), horn, { lead: 1.6 }); } }),
      { name: 'legs', z: 1, parent: 'body', pivot: [100, 140], anim: { type: 'sway', amp: 0.04, speed: 0.9 }, draw: (c) => {
        for (const s of [-1, 1]) leg(c, [[100 + s * 10, 132], [100 + s * 20, 148], [100 + s * 12, 160], [100 + s * 18, 170]], [16, 8, 6], { color: red2, claw: horn, claws: 2, clawLen: 6, fur: { angle: 1.6, len: 5, n: 8 } });
      } },
      { name: 'body', z: 2, pivot: [100, 130], anim: { type: 'breathe', amp: 0.04, speed: 0.8 }, react: { lunge: { dy: 4, s: 0.05 }, recoil: { rot: -0.08 } }, draw: (c) => {
        const torso = smooth([[86, 80], [114, 80], [122, 104], [118, 134], [100, 140], [82, 134], [78, 104]], 6);
        pane(c, torso, red, { lead: 3, mattDir: [0.5, 0.8], mattAmt: 0.45, paint: (cc, b) => { furStrokes(cc, b, { angle: 1.7, len: 5, n: 14, seed: 4 }); } });
        // the second face, on the belly — grinning
        face(c, 100, 112, { rx: 14, ry: 17, skin: '#d8601e', eyes: 'stare', eyeCol: '#3a0c06', mouth: 'grin', mouthW: 0.9, brow: 0.9, lines: 0.8, hollow: 0.3, lead: 2.2 });
      } },
      { name: 'bellows', z: 3, parent: 'body', pivot: [80, 92], anim: { type: 'sway', amp: 0.08, speed: 0.9 }, react: { lunge: { rot: 0.5 } }, draw: (c) => {
        pane(c, taper([[82, 90], [66, 104], [58, 112]], [10, 8], 5), red, { lead: 2.4 });
        pane(c, smooth([[40, 100], [62, 106], [60, 126], [40, 132], [30, 118]], 5), '#6a4422', { lead: 2.6, paint: (cc, b) => { for (let i = 0; i < 4; i++) line(cc, [[b.x + 4, b.y + 6 + i * 6], [b.x + b.w - 4, b.y + 6 + i * 6]], 0.8, TRACE_S, 1); } });
        pane(c, taper([[32, 118], [16, 116]], [6, 3], 3), '#8a8a92', { lead: 1.6 });
        flames(c, [12, 120], 14, 12, 3, J.flame, 4);
      } },
      { name: 'head', z: 4, parent: 'body', pivot: [100, 80], anim: { type: 'sway', amp: 0.06, speed: 0.6 }, react: { lunge: { dy: 3, dx: -3 }, recoil: { rot: -0.15 } }, draw: (c) => {
        face(c, 100, 58, { rx: 16, ry: 20, skin: red, eyes: 'glow', eyeCol: '#fff1a8', brow: -1.3, browW: 3.6, arch: 2, lids: 0.75, nose: 'hooked', mouth: 'fangs', mouthW: 0.8, lines: 0.8, hollow: 0.5, horns: true, hornCol: horn, ears: 'pointed', hair: true, lead: 2.6 });
        tongue(c, [[100, 74], [103, 86], [97, 98]], 3.6, '#e04a2a');
      } },
    ],
  };
}

// ─────────────── Slag Golem: a heap of furnace waste that walked, molten in every seam ───────────────
export function slag_golem(tpl) {
  const J = P(tpl.element);
  const slag = '#3a302e', slag2 = '#4a3c36', molten = '#f0901a';
  const block = (c, pts, col, seed) => { const s = smooth(pts, 3); pane(c, s, col, { lead: 3.4, mattAmt: 0.5, tex: 0.7, seed, paint: (cc, b) => { const r = makeRng(seed); for (let i = 0; i < 4; i++) { const x = b.x + r() * b.w, y = b.y + r() * b.h; dot(cc, x, y, 1 + r() * 2, 'rgba(10,6,4,0.6)'); } scrape(cc, [[b.x + 3, b.y + 3], [b.x + b.w * 0.6, b.y + 2]], 0.8, 0.35); } }); };
  const seams = (c, pts) => { c.save(); c.strokeStyle = molten; c.lineWidth = 2.4; c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); for (const p of pts) c.lineTo(...p); c.stroke(); c.strokeStyle = '#fff0a0'; c.lineWidth = 0.9; c.stroke(); c.restore(); };
  return {
    frame: frameFor(tpl, { kind: 'round' }), ground: 200, core: [100, 108], glow: J.glow,
    parts: [
      { name: 'legs', z: 0, parent: 'body', pivot: [100, 150], draw: (c) => { block(c, [[78, 140], [96, 140], [96, 172], [72, 172]], slag, 3); block(c, [[104, 140], [124, 140], [130, 172], [104, 172]], slag2, 4); } },
      { name: 'body', z: 1, pivot: [100, 140], anim: { type: 'breathe', amp: 0.025, speed: 0.4 }, react: { lunge: { dy: 6, s: 0.06 }, recoil: { rot: -0.04 } }, draw: (c) => {
        pane(c, smooth([[70, 70], [130, 70], [138, 110], [126, 144], [74, 144], [62, 110]], 4), molten, { lead: 0, light: 0.5, mattAmt: 0.1, tex: false });
        block(c, [[70, 72], [100, 70], [102, 104], [66, 108]], slag, 5);
        block(c, [[102, 70], [130, 72], [136, 106], [104, 104]], slag2, 6);
        block(c, [[64, 110], [100, 106], [100, 144], [74, 144]], slag2, 7);
        block(c, [[102, 106], [136, 108], [126, 144], [102, 144]], slag, 8);
        seams(c, [[100, 70], [101, 106], [100, 144]]); seams(c, [[66, 108], [136, 107]]);
      } },
      { name: 'arms', z: 2, parent: 'body', pivot: [100, 84], anim: { type: 'sway', amp: 0.03, speed: 0.4 }, react: { lunge: { dy: 10, s: 0.1 }, recoil: { dy: -4 } }, draw: (c) => {
        block(c, [[48, 78], [70, 76], [70, 112], [44, 120]], slag2, 9); block(c, [[40, 122], [64, 116], [66, 146], [38, 150]], slag, 10); seams(c, [[42, 121], [66, 114]]);
        block(c, [[130, 76], [152, 78], [156, 120], [130, 112]], slag, 11); block(c, [[136, 116], [160, 122], [162, 150], [134, 146]], slag2, 12); seams(c, [[134, 114], [158, 121]]);
      } },
      { name: 'head', z: 3, parent: 'body', pivot: [100, 70], anim: { type: 'sway', amp: 0.03, speed: 0.35 }, react: { recoil: { rot: -0.1 } }, draw: (c) => {
        block(c, [[82, 38], [118, 36], [122, 70], [78, 72]], slag, 13);
        // a furnace mouth and two coal eyes
        pane(c, smooth([[90, 58], [110, 58], [108, 68], [92, 68]], 3), molten, { lead: 2.4, light: 0.5, mattAmt: 0.1, paint: (cc) => { for (let i = 0; i < 4; i++) line(cc, [[92 + i * 5, 58], [92 + i * 5, 68]], 1.2, TRACE, 1); } });
        for (const s of [-1, 1]) pane(c, ellipse(100 + s * 9, 48, 4, 3), '#fff0a0', { lead: 2, light: 0.6, mattAmt: 0 });
      } },
    ],
  };
}

// ─────────────── THE BRIAR-KING: the Green Man of Hollin, leaves pouring from his mouth ───────────────
export function briar_king(tpl) {
  const J = P(tpl.element);
  const bark = '#5c3a1c', bark2 = '#714a24', leafA = '#1f7a2e', leafB = '#3a9a2a', leafC = '#5aa82a', gold = '#d6a01e';
  const F = frameFor(tpl, { r: 92, cy: 104, kind: 'round', gaps: [[-2.9, -2.2], [-1.0, -0.3], [2.6, 3.0]], groundY: 172 });
  const barkPaint = (cc, b, seed) => { const r = makeRng(seed); for (let i = 0; i < Math.round(b.h / 7); i++) { const x = b.x + r() * b.w; brush(cc, [[x, b.y + r() * b.h * 0.3], [x + (r() - 0.5) * 4, b.y + b.h * 0.5], [x + (r() - 0.5) * 6, b.y + b.h * (0.7 + r() * 0.3)]], 1.1, TRACE_S, 'both'); } };
  const branch = (c, pts, w, col, leaves, seed) => { pane(c, taper(pts, [w, 2], 6), col, { lead: 2.4, mattAmt: 0.42, paint: (cc, b) => barkPaint(cc, b, seed) }); thorns(c, pts, 3.4, '#3a2410', 2); const r = makeRng(seed); for (let i = 0; i < leaves; i++) { const p = spline(pts, 6)[Math.floor((0.4 + 0.6 * r()) * spline(pts, 6).length) - 1]; leaf(c, p, [p[0] + (r() - 0.5) * 26, p[1] - 10 - r() * 14], 10, [leafA, leafB, leafC][i % 3], { lobes: 2 }); } };
  return {
    frame: F, ground: 206, core: [100, 92], glow: J.glow, boss: true, bodyScale: 1.3, bodyOrigin: [100, 120],
    parts: [
      { name: 'roots', z: 0, pivot: [100, 170], draw: (c) => {
        for (const [x1, s] of [[40, -1], [70, -1], [130, 1], [160, 1]]) pane(c, taper([[100 + s * 6, 150], [(100 + x1) / 2, 170], [x1, 178]], [14, 4], 6), bark, { lead: 2.4, mattAmt: 0.4, paint: (cc, b) => barkPaint(cc, b, x1) });
      } },
      { name: 'armL', z: 1, parent: 'trunk', pivot: [80, 96], anim: { type: 'sway', amp: 0.05, speed: 0.3 }, react: { lunge: { rot: 0.35 }, recoil: { rot: -0.15 } }, draw: (c) => {
        branch(c, [[82, 98], [56, 90], [34, 70], [18, 44]], 16, bark2, 4, 3);
        branch(c, [[44, 80], [24, 84], [6, 76]], 7, bark, 2, 5);
        talons(c, 18, 44, -2.0, 4, 13, '#3a2410', 0.5);
      } },
      { name: 'armR', z: 1, parent: 'trunk', pivot: [120, 96], anim: { type: 'sway', amp: 0.05, speed: 0.3, phase: 1.5 }, react: { lunge: { rot: -0.35 }, recoil: { rot: 0.15 } }, draw: (c) => {
        branch(c, [[118, 98], [146, 92], [168, 72], [182, 46]], 16, bark2, 4, 7);
        branch(c, [[156, 82], [176, 88], [194, 80]], 7, bark, 2, 9);
        talons(c, 182, 46, -1.1, 4, 13, '#3a2410', 0.5);
      } },
      { name: 'trunk', z: 2, pivot: [100, 150], anim: { type: 'breathe', amp: 0.02, speed: 0.3 }, react: { lunge: { dy: 6, s: 0.04 }, recoil: { rot: -0.04, dy: -4 } }, draw: (c) => {
        pane(c, smooth([[78, 80], [122, 80], [128, 120], [122, 156], [100, 162], [78, 156], [72, 120]], 6), bark, { lead: 3.4, mattDir: [0.6, 0.6], mattAmt: 0.45, paint: (cc, b) => barkPaint(cc, b, 11) });
        cut(c, [[100, 84], [96, 120], [102, 160]], 2.2, 3);
        // ivy wound round the trunk
        for (let i = 0; i < 6; i++) leaf(c, [80 + (i % 2) * 40, 100 + i * 9], [80 + (i % 2) * 40 + (i % 2 ? 14 : -14), 92 + i * 9], 9, i % 2 ? leafB : leafA);
      } },
      { name: 'head', z: 3, parent: 'trunk', pivot: [100, 70], anim: { type: 'sway', amp: 0.03, speed: 0.25 }, react: { lunge: { dy: 6, s: 0.1 }, recoil: { rot: -0.1, dy: -4 } }, draw: (c) => {
        // a ruff of great leaves around the head, the face of bark among them
        const r = makeRng(17);
        for (let i = 0; i < 14; i++) { const a = -Math.PI * 0.95 + (i / 13) * Math.PI * 1.9 - Math.PI / 2 + Math.PI / 2; const base = [100 + Math.cos(a - Math.PI / 2) * 22, 64 + Math.sin(a - Math.PI / 2) * 24]; leaf(c, base, [base[0] + Math.cos(a - Math.PI / 2) * 30, base[1] + Math.sin(a - Math.PI / 2) * 30], 18, [leafA, leafB, leafC][i % 3], { lobes: 3, lead: 2 }); void r; }
        // the Green Man: a face of green glass veined like an oak leaf, staring, the vines pouring from his mouth
        face(c, 100, 64, { rx: 23, ry: 30, skin: '#7a9a3a', eyes: 'glow', eyeCol: '#e8ff8a', brow: -1.1, browW: 3.4, arch: 2.4, lids: 0.6, nose: 'broad', mouth: 'open', mouthW: 1.1, lines: 1, hollow: 0.6, lead: 3.2, paint: (cc, T, k) => {
          // leaf veins: a midrib up the forehead, ribs branching into the brows and down the cheeks
          brush(cc, [T(0, -12), T(0, -22), T(0, -30)], 1.4 * k, 'rgba(26,40,8,0.8)', 'both');
          for (let i = 0; i < 3; i++) for (const s of [-1, 1]) line(cc, [T(0, -16 - i * 5), T(s * 6, -20 - i * 5), T(s * 12, -21 - i * 5.5)], 0.7 * k, 'rgba(26,40,8,0.7)');
          for (const s of [-1, 1]) for (let i = 0; i < 3; i++) line(cc, [T(s * 17, 4 + i * 5), T(s * 13, 8 + i * 5), T(s * 11, 14 + i * 5)], 0.6 * k, 'rgba(26,40,8,0.6)');
        } });
        for (const [dx, ex] of [[-4, -34], [0, -4], [4, 30]]) { pane(c, taper([[100 + dx, 88], [100 + dx + ex * 0.4, 102], [100 + ex, 114]], [5, 2], 5), leafA, { lead: 1.6, tex: false }); leaf(c, [100 + ex, 112], [100 + ex * 1.15, 124], 10, leafC, { lobes: 2 }); }
        // the crown of thorns he wears on the inside, and outside too
        pane(c, taper([[78, 40], [100, 32], [122, 40]], [7, 7], 5), gold, { lead: 2.2 });
        thorns(c, [[78, 38], [100, 30], [122, 38]], 4.6, gold, 2, -1);
        for (const x of [86, 100, 114]) pane(c, ellipse(x, 36 - (x === 100 ? 4 : 0), 2.6, 2.6), J.e, { lead: 1.2, tex: false });
      } },
    ],
  };
}
