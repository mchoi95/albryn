// Heraldic beasts drawn the way bestiary painters and glaziers drew them: one flowing silhouette for
// each body (spine, belly, shoulder and haunch in a single line), cut into pieces of glass along the
// anatomy (neck, shoulder, ribs, haunch, belly) with leads in the cuts; legs that taper through real
// joints to clawed feet; tails that knot and end in a tuft; fur as rows of carved locks and whorls.
import { pane, taper, smooth, poly, spline, tangentAt, brush, line, scrape, dot, smudge, lock, talons, leadCame, tube, TRACE, TRACE_S, shade, makeRng, TAU } from './kit.js';

const extend = (pts, d = 260) => {
  const a = pts[0], b = pts[1], y = pts[pts.length - 1], z = pts[pts.length - 2];
  const u = (p, q) => { const dx = p[0] - q[0], dy = p[1] - q[1], L = Math.hypot(dx, dy) || 1; return [p[0] + (dx / L) * d, p[1] + (dy / L) * d]; };
  return [u(a, b), ...pts, u(y, z)];
};
const pathOf = (pts) => { const p = new Path2D(); p.moveTo(pts[0][0], pts[0][1]); for (const v of pts) p.lineTo(v[0], v[1]); p.closePath(); return p; };

// A body: `outline` (closed control points) cut by `cuts` (each an open line drawn top→bottom across
// the body, ordered from the head end to the tail end) into pieces[k] = { color, paint(cc, b) }.
// `extra`: further pieces laid over by region ({ region: closed control points, color, paint }), e.g. a pale belly.
// o: { lead (outer came), cutLead, mattDir, mattAmt, seed, vertical (cuts run left→right instead) }
export function body(c, outline, cuts, pieces, o = {}) {
  const sil = smooth(outline, 7);
  const B = sil.bounds;
  const far0 = o.vertical ? [[-600, -600], [900, -600]] : [[-600, -600], [-600, 900]];
  const far1 = o.vertical ? [[-600, 900], [900, 900]] : [[900, -600], [900, 900]];
  const lines = [far0, ...cuts.map((q) => extend(spline(q, 5))), far1];
  for (let k = 0; k < lines.length - 1; k++) {
    const P = pieces[Math.min(k, pieces.length - 1)];
    const A = lines[k], Z = lines[k + 1];
    const reg = pathOf([...A, ...Z.slice().reverse()]);
    // each piece glows in its own middle, as real pieces of glass do
    const am = A[A.length >> 1], zm = Z[Z.length >> 1];
    let mx = k === 0 ? (B.x + zm[0]) / 2 : k === lines.length - 2 ? (am[0] + B.x + B.w) / 2 : (am[0] + zm[0]) / 2;
    let my = k === 0 ? (B.y + zm[1]) / 2 : k === lines.length - 2 ? (am[1] + B.y + B.h) / 2 : (am[1] + zm[1]) / 2;
    if (!o.vertical) my = B.y + B.h * 0.36; else mx = B.x + B.w * 0.42;
    c.save(); c.clip(reg);
    pane(c, sil, P.color, { lead: 0, cuts: 0, seed: (o.seed || 1) * 13 + k, mattDir: P.mattDir || o.mattDir || [0.25, 1], mattAmt: P.mattAmt ?? o.mattAmt ?? 0.42, light: P.light, glow: P.glow, lightAt: [(mx - B.x) / B.w, (my - B.y) / B.h], contour: 0, paint: P.paint });
    c.restore();
  }
  for (const X of o.extra || []) {
    const rs = smooth(X.region, 6);
    c.save(); c.clip(sil.path); c.clip(rs.path);
    pane(c, sil, X.color, { lead: 0, cuts: 0, seed: (o.seed || 1) * 7 + 99, mattDir: X.mattDir || [0, -1], mattAmt: X.mattAmt ?? 0.3, contour: 0, paint: X.paint });
    c.restore();
    c.save(); c.clip(sil.path); leadCame(c, rs.pts, o.cutLead ?? 2.2, true, 77); c.restore();
  }
  c.save(); c.clip(sil.path);
  cuts.forEach((q, i) => leadCame(c, extend(spline(q, 5), 20), o.cutLead ?? 2.2, false, 50 + i, 0.4));
  // painters' contour just inside the lead
  c.strokeStyle = 'rgba(26,12,5,0.7)'; c.lineWidth = 2.2; c.lineJoin = 'round'; c.stroke(sil.path);
  c.restore();
  leadCame(c, sil.pts, o.lead ?? 3.4, true, o.seed || 3, 0.3);
  return sil;
}

