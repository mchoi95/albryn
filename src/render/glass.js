// Stained glass painter. A "shape" is {path: Path2D, bounds:{x,y,w,h}, pts?}.
// glass() fills a shape as leaded glass: Voronoi panes of varied colour, light falloff,
// grain and ripples, optional grisaille painting, inner leads and an outer lead came.
import { makeCanvas, smoothPath, polyPath, taperOutline, pathBounds, voronoi, jitterSites, makeRng, mix, shade, rgba, hue, noiseCanvas } from './util.js';

export const LEAD = '#16110d';

export function shapeSmooth(pts, tension = 0.5) {
  return { path: smoothPath(pts, true, tension), bounds: pathBounds(pts), pts };
}
export function shapePoly(pts) {
  return { path: polyPath(pts), bounds: pathBounds(pts), pts };
}
export function shapeEllipse(cx, cy, rx, ry, rot = 0) {
  const p = new Path2D();
  p.ellipse(cx, cy, rx, ry, rot, 0, Math.PI * 2);
  const r = Math.max(rx, ry);
  return { path: p, bounds: { x: cx - r, y: cy - r, w: r * 2, h: r * 2 } };
}
export function shapeTaper(center, widths, perSeg = 6, smooth = true) {
  const pts = taperOutline(center, widths, perSeg);
  return { path: smooth ? smoothPath(pts, true, 0.3) : polyPath(pts), bounds: pathBounds(pts), pts };
}
export function shapeUnion(...shapes) {
  const p = new Path2D();
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const s of shapes) {
    p.addPath(s.path);
    x0 = Math.min(x0, s.bounds.x); y0 = Math.min(y0, s.bounds.y);
    x1 = Math.max(x1, s.bounds.x + s.bounds.w); y1 = Math.max(y1, s.bounds.y + s.bounds.h);
  }
  return { path: p, bounds: { x: x0, y: y0, w: x1 - x0, h: y1 - y0 } };
}

let _grain = null;
function grain() {
  if (!_grain) _grain = noiseCanvas(160, 160, makeRng(99), { scale: 10, octaves: 3, color: [255, 255, 255], contrast: 2.2 });
  return _grain;
}
let _streaks = null;
function streaks() {
  if (_streaks) return _streaks;
  const c = makeCanvas(256, 256), x = c.getContext('2d');
  const rng = makeRng(5);
  x.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    x.strokeStyle = `rgba(255,255,255,${0.15 + rng() * 0.35})`;
    x.lineWidth = 0.6 + rng() * 2.2;
    x.beginPath();
    const y = rng() * 256;
    x.moveTo(-10, y);
    x.bezierCurveTo(80, y + (rng() - 0.5) * 60, 170, y + (rng() - 0.5) * 60, 266, y + (rng() - 0.5) * 40);
    x.stroke();
  }
  _streaks = c;
  return c;
}

