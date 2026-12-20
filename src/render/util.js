// Canvas + colour + geometry helpers shared by every renderer.
import { makeRng } from '../core/rng.js';

export const DPR = Math.min(typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1, 2.5);

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
}

// ───────── colour ─────────
export function hexToRgb(h) {
  if (h.startsWith('rgb')) { const m = h.match(/[\d.]+/g).map(Number); return [m[0], m[1], m[2]]; }
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
export function rgbToHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return '#' + c(r) + c(g) + c(b);
}
export function mix(a, b, t) {
  const A = hexToRgb(a), B = hexToRgb(b);
  return rgbToHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}
export function shade(c, amt) { return amt >= 0 ? mix(c, '#ffffff', amt) : mix(c, '#000000', -amt); }
export function rgba(c, a) { const [r, g, b] = hexToRgb(c); return `rgba(${r},${g},${b},${a})`; }
// hue rotate by degrees (cheap HSL roundtrip)
export function hue(c, deg) {
  let [r, g, b] = hexToRgb(c).map((v) => v / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  let h = 0, s = 0; const l = (mx + mn) / 2;
  if (mx !== mn) {
    const d = mx - mn;
    s = l > 0.5 ? d / (2 - mx - mn) : d / (mx + mn);
    h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h /= 6;
  }
  h = (h + deg / 360 + 1) % 1;
  const f = (p, q, t) => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < 1 / 2 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p; };
  if (s === 0) return rgbToHex([l * 255, l * 255, l * 255]);
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  return rgbToHex([f(p, q, h + 1 / 3) * 255, f(p, q, h) * 255, f(p, q, h - 1 / 3) * 255]);
}

// ───────── geometry ─────────
// Closed Catmull-Rom spline through points -> Path2D. The workhorse for organic shapes.
export function smoothPath(pts, closed = true, tension = 0.5, path = new Path2D()) {
  const n = pts.length;
  if (n < 2) return path;
  const P = (i) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  path.moveTo(pts[0][0], pts[0][1]);
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    const t = tension / 3 * 2;
    path.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t / 2, p1[1] + (p2[1] - p0[1]) * t / 2, p2[0] - (p3[0] - p1[0]) * t / 2, p2[1] - (p3[1] - p1[1]) * t / 2, p2[0], p2[1]);
  }
  if (closed) path.closePath();
  return path;
}

export function polyPath(pts, path = new Path2D()) {
  path.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) path.lineTo(pts[i][0], pts[i][1]);
  path.closePath();
  return path;
}

export function ellipsePath(cx, cy, rx, ry, rot = 0, path = new Path2D()) {
  path.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  return path;
}

// Sample a smooth open curve through control points into a dense polyline.
export function sampleSpline(pts, perSeg = 8) {
  const out = [];
  const n = pts.length;
  const P = (i) => pts[Math.max(0, Math.min(n - 1, i))];
  for (let i = 0; i < n - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let s = 0; s < perSeg; s++) {
      const t = s / perSeg, t2 = t * t, t3 = t2 * t;
      const f = (a, b, c, d) => 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
      out.push([f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])]);
    }
  }
  out.push(pts[n - 1]);
  return out;
}

// A tapered tube along a centreline: widths may be a number, [start,end] or a function t->w.
// Returns outline points (left side then right side reversed).
export function taperOutline(center, widths, perSeg = 6) {
  const pts = sampleSpline(center, perSeg);
  const n = pts.length;
  const W = typeof widths === 'function' ? widths : Array.isArray(widths) ? (t) => widths[0] + (widths[1] - widths[0]) * t : () => widths;
  const L = [], R = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy) || 1;
    dx /= len; dy /= len;
    const w = W(i / (n - 1)) / 2;
    L.push([pts[i][0] - dy * w, pts[i][1] + dx * w]);
    R.push([pts[i][0] + dy * w, pts[i][1] - dx * w]);
  }
  return L.concat(R.reverse());
}
export function taperPath(center, widths, perSeg = 6) {
  return polyPath(taperOutline(center, widths, perSeg));
}
export function samplePoints(center, perSeg = 6) { return sampleSpline(center, perSeg); }