// A heraldic leg in one line: thigh/forearm swelling at the top, a knuckled knee, a thin cannon, a
// clawed foot. pts: [top, knee, hock/wrist, foot]; w: [top, knee, cannon, foot].
// o: { toe (angle the claws point), claws, clawLen, claw (colour), paint, hatch side (+1/-1), seed, lead }
export function hLeg(c, pts, w, color, o = {}) {
  const seg = [1, 2, 3].map((i) => Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const L = seg[0] + seg[1] + seg[2], t1 = seg[0] / L, t2 = (seg[0] + seg[1]) / L;
  const W = (t) => {
    if (t < t1) { const u = t / t1; return w[0] + (w[1] - w[0]) * u * u + Math.sin(u * Math.PI) * w[0] * 0.08; }
    if (t < t2) { const u = (t - t1) / (t2 - t1); return w[1] + (w[2] - w[1]) * Math.sqrt(u) + (u < 0.18 ? (0.18 - u) * w[1] * 0.9 : 0); }
    const u = (t - t2) / (1 - t2); return w[2] + (w[3] - w[2]) * Math.sin(u * Math.PI * 0.62);
  };
  const s = taper(pts, W, 8, true);
  const q = spline(pts, 8), n = q.length - 1;
  const at = (t) => q[Math.max(0, Math.min(n, Math.round(t * n)))];
  const nrm = (t) => { const [tx, ty] = tangentAt(q, Math.max(0, Math.min(n, Math.round(t * n)))); return [-ty, tx]; };
  const side = o.side ?? 1;
  pane(c, s, color, { lead: o.lead ?? 2.6, cuts: 0, seed: o.seed, mattDir: o.mattDir || [0.4, 0.9], mattAmt: 0.44, lightAt: [0.45, 0.25], paint: (cc) => {
    // the swell of the muscle: a hooked contour down the front, stick-hatching behind, light scraped down the front
    const pa = at(0.05), pb = at(t1 * 0.6), pc = at(t1 * 0.98), [nx, ny] = nrm(t1 * 0.5);
    brush(cc, [[pa[0] + nx * w[0] * 0.28 * side, pa[1] + ny * w[0] * 0.28 * side], [pb[0] + nx * w[0] * 0.12 * side, pb[1] + ny * w[0] * 0.12 * side], [pc[0] - nx * w[1] * 0.15 * side, pc[1] - ny * w[1] * 0.15 * side]], Math.max(1.1, w[0] * 0.08), TRACE, 'both');
    for (let i = 0; i < 6; i++) { const t = 0.04 + i * t1 * 0.15, p = at(t), [mx, my] = nrm(t), ww = W(t) * 0.42 * -side; line(cc, [[p[0] + mx * ww, p[1] + my * ww], [p[0] + mx * ww * 0.45 + (q[n][0] - q[0][0]) * 0.02, p[1] + my * ww * 0.45 + 2]], 0.8, TRACE_S, 1); }
    const k = at(t1), [kx, ky] = nrm(t1);
    brush(cc, [[k[0] - kx * w[1] * 0.4, k[1] - ky * w[1] * 0.4], [k[0] + 1, k[1] + 1.5], [k[0] + kx * w[1] * 0.4, k[1] + ky * w[1] * 0.4]], 1.1, TRACE, 'both');
    const h0 = at(t1 + 0.06), h1 = at(t2 - 0.02), [hx, hy] = nrm((t1 + t2) / 2);
    line(cc, [[h0[0] - hx * w[2] * 0.2 * side, h0[1] - hy * w[2] * 0.2 * side], [h1[0] - hx * w[2] * 0.2 * side, h1[1] - hy * w[2] * 0.2 * side]], 0.9, TRACE);
    scrape(cc, [at(0.06), at(t1 * 0.7)].map((p) => [p[0] - nx * w[0] * 0.25 * side, p[1] - ny * w[0] * 0.25 * side]), 1.2, 0.45);
    // the toes: three knuckled lines on the foot
    const f = at(0.97), fa = o.toe ?? Math.atan2(q[n][1] - q[n - 2][1], q[n][0] - q[n - 2][0]);
    for (let i = -1; i <= 1; i++) brush(cc, [[f[0] - Math.cos(fa) * w[3] * 0.55 + Math.sin(fa) * i * w[3] * 0.25, f[1] - Math.sin(fa) * w[3] * 0.55 - Math.cos(fa) * i * w[3] * 0.25], [f[0] + Math.sin(fa) * i * w[3] * 0.28, f[1] - Math.cos(fa) * i * w[3] * 0.28]], 1.1, TRACE, 'both');
    if (o.paint) o.paint(cc, at, nrm, t1, t2);
  } });
  // pieces cut at the knee and the hock, as a glazier would
  c.save(); c.clip(s.path);
  for (const t of [t1, t2]) { const p = at(t), [x, y] = nrm(t), r = W(t) * 0.8; leadCame(c, [[p[0] - x * r, p[1] - y * r], [p[0] + x * r, p[1] + y * r]], 1.8, false, 7); }
  c.restore();
  const e = q[n], fa = o.toe ?? Math.atan2(q[n][1] - q[n - 2][1], q[n][0] - q[n - 2][0]);
  talons(c, e[0] + Math.cos(fa) * w[3] * 0.25, e[1] + Math.sin(fa) * w[3] * 0.25, fa, o.claws ?? 3, o.clawLen ?? w[3] * 1.05, o.claw || '#ece2c4', 0.42);
  return s;
}

// rows of carved locks following a line (fur, manes laid flat); side: which way they lie
export function furLocks(c, along, len, w, o = {}) {
  const q = spline(along, 6), r = makeRng(o.seed || 5), step = o.step || 2;
  for (let i = 1; i < q.length - 1; i += step) {
    const [tx, ty] = tangentAt(q, i), sd = o.side || 1, nx = -ty * sd, ny = tx * sd, p = q[i];
    const L = len * (0.75 + r() * 0.5), back = o.back ?? 0.6;
    lock(c, [p[0] - nx * L * 0.2, p[1] - ny * L * 0.2], [p[0] + nx * L * 0.6 + tx * L * back, p[1] + ny * L * 0.6 + ty * L * back], w, (i / step) % 2 ? 1 : -1, o.col || TRACE);
  }
}
// a whorl of fur at a joint (heraldic painters spiral the shoulder and haunch)
export function whorl(c, x, y, r, a = 0) {
  const pts = []; for (let i = 0; i <= 40; i++) { const t = i / 40, an = a + t * TAU * 1.4, rr = r * (1 - t * 0.85); pts.push([x + Math.cos(an) * rr, y + Math.sin(an) * rr]); }
  brush(c, pts, Math.max(1.1, r * 0.14), TRACE, 'end');
  smudge(c, x, y, r * 1.2, r * 1.2, 0.22);
  scrape(c, pts.slice(4, 18).map(([px, py]) => [px - 0.8, py - 0.8]), 0.9, 0.4);
}
// a tuft of flame-like locks at the end of a tail (or a ruff): tongues of glass fanned about `dir`
export function tuft(c, at, dir, n, len, w, cols, o = {}) {
  for (let i = 0; i < n; i++) {
    const t = n > 1 ? i / (n - 1) - 0.5 : 0, a = dir + t * (o.spread ?? 1.6), L = len * (1 - Math.abs(t) * 0.5);
    const tip = [at[0] + Math.cos(a) * L, at[1] + Math.sin(a) * L], nx = -Math.sin(a), ny = Math.cos(a), cv = (t >= 0 ? 1 : -1) * w * 0.5;
    const mid = [at[0] + Math.cos(a) * L * 0.55 + nx * cv, at[1] + Math.sin(a) * L * 0.55 + ny * cv];
    const s = taper([at, mid, tip, [tip[0] + nx * cv * 0.8, tip[1] + ny * cv * 0.8]], (u) => w * Math.pow(1 - u, 0.7) + 0.8, 6);
    pane(c, s, cols[i % cols.length], { lead: o.lead ?? 1.8, cuts: 0, mattDir: [Math.cos(a), Math.sin(a)], mattAmt: 0.3, paint: (cc) => { brush(cc, [at, mid, tip], Math.max(0.9, w * 0.12), TRACE, 'both'); scrape(cc, [[at[0] - nx * w * 0.2, at[1] - ny * w * 0.2], [mid[0] - nx * w * 0.2, mid[1] - ny * w * 0.2]], 0.9, 0.45); } });
  }
}
// A long tail in leaded pieces with carved fur locks along it.
export function tail(c, pts, w0, w1, color, o = {}) {
  return tube(c, pts, (t) => w0 + (w1 - w0) * t, { color, color2: o.color2, pieces: o.pieces, lead: o.lead ?? 2.4, seed: o.seed, bellySide: 1, mattAmt: 0.4, paint: (cc, b, k, seg) => {
    for (let i = 1; i < seg.length - 1; i += 2) { const [tx, ty] = tangentAt(seg, i), p = seg[i], ww = (w0 + (w1 - w0) * 0.5) * 0.35; brush(cc, [[p[0] - ty * ww, p[1] + tx * ww], [p[0] + tx * ww * 0.6, p[1] + ty * ww * 0.6], [p[0] + ty * ww, p[1] - tx * ww]], 0.9, TRACE_S, 'both'); }
    if (o.scale) o.scale(cc, b, k, seg);
  } });
}
// a jaw-full of painted teeth along a line (pointing `dir` = +1 down / -1 up), set in a dark gum
export function teethRow(c, pts, size, down = true, col = '#efe6cc') {
  const q = spline(pts, 6);
  for (let i = 0; i < q.length - 1; i += 2) {
    const p = q[i], big = i === 0 || i === q.length - 3, h = size * (big ? 1.7 : 0.9), wv = size * 0.55;
    const tip = [p[0] + (big ? -1 : 0), p[1] + (down ? h : -h)];
    pane(c, poly([[p[0] - wv, p[1]], [p[0] + wv, p[1]], tip]), col, { lead: 0.9, cuts: 0, model: 0, tex: false, glow: 0, mattAmt: 0.15 });
  }
}
export { smooth, poly };