export function glass(ctx, shape, o = {}) {
  const b = shape.bounds;
  const color = o.color || '#888888';
  const lead = o.lead ?? 3;
  const rng = makeRng(o.seed ?? ((b.x * 13 + b.y * 7 + b.w) | 0));
  const area = b.w * b.h;
  const cell = o.cell ?? 22;
  const pieces = o.pieces ?? Math.max(1, Math.min(48, Math.round(area / (cell * cell))));
  const vary = o.vary ?? 0.16;

  ctx.save();
  ctx.clip(shape.path);
  ctx.fillStyle = color;
  ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);

  let cells = null;
  if (pieces > 1) {
    const sites = o.sites || jitterSites({ x: b.x - 2, y: b.y - 2, w: b.w + 4, h: b.h + 4 }, pieces, rng);
    cells = voronoi(sites, { x: b.x - 4, y: b.y - 4, w: b.w + 8, h: b.h + 8 });
    for (let i = 0; i < cells.length; i++) {
      const poly = cells[i];
      if (poly.length < 3) continue;
      const r = rng();
      let c = r < 0.5 ? shade(color, -(r * vary * 2)) : shade(color, (r - 0.5) * vary * 1.6);
      if (o.hueVary) c = hue(c, (rng() - 0.5) * o.hueVary);
      if (o.palette && rng() < (o.paletteChance ?? 0.3)) c = o.palette[(rng() * o.palette.length) | 0];
      const p = polyPath(poly);
      ctx.fillStyle = c;
      ctx.fill(p);
      // each pane is thicker at its edges: lighter centre
      const s = sites[i];
      const rad = Math.sqrt(area / pieces) * 0.9;
      const g = ctx.createRadialGradient(s[0], s[1], 0, s[0], s[1], rad);
      g.addColorStop(0, rgba('#ffffff', 0.16 * (o.paneLight ?? 1)));
      g.addColorStop(1, rgba('#000000', 0.2));
      ctx.fillStyle = g;
      ctx.fill(p);
    }
  } else {
    const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(b.w, b.h) * 0.6);
    g.addColorStop(0, rgba('#ffffff', 0.12));
    g.addColorStop(1, rgba('#000000', 0.16));
    ctx.fillStyle = g;
    ctx.fillRect(b.x, b.y, b.w, b.h);
  }

  // overall light falloff from the light source
  const lx = b.x + b.w * (o.light?.[0] ?? 0.38), ly = b.y + b.h * (o.light?.[1] ?? 0.3);
  const lr = Math.max(b.w, b.h) * (o.lightR ?? 0.85);
  const lg = ctx.createRadialGradient(lx, ly, 0, lx, ly, lr);
  // light passing through glass stays saturated: brighten toward the colour's own tint
  const lc = o.lightColor || mix(shade(color, 0.55), '#fff8e0', 0.25);
  lg.addColorStop(0, rgba(lc, o.lightAmt ?? 0.3));
  lg.addColorStop(0.55, rgba(lc, (o.lightAmt ?? 0.3) * 0.25));
  lg.addColorStop(1, `rgba(0,0,0,${o.edgeDark ?? 0.38})`);
  ctx.fillStyle = lg;
  ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);

  // grain + ripples
  if (o.grain !== false) {
    ctx.globalCompositeOperation = 'overlay';
    ctx.globalAlpha = o.grainAmt ?? 0.35;
    const gp = ctx.createPattern(grain(), 'repeat');
    ctx.fillStyle = gp;
    ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
    ctx.globalAlpha = (o.streakAmt ?? 0.12);
    ctx.globalCompositeOperation = 'soft-light';
    ctx.translate(b.x, b.y);
    ctx.rotate(o.streakAngle ?? rng() * 0.6 - 0.3);
    ctx.drawImage(streaks(), -b.w * 0.2, -b.h * 0.2, b.w * 1.4 + 40, b.h * 1.4 + 40);
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }
  ctx.restore();
  ctx.save();
  ctx.clip(shape.path);
  // grisaille painting
  if (o.paint) { ctx.save(); o.paint(ctx, b, rng); ctx.restore(); }
  // inner leads
  if (cells && (o.innerLead ?? lead * 0.55) > 0) {
    ctx.strokeStyle = o.leadColor || LEAD;
    ctx.lineWidth = o.innerLead ?? lead * 0.55;
    ctx.lineJoin = 'round';
    for (const poly of cells) if (poly.length >= 3) ctx.stroke(polyPath(poly));
  }
  ctx.restore();
  // outer came
  if (lead > 0) leadLine(ctx, shape.path, lead, o.leadColor);
}

export function leadLine(ctx, path, w, color = LEAD) {
  ctx.save();
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.stroke(path);
  ctx.strokeStyle = 'rgba(150,140,128,0.32)';
  ctx.lineWidth = Math.max(0.5, w * 0.22);
  ctx.translate(-w * 0.12, -w * 0.12);
  ctx.stroke(path);
  ctx.restore();
}

// Lead line along an open stroke (for veins, feather shafts, painted lead details).
export function leadStroke(ctx, pts, w, color = LEAD) {
  const p = new Path2D();
  p.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) p.lineTo(pts[i][0], pts[i][1]);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = color; ctx.lineWidth = w;
  ctx.stroke(p);
  ctx.restore();
}

// ───────── grisaille (painted detail) helpers ─────────
export const GRISAILLE = 'rgba(40,22,12,0.55)';

