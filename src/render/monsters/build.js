// Builders shared by the bestiary designs: medallion frames, jointed chains (tails, necks, serpent
// bodies, tentacles), heraldic legs and paws, manes of carved locks.
import { FRAMES, LOOKS, LOOK_OF, jewel, pane, tube, taper, smooth, poly, ellipse, spline, resample, lengthOf, tangentAt, brush, line, scrape, dot, lock, talons, matt, smudge, glow, scales, plumage, hatch, TRACE, TRACE_S, shade, mix, makeRng, TAU, leadCame, cut } from './kit.js';

// The standard medallion: centre (100,100), radius 86, rim to y≈200 (= rig ground).
export const MED = { cx: 100, cy: 100, r: 86, groundY: 166 };
export function frameFor(tpl, o = {}) {
  return { cx: o.cx ?? MED.cx, cy: o.cy ?? MED.cy, r: o.r ?? MED.r, kind: o.kind || 'round', frame: { ...FRAMES[tpl.element ?? 4], ...(LOOKS[o.look || LOOK_OF[tpl.id]] || {}), ...(o.frame || {}) }, ground: o.ground ?? true, groundY: o.groundY ?? MED.groundY, seed: o.seed ?? (tpl.name.length * 7 + 3), gaps: o.gaps || null, front: o.front || null };
}
export const P = jewel;

// A jointed chain of parts along a spline: each part is one stretch of the body, hanging from the
// previous one, swaying with a travelling phase so the whole thing coils.
// o: { parent, z, color, color2, scale, lead, anim:{amp,speed}, phase, paint, tip(c, q) (drawn on the last part), react, first(c,q) }
export function chain(prefix, pts, widths, n, o = {}) {
  const q = spline(pts, 12);
  const W = typeof widths === 'function' ? widths : Array.isArray(widths) ? (t) => widths[0] + (widths[1] - widths[0]) * t : () => widths;
  const parts = [];
  const cuts = [];
  for (let k = 0; k <= n; k++) cuts.push(Math.round((k / n) * (q.length - 1)));
  for (let k = 0; k < n; k++) {
    const i0 = cuts[k], i1 = Math.min(q.length - 1, cuts[k + 1] + 2);
    const seg = q.slice(Math.max(0, i0 - (k ? 1 : 0)), i1 + 1);
    const t0 = Math.max(0, i0 - (k ? 1 : 0)) / (q.length - 1), t1 = i1 / (q.length - 1);
    const amp = (o.anim?.amp ?? 0.06) * (o.ampGrow ? 1 + k * o.ampGrow : 1);
    parts.push({
      name: prefix + k, z: (o.z ?? 1) + (o.zStep ?? 0) * k, parent: k ? prefix + (k - 1) : o.parent || null,
      pivot: q[Math.max(0, i0)].slice(),
      anim: o.anim === null ? null : { type: o.anim?.type || 'coil', amp, speed: o.anim?.speed ?? 0.5, phase: (o.phase ?? 0) + k * (o.anim?.lag ?? 0.7) },
      react: o.react ? (typeof o.react === 'function' ? o.react(k, n) : o.react) : null,
      draw: (c) => {
        const sub = seg.filter((_, j) => j % 3 === 0 || j === seg.length - 1);
        tube(c, sub, (t) => W(t0 + (t1 - t0) * t), { color: o.colorAt ? o.colorAt(k) : (o.color2 && k % 2 ? o.color2 : o.color), pieces: o.piecesPer || 1, scale: o.scale, lead: o.lead ?? 2.4, seed: (o.seed || 31) + k * 3, bellySide: o.bellySide, mattAmt: o.mattAmt, paint: o.paint ? (cc, b) => o.paint(cc, b, k, seg) : null });
        if (k === n - 1 && o.tip) o.tip(c, q);
        if (k === 0 && o.first) o.first(c, q);
      },
    });
  }
  return parts;
}