export function pathBounds(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (y < y0) y0 = y; if (x > x1) x1 = x; if (y > y1) y1 = y; }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

// Convex polygon clipping by half-plane (for Voronoi cells).
function clipHalf(poly, px, py, nx, ny) {
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length];
    const da = (a[0] - px) * nx + (a[1] - py) * ny, db = (b[0] - px) * nx + (b[1] - py) * ny;
    if (da <= 0) out.push(a);
    if ((da < 0) !== (db < 0)) {
      const t = da / (da - db);
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  }
  return out;
}

// Voronoi cells for sites within a rectangle.
export function voronoi(sites, rect) {
  const box = [[rect.x, rect.y], [rect.x + rect.w, rect.y], [rect.x + rect.w, rect.y + rect.h], [rect.x, rect.y + rect.h]];
  return sites.map((s, i) => {
    let poly = box;
    for (let j = 0; j < sites.length && poly.length; j++) {
      if (j === i) continue;
      const o = sites[j];
      const mx = (s[0] + o[0]) / 2, my = (s[1] + o[1]) / 2;
      poly = clipHalf(poly, mx, my, o[0] - s[0], o[1] - s[1]);
    }
    return poly;
  });
}

export function jitterSites(rect, n, rng, inset = 0) {
  const sites = [];
  const aspect = rect.w / Math.max(1, rect.h);
  const cols = Math.max(1, Math.round(Math.sqrt(n * aspect)));
  const rows = Math.max(1, Math.round(n / cols));
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      sites.push([
        rect.x + inset + ((c + 0.5 + (rng() - 0.5) * 0.8) / cols) * (rect.w - inset * 2),
        rect.y + inset + ((r + 0.5 + (rng() - 0.5) * 0.8) / rows) * (rect.h - inset * 2),
      ]);
    }
  return sites;
}

export { makeRng };

// Cheap value-noise texture for parchment / glass grain.
export function noiseCanvas(w, h, rng, { scale = 24, octaves = 4, color = [0, 0, 0], alpha = 1, contrast = 1 } = {}) {
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(w, h);
  const grids = [];
  for (let o = 0; o < octaves; o++) {
    const s = Math.max(2, scale / Math.pow(2, o));
    const gw = Math.ceil(w / s) + 2, gh = Math.ceil(h / s) + 2;
    const g = new Float32Array(gw * gh);
    for (let i = 0; i < g.length; i++) g[i] = rng();
    grids.push({ s, gw, g });
  }
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let v = 0, amp = 1, tot = 0;
      for (const { s, gw, g } of grids) {
        const fx = x / s, fy = y / s, ix = fx | 0, iy = fy | 0, tx = fx - ix, ty = fy - iy;
        const sx = tx * tx * (3 - 2 * tx), sy = ty * ty * (3 - 2 * ty);
        const a = g[iy * gw + ix], b = g[iy * gw + ix + 1], cc = g[(iy + 1) * gw + ix], d = g[(iy + 1) * gw + ix + 1];
        v += amp * (a + (b - a) * sx + (cc - a) * sy + (a - b - cc + d) * sx * sy);
        tot += amp;
        amp *= 0.5;
      }
      v = (v / tot - 0.5) * contrast + 0.5;
      const i = (y * w + x) * 4;
      img.data[i] = color[0]; img.data[i + 1] = color[1]; img.data[i + 2] = color[2];
      img.data[i + 3] = Math.max(0, Math.min(255, v * 255 * alpha));
    }
  ctx.putImageData(img, 0, 0);
  return c;
}

export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
export const easeInCubic = (t) => t * t * t;
export const easeOutBack = (t, s = 1.70158) => 1 + (s + 1) * Math.pow(t - 1, 3) + s * Math.pow(t - 1, 2);
export const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);
export const easeOutElastic = (t) => (t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1);