export function paintLines(ctx, lines, w = 1.5, color = GRISAILLE) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const l of lines) {
    ctx.beginPath();
    ctx.moveTo(l[0][0], l[0][1]);
    if (l.length === 3) ctx.quadraticCurveTo(l[1][0], l[1][1], l[2][0], l[2][1]);
    else if (l.length === 4) ctx.bezierCurveTo(l[1][0], l[1][1], l[2][0], l[2][1], l[3][0], l[3][1]);
    else for (let i = 1; i < l.length; i++) ctx.lineTo(l[i][0], l[i][1]);
    ctx.stroke();
  }
  ctx.restore();
}

// fish-scale / dragon-scale arcs over a region
export function paintScales(ctx, b, size, color = 'rgba(30,15,8,0.38)', w = 1.2) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  for (let row = 0, y = b.y; y < b.y + b.h + size; y += size * 0.6, row++) {
    for (let x = b.x - size + (row % 2) * size * 0.5; x < b.x + b.w + size; x += size) {
      ctx.beginPath();
      ctx.arc(x, y, size * 0.5, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// short directional strokes (fur, feathers, grass)
export function paintFur(ctx, b, rng, { n = 60, len = 8, angle = Math.PI / 2, spread = 0.5, color = 'rgba(30,18,10,0.35)', w = 1.1 } = {}) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const x = b.x + rng() * b.w, y = b.y + rng() * b.h;
    const a = angle + (rng() - 0.5) * spread;
    const l = len * (0.6 + rng() * 0.8);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + Math.cos(a + 0.3) * l * 0.5, y + Math.sin(a + 0.3) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  ctx.restore();
}

// soft shading painted on the glass (matting) — darkens towards an edge direction
export function paintMatting(ctx, b, dir = [0, 1], amt = 0.35, color = '#1a0c04') {
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  const g = ctx.createLinearGradient(cx - dir[0] * b.w / 2, cy - dir[1] * b.h / 2, cx + dir[0] * b.w / 2, cy + dir[1] * b.h / 2);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.55, 'rgba(0,0,0,0)');
  g.addColorStop(1, rgba(color, amt));
  ctx.fillStyle = g;
  ctx.fillRect(b.x - 2, b.y - 2, b.w + 4, b.h + 4);
}

// A glowing eye: almond of glow glass, slit pupil, painted lid line.
export function eye(ctx, cx, cy, r, o = {}) {
  const ang = o.angle || 0;
  const iris = o.color || '#ffd34a';
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(ang);
  const p = new Path2D();
  p.moveTo(-r, 0);
  p.quadraticCurveTo(0, -r * (o.open ?? 0.85), r, 0);
  p.quadraticCurveTo(0, r * (o.open ?? 0.85) * 0.8, -r, 0);
  p.closePath();
  const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(0.35, shade(iris, 0.35));
  g.addColorStop(1, iris);
  ctx.fillStyle = g;
  ctx.fill(p);
  if (o.pupil !== false) {
    ctx.fillStyle = '#120804';
    ctx.beginPath();
    if (o.round) ctx.arc(0, 0, r * 0.32, 0, Math.PI * 2);
    else ctx.ellipse(0, 0, r * 0.14, r * 0.62 * (o.open ?? 0.85), 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-r * 0.25, -r * 0.2, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }
  leadLine(ctx, p, Math.max(1.2, r * 0.22));
  ctx.restore();
}

// Bake any drawing into an offscreen canvas. bounds in drawing units, scale = px per unit.
export function bake(bounds, scale, draw) {
  const pad = 6;
  const c = makeCanvas((bounds.w + pad * 2) * scale, (bounds.h + pad * 2) * scale);
  const ctx = c.getContext('2d');
  ctx.scale(scale, scale);
  ctx.translate(-bounds.x + pad, -bounds.y + pad);
  draw(ctx);
  return { canvas: c, ox: bounds.x - pad, oy: bounds.y - pad, scale };
}

// White silhouette of a baked canvas (for hit flashes)
export function silhouette(canvas, color = '#ffffff') {
  const c = makeCanvas(canvas.width, canvas.height);
  const x = c.getContext('2d');
  x.drawImage(canvas, 0, 0);
  x.globalCompositeOperation = 'source-in';
  x.fillStyle = color;
  x.fillRect(0, 0, c.width, c.height);
  return c;
}

export { mix, shade, rgba, hue };