// A heraldic leg: thigh, shank and paw, each its own piece of glass, ending in talons.
// pts: [hip, knee, ankle, toe]; w: [hip, knee, ankle]; o: { color, claw, clawAngle, paint, pawW }
export function leg(c, pts, w, o = {}) {
  const [hip, knee, ankle, toe] = pts;
  const col = o.color;
  pane(c, taper([hip, [(hip[0] + knee[0]) / 2 + (o.bulge || 0), (hip[1] + knee[1]) / 2], knee], [w[0], w[1]], 5), col, { lead: o.lead ?? 2.4, mattDir: o.mattDir || [0.6, 0.6], mattAmt: 0.34, paint: (cc, b) => {
    if (o.fur) furStrokes(cc, b, o.fur);
    // the muscle of the haunch: a hooked trace contour, hatched behind, scraped light in front
    const dx = knee[0] - hip[0], dy = knee[1] - hip[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
    brush(cc, [[hip[0] + nx * w[0] * 0.3, hip[1] + ny * w[0] * 0.3], [hip[0] + dx * 0.55 + nx * w[0] * 0.12, hip[1] + dy * 0.55 + ny * w[0] * 0.12], [knee[0] - nx * w[1] * 0.2, knee[1] - ny * w[1] * 0.2]], Math.max(1, w[0] * 0.09), TRACE, 'both');
    for (let i = 0; i < 5; i++) { const t = 0.15 + i * 0.16, px = hip[0] + dx * t + nx * w[0] * 0.28, py = hip[1] + dy * t + ny * w[0] * 0.28; line(cc, [[px, py], [px + nx * w[0] * 0.2 + dx * 0.05, py + ny * w[0] * 0.2 + dy * 0.05]], 0.7, TRACE_S, 1); }
    if (o.paint) o.paint(cc, b, 0);
    scrape(cc, [[hip[0] - nx * w[0] * 0.22, hip[1] - ny * w[0] * 0.22], [knee[0] - nx * w[1] * 0.25, knee[1] - ny * w[1] * 0.25]], 1, 0.45); } });
  pane(c, taper([knee, ankle], [w[1], w[2]], 5), col, { lead: o.lead ?? 2.4, mattDir: o.mattDir || [0.6, 0.6], mattAmt: 0.34, paint: (cc, b) => { brush(cc, [[knee[0] + w[1] * 0.2, knee[1]], [ankle[0] + w[2] * 0.3, ankle[1]]], 1.2, TRACE); brush(cc, [[knee[0] - w[1] * 0.1, knee[1] + 1], [knee[0] + w[1] * 0.3, knee[1] + 3]], 1, TRACE, 'both'); if (o.paint) o.paint(cc, b, 1); } });
  if (toe) {
    const pw = o.pawW ?? w[2] * 1.15;
    const a = Math.atan2(toe[1] - ankle[1], toe[0] - ankle[0]);
    pane(c, taper([ankle, toe], [w[2] * 1.05, pw], 4), col, { lead: o.lead ?? 2.2, mattAmt: 0.3, paint: (cc) => { for (let i = -1; i <= 1; i++) brush(cc, [[toe[0] - Math.cos(a) * pw * 0.6 + Math.sin(a) * i * pw * 0.28, toe[1] - Math.sin(a) * pw * 0.6 - Math.cos(a) * i * pw * 0.28], [toe[0] + Math.sin(a) * i * pw * 0.3, toe[1] - Math.cos(a) * i * pw * 0.3]], 1.1, TRACE); } });
    talons(c, toe[0], toe[1], o.clawAngle ?? a, o.claws ?? 3, o.clawLen ?? pw * 0.9, o.claw || '#ece2c4', 0.42);
  }
}
export function furStrokes(c, b, o = {}) {
  const r = makeRng(o.seed || 11), n = o.n || Math.round(b.w * b.h / 60);
  const a0 = o.angle ?? Math.PI / 2;
  for (let i = 0; i < n; i++) {
    const x = b.x + r() * b.w, y = b.y + r() * b.h, a = a0 + (r() - 0.5) * 0.5, L = (o.len || 7) * (0.6 + r() * 0.7);
    brush(c, [[x, y], [x + Math.cos(a + 0.4) * L * 0.5, y + Math.sin(a + 0.4) * L * 0.5], [x + Math.cos(a) * L, y + Math.sin(a) * L]], o.w || 0.9, o.col || TRACE_S, 'both');
  }
}
// A mane of carved locks along a crest line, each lock a separate tongue of glass, curling.
// crest: points along the neck; dir: outward normal side (+1/-1); o: { color, color2, len, w, n }
export function mane(c, crest, o = {}) {
  const q = resample(spline(crest, 8), o.n || 9);
  const r = makeRng(o.seed || 21);
  for (let i = q.length - 1; i >= 0; i--) {
    const p = q[i], [tx, ty] = tangentAt(q, i), side = o.side || 1;
    const nx = -ty * side, ny = tx * side;
    const L = (o.len || 22) * (0.7 + 0.5 * Math.sin((i / (q.length - 1)) * Math.PI)) * (0.85 + r() * 0.3);
    const w = (o.w || 11) * (0.8 + r() * 0.3);
    const back = o.back ?? 0.5; // locks sweep backward along the crest
    const tip = [p[0] + nx * L + tx * L * back, p[1] + ny * L + ty * L * back];
    const mid = [p[0] + nx * L * 0.5 + tx * L * 0.1 - ty * 0 + (r() - 0.5) * 3, p[1] + ny * L * 0.5 + ty * L * 0.1];
    const s = smooth([[p[0] - tx * w * 0.6, p[1] - ty * w * 0.6], [mid[0] - tx * w * 0.55, mid[1] - ty * w * 0.55], [tip[0], tip[1]], [mid[0] + tx * w * 0.5, mid[1] + ty * w * 0.5], [p[0] + tx * w * 0.6, p[1] + ty * w * 0.6]], 5);
    const col = o.color2 && i % 2 ? o.color2 : o.color;
    pane(c, s, col, { lead: o.lead ?? 1.9, mattDir: [tx, ty], mattAmt: 0.32, tex: 0.4, paint: (cc) => {
      brush(cc, [[p[0] + nx * 2, p[1] + ny * 2], mid, [tip[0] - nx * 2, tip[1] - ny * 2]], 1.1, TRACE, 'both');
      // the curl at the tip
      cc.strokeStyle = TRACE; cc.lineWidth = 1; cc.beginPath(); cc.arc(tip[0] - nx * 3 - tx * 2, tip[1] - ny * 3 - ty * 2, 2.6, 0, 4.4); cc.stroke();
      scrape(cc, [[p[0] - tx * w * 0.25 + nx * 3, p[1] - ty * w * 0.25 + ny * 3], [mid[0] - tx * w * 0.25, mid[1] - ty * w * 0.25]], 0.8, 0.4);
    } });
  }
}
// ribs painted over a torso: hooked trace lines (lean, hungry beasts)
export function ribs(c, x0, x1, top, bottom, n = 5, w = 1.2) {
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + 0.5)) / n;
    brush(c, [[x + 4, top], [x - 2, (top + bottom) / 2], [x + 3, bottom]], w, TRACE_S, 'both');
  }
}
// leaves (for briars, ivy, the Green Man): a pointed leaf pane with a midrib and veins
export function leaf(c, base, tip, w, color, o = {}) {
  const dx = tip[0] - base[0], dy = tip[1] - base[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
  const lobes = o.lobes || 0;
  const pts = [base];
  const side = (s) => {
    const out = [];
    for (let i = 1; i <= 4; i++) { const t = i / 5; const ww = Math.sin(t * Math.PI) * w * 0.5 * (lobes ? 1 + 0.35 * Math.sin(t * Math.PI * (lobes * 2)) : 1); out.push([base[0] + dx * t + nx * ww * s, base[1] + dy * t + ny * ww * s]); }
    return out;
  };
  const s = smooth(pts.concat(side(1), [tip], side(-1).reverse()), 4);
  pane(c, s, color, { lead: o.lead ?? 1.6, mattDir: [nx, ny], mattAmt: 0.3, tex: 0.35, paint: (cc) => {
    brush(cc, [base, [base[0] + dx * 0.5 + nx * 1, base[1] + dy * 0.5 + ny * 1], tip], 0.9, TRACE, 'end');
    for (let i = 1; i < 4; i++) { const t = i / 4.5; const p = [base[0] + dx * t, base[1] + dy * t]; for (const sg of [-1, 1]) line(cc, [p, [p[0] + dx * 0.12 + nx * w * 0.3 * sg, p[1] + dy * 0.12 + ny * w * 0.3 * sg]], 0.5, TRACE_S, 1); }
  } });
}
// thorns along a stem
export function thorns(c, pts, size, color, every = 2, side = 0) {
  const q = spline(pts, 6);
  for (let i = 2; i < q.length - 1; i += every) {
    const [tx, ty] = tangentAt(q, i), sg = side || (i % 4 < 2 ? 1 : -1), nx = -ty * sg, ny = tx * sg, p = q[i];
    pane(c, poly([[p[0] - tx * size * 0.5, p[1] - ty * size * 0.5], [p[0] + nx * size * 1.3 + tx * size * 0.5, p[1] + ny * size * 1.3 + ty * size * 0.5], [p[0] + tx * size * 0.5, p[1] + ty * size * 0.5]]), color, { lead: Math.max(0.8, size * 0.25), mattAmt: 0.2, tex: false });
  }
}
// drapery folds painted on a robe pane: long hooked Gothic folds
export function folds(c, b, n, o = {}) {
  const r = makeRng(o.seed || 5);
  for (let i = 0; i < n; i++) {
    const x = b.x + ((i + 0.5) / n) * b.w + (r() - 0.5) * 4;
    const y0 = b.y + (o.top ?? 0.1) * b.h + r() * b.h * 0.15, y1 = b.y + b.h * (0.85 + r() * 0.12);
    const lean = (o.lean || 0) * b.w * 0.1;
    brush(c, [[x, y0], [x + lean * 0.5 + (r() - 0.5) * 3, (y0 + y1) / 2], [x + lean, y1 - 4], [x + lean + (i % 2 ? 4 : -4), y1]], o.w || 1.6, TRACE, 'both');
    smudge(c, x + 3, (y0 + y1) / 2, 4, (y1 - y0) * 0.45, o.mattA ?? 0.28);
    scrape(c, [[x - 3, y0 + 6], [x - 3.5 + lean * 0.4, y1 - 8]], 0.9, 0.3);
  }
}
export { pane, tube, taper, smooth, poly, ellipse, spline, resample, lengthOf, tangentAt, brush, line, scrape, dot, lock, talons, matt, smudge, glow, scales, plumage, hatch, TRACE, TRACE_S, shade, mix, makeRng, TAU, leadCame, cut };

// A feathered wing of carved ornament: rows of long feathers fanning from the shoulder, each feather
// its own pane with a quill and barbs. rows: [{ n, len (×span), w (×span), color, color2 }] from back to front.
export function featherWing(c, shoulder, span, a0, a1, rows, o = {}) {
  const r = makeRng(o.seed || 3);
  for (const row of rows) {
    for (let i = 0; i < row.n; i++) {
      const t = row.n > 1 ? i / (row.n - 1) : 0.5;
      const a = a0 + (a1 - a0) * t;
      const L = span * row.len * (o.shape ? o.shape(t) : 0.8 + 0.2 * Math.sin(t * Math.PI));
      const bx = shoulder[0] + Math.cos(a) * span * (row.off ?? 0.1), by = shoulder[1] + Math.sin(a) * span * (row.off ?? 0.1);
      const tx = shoulder[0] + Math.cos(a) * L, ty = shoulder[1] + Math.sin(a) * L;
      const nx = -Math.sin(a), ny = Math.cos(a), W = span * row.w * 0.5;
      const q = (k) => [bx + (tx - bx) * k, by + (ty - by) * k];
      const curl = (o.curl ?? 0.15) * W;
      const s = smooth([[bx, by], [q(0.3)[0] + nx * W * 0.8, q(0.3)[1] + ny * W * 0.8], [q(0.8)[0] + nx * W + curl * Math.cos(a), q(0.8)[1] + ny * W + curl * Math.sin(a)], [tx + nx * W * 0.2, ty + ny * W * 0.2], [q(0.85)[0] - nx * W * 0.7, q(0.85)[1] - ny * W * 0.7], [q(0.3)[0] - nx * W * 0.6, q(0.3)[1] - ny * W * 0.6]], 5);
      const col = row.color2 && i % 2 ? row.color2 : row.color;
      pane(c, s, col, { lead: o.lead ?? 1.9, mattDir: [nx, ny], mattAmt: 0.3, tex: 0.4, paint: (cc) => {
        brush(cc, [[bx, by], q(0.5), q(0.97)], Math.max(0.8, W * 0.14), TRACE, 'end');
        for (let k = 1; k < 6; k++) { const p = q(0.15 + k * 0.14); line(cc, [p, [p[0] + nx * W * 0.8 + Math.cos(a) * W * 0.5, p[1] + ny * W * 0.8 + Math.sin(a) * W * 0.5]], 0.5, TRACE_S, 1); }
        scrape(cc, [q(0.2), q(0.75)].map(([x, y]) => [x - nx * W * 0.35, y - ny * W * 0.35]), 0.7, 0.4);
        if (row.eye) { const p = q(0.82); cc.fillStyle = row.eye; cc.beginPath(); cc.arc(p[0], p[1], W * 0.45, 0, TAU); cc.fill(); cc.strokeStyle = TRACE; cc.lineWidth = 0.8; cc.stroke(); dot(cc, p[0], p[1], W * 0.18, '#0c0604'); }
      } });
    }
  }
}
// A bat/dragon wing: finger-bones of dark glass with membrane panels between, scalloped edges, each
// panel cut into two or three pieces by leads that follow the ribs.
export function batWing(c, shoulder, wrist, tips, o = {}) {
  const mem = o.membrane, bone = o.bone;
  const anchors = [o.root || [shoulder[0] + 18, shoulder[1] + 30], ...tips];
  for (let i = 0; i < anchors.length - 1; i++) {
    const a = anchors[i], b = anchors[i + 1];
    const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
    const sc = [mx + (wrist[0] - mx) * 0.3, my + (wrist[1] - my) * 0.3];
    const s = smooth([wrist, a, [ (a[0] + sc[0]) / 2 + (a[0] - b[0]) * 0.05, (a[1] + sc[1]) / 2], sc, [(b[0] + sc[0]) / 2, (b[1] + sc[1]) / 2], b], 4);
    pane(c, s, i % 2 ? (o.membrane2 || shade(mem, -0.12)) : mem, { lead: 2.2, mattDir: [wrist[0] - mx, wrist[1] - my].map((v) => -v), mattAmt: 0.38, tex: 0.45, paint: (cc, bb) => {
      // veins radiating from the wrist, and a painted net of cells
      for (let k = 1; k < 4; k++) { const t = k / 4; const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; line(cc, [wrist, [wrist[0] + (p[0] - wrist[0]) * 0.9, wrist[1] + (p[1] - wrist[1]) * 0.9]], 0.7, TRACE_S, 1); }
      if (o.scales) scales(cc, bb, o.scales, Math.atan2(my - wrist[1], mx - wrist[0]), { mattA: 0.18 });
    } });
  }
  const arm = [shoulder, [(shoulder[0] + wrist[0]) / 2, (shoulder[1] + wrist[1]) / 2 - 6], wrist];
  pane(c, taper(arm, [o.armW || 12, (o.armW || 12) * 0.6], 6), bone, { lead: 2.4, mattAmt: 0.4 });
  for (const t of tips) pane(c, taper([wrist, [wrist[0] * 0.55 + t[0] * 0.45, wrist[1] * 0.55 + t[1] * 0.45 - 4], t], [(o.armW || 12) * 0.45, 1.2], 6), bone, { lead: 1.8, mattAmt: 0.35, tex: false });
  talons(c, wrist[0], wrist[1], Math.atan2(wrist[1] - shoulder[1], wrist[0] - shoulder[0]) - 0.5, 1, 9, o.claw || '#ece2c4');
}

// A heraldic wing: the arm rises from shoulder to wrist to tip; long flight feathers hang from that
// leading edge in a row (all pointing `back`), shorter coverts overlap them in scale-like rows.
// o: { back (angle feathers point), primary, secondary, covert, len [min,max], n, rows }
export function heraldicWing(c, shoulder, wrist, tip, o = {}) {
  const edge = resample(spline([shoulder, wrist, tip], 10), o.n || 11);
  const r = makeRng(o.seed || 9);
  const back = o.back ?? Math.PI / 2;
  const [l0, l1] = o.len || [30, 70];
  // flight feathers, from shoulder outwards (outer ones on top)
  edge.forEach((p, i) => {
    const t = i / (edge.length - 1);
    const L = l0 + (l1 - l0) * Math.pow(t, 0.8);
    const a = back + (o.spread ?? 0.5) * (t - 0.5) + (r() - 0.5) * 0.06;
    const W = (o.w || 13) * (0.85 + 0.3 * t);
    const tx = p[0] + Math.cos(a) * L, ty = p[1] + Math.sin(a) * L, nx = -Math.sin(a), ny = Math.cos(a);
    const s = smooth([[p[0] - nx * W * 0.5, p[1] - ny * W * 0.5], [p[0] + Math.cos(a) * L * 0.6 - nx * W * 0.55, p[1] + Math.sin(a) * L * 0.6 - ny * W * 0.55], [tx - nx * W * 0.1, ty - ny * W * 0.1], [tx + nx * W * 0.35, ty + ny * W * 0.35], [p[0] + Math.cos(a) * L * 0.6 + nx * W * 0.5, p[1] + Math.sin(a) * L * 0.6 + ny * W * 0.5], [p[0] + nx * W * 0.5, p[1] + ny * W * 0.5]], 4);
    const col = (o.primary2 && i % 2) ? o.primary2 : o.primary;
    pane(c, s, col, { lead: o.lead ?? 1.9, mattDir: [Math.cos(a), Math.sin(a)], mattAmt: 0.34, tex: 0.4, paint: (cc) => {
      brush(cc, [p, [p[0] + Math.cos(a) * L * 0.5, p[1] + Math.sin(a) * L * 0.5], [tx, ty]], Math.max(0.9, W * 0.12), TRACE, 'end');
      for (let k = 1; k < 6; k++) { const q = [p[0] + Math.cos(a) * L * (0.15 + k * 0.14), p[1] + Math.sin(a) * L * (0.15 + k * 0.14)]; line(cc, [q, [q[0] + nx * W * 0.45 + Math.cos(a) * W * 0.4, q[1] + ny * W * 0.45 + Math.sin(a) * W * 0.4]], 0.5, TRACE_S, 1); }
      scrape(cc, [[p[0] - nx * W * 0.2, p[1] - ny * W * 0.2], [p[0] + Math.cos(a) * L * 0.8 - nx * W * 0.2, p[1] + Math.sin(a) * L * 0.8 - ny * W * 0.2]], 0.7, 0.35);
      if (o.eyes) { const q = [p[0] + Math.cos(a) * L * 0.72, p[1] + Math.sin(a) * L * 0.72]; cc.fillStyle = o.eyes; cc.beginPath(); cc.ellipse(q[0], q[1], W * 0.36, W * 0.24, a, 0, TAU); cc.fill(); cc.strokeStyle = TRACE; cc.lineWidth = 0.9; cc.stroke(); dot(cc, q[0], q[1], W * 0.13, '#0c0604'); }
    } });
  });
  // coverts: overlapping scale rows over the arm
  const rows = o.rows ?? 2;
  for (let rr = rows - 1; rr >= 0; rr--) {
    const k = 0.32 + rr * 0.18;
    const pts = edge.map((p, i) => { const t = i / (edge.length - 1); const a = back + (o.spread ?? 0.5) * (t - 0.5); const L = (l0 + (l1 - l0) * Math.pow(t, 0.8)) * k; return [p[0] + Math.cos(a) * L, p[1] + Math.sin(a) * L]; });
    const band = smooth(edge.map(([x, y]) => [x - Math.cos(back) * 3, y - Math.sin(back) * 3]).concat(pts.slice().reverse()), 4);
    pane(c, band, rr % 2 ? (o.covert2 || o.covert) : o.covert, { lead: 2, mattDir: [Math.cos(back), Math.sin(back)], mattAmt: 0.3, paint: (cc, b) => plumage(cc, b, o.scaleSize || 8, back) });
  }
  pane(c, taper([shoulder, wrist, tip], [o.armW || 12, (o.armW || 12) * 0.4], 6), o.arm || o.covert, { lead: 2.4, mattAmt: 0.3, paint: (cc, b) => plumage(cc, b, (o.scaleSize || 8) * 0.8, back) });
}
