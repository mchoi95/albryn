// The mappa mundi of Albryn: an ink-and-wash map on vellum, in the manner of a
// thirteenth-century world map, with the regions drawn as little pictures.
import { makeCanvas, makeRng, mix, shade, rgba } from '../render/util.js';
import { REGIONS } from '../data/dungeons.js';
import { INK, VERMILION, AZURE, goldGrad, cachedCanvas } from './art.js';

function landShape(w, h, rng) {
  const pts = [];
  const n = 90;
  const ph = [rng() * 6, rng() * 6, rng() * 6];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    let r = 0.43 + 0.035 * Math.sin(a * 3 + ph[0]) + 0.025 * Math.sin(a * 7 + ph[1]) + 0.012 * Math.sin(a * 13 + ph[2]);
    // a bay on the south-west where the Saltglass Coast curls round
    const bay = Math.exp(-Math.pow((a - 2.55) / 0.22, 2)) * 0.09;
    r -= bay;
    pts.push([w * (0.5 + Math.cos(a) * r * 0.98), h * (0.53 + Math.sin(a) * r * 0.97)]);
  }
  return pts;
}

function pathOf(pts) {
  const p = new Path2D();
  const n = pts.length;
  p.moveTo((pts[0][0] + pts[n - 1][0]) / 2, (pts[0][1] + pts[n - 1][1]) / 2);
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
  }
  p.closePath();
  return p;
}

function tree(x, cx, cy, s, rng) {
  x.fillStyle = '#5b3a1c'; x.fillRect(cx - s * 0.08, cy, s * 0.16, s * 0.45);
  x.fillStyle = rng() < 0.5 ? '#3f7a2e' : '#2f6a28';
  x.beginPath(); x.arc(cx, cy - s * 0.15, s * 0.42, 0, 7); x.fill();
  x.strokeStyle = INK; x.lineWidth = 0.8; x.stroke();
  x.strokeStyle = 'rgba(255,255,220,0.35)'; x.lineWidth = 0.7;
  x.beginPath(); x.arc(cx - s * 0.1, cy - s * 0.25, s * 0.2, Math.PI * 1.1, Math.PI * 1.7); x.stroke();
}

function mountain(x, cx, cy, s, rng, lava) {
  const h = s * (0.9 + rng() * 0.5);
  x.fillStyle = '#b8a27c';
  x.beginPath(); x.moveTo(cx - s * 0.6, cy); x.lineTo(cx + rng() * s * 0.1, cy - h); x.lineTo(cx + s * 0.6, cy); x.closePath(); x.fill();
  x.fillStyle = 'rgba(70,40,20,0.35)';
  x.beginPath(); x.moveTo(cx, cy - h); x.lineTo(cx + s * 0.6, cy); x.lineTo(cx + s * 0.1, cy); x.closePath(); x.fill();
  x.strokeStyle = INK; x.lineWidth = 0.9;
  x.beginPath(); x.moveTo(cx - s * 0.6, cy); x.lineTo(cx, cy - h); x.lineTo(cx + s * 0.6, cy); x.stroke();
  x.lineWidth = 0.5;
  for (let i = 1; i < 5; i++) { x.beginPath(); x.moveTo(cx + s * 0.1 * i, cy - h + h * 0.18 * i); x.lineTo(cx + s * 0.06 * i, cy); x.stroke(); }
  if (lava) {
    x.strokeStyle = '#d8401a'; x.lineWidth = 1.4;
    x.beginPath(); x.moveTo(cx, cy - h + 2); x.quadraticCurveTo(cx - s * 0.15, cy - h * 0.5, cx - s * 0.05, cy); x.stroke();
    x.fillStyle = 'rgba(80,70,70,0.25)';
    for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx + i * 3, cy - h - 4 - i * 5, 3 + i * 1.5, 0, 7); x.fill(); }
  }
}

export function mapCanvas(w, h, dpr) {
  return cachedCanvas('map' + w + 'x' + h + '@' + dpr, () => {
    const c = makeCanvas(w * dpr, h * dpr), x = c.getContext('2d');
    x.scale(dpr, dpr);
    const rng = makeRng(1107);
    const land = landShape(w, h, rng);
    const L = pathOf(land);
    const R = Object.fromEntries(REGIONS.map((r) => [r.id, [r.map.x * w, r.map.y * h]]));

    // the encircling Ocean: a blue-green wash with ink wavelets
    x.save();
    const sea = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.7);
    sea.addColorStop(0, 'rgba(60,110,140,0.55)');
    sea.addColorStop(1, 'rgba(30,70,110,0.75)');
    x.fillStyle = sea; x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(15,35,60,0.45)'; x.lineWidth = 0.8;
    for (let i = 0; i < 160; i++) {
      const px = rng() * w, py = rng() * h;
      if (x.isPointInPath(L, px * dpr, py * dpr)) continue;
      x.beginPath(); x.moveTo(px - 5, py); x.quadraticCurveTo(px - 2.5, py - 3, px, py); x.quadraticCurveTo(px + 2.5, py - 3, px + 5, py); x.stroke();
    }
    x.restore();

    // coastal ripple lines (offset coasts)
    for (let k = 3; k >= 1; k--) {
      x.save();
      x.strokeStyle = `rgba(230,240,240,${0.12 + 0.06 * (3 - k)})`;
      x.lineWidth = k * 5;
      x.stroke(L);
      x.restore();
    }
    // the land: a paler vellum wash
    x.save();
    x.fillStyle = '#efe0b8'; x.fill(L);
    x.clip(L);
    const lg = x.createRadialGradient(w * 0.5, h * 0.5, 10, w * 0.5, h * 0.5, w * 0.5);
    lg.addColorStop(0, 'rgba(255,250,230,0.5)'); lg.addColorStop(1, 'rgba(170,130,70,0.35)');
    x.fillStyle = lg; x.fillRect(0, 0, w, h);
    // regional tints
    const tint = (id, col, r) => { const [cx, cy] = R[id]; const g = x.createRadialGradient(cx, cy, 2, cx, cy, r); g.addColorStop(0, rgba(col, 0.28)); g.addColorStop(1, rgba(col, 0)); x.fillStyle = g; x.fillRect(0, 0, w, h); };
    tint('greenmarch', '#2f8a3b', w * 0.22);
    tint('cinder', '#c0281f', w * 0.22);
    tint('aurel', '#d9a21c', w * 0.16);
    tint('fens', '#5d2aa3', w * 0.2);
    tint('saltglass', '#1a6fc4', w * 0.18);
    tint('undercroft', '#1a1020', w * 0.13);
    x.restore();
    // coastline in ink, twice
    x.strokeStyle = INK; x.lineWidth = 1.6; x.stroke(L);
    x.strokeStyle = 'rgba(42,26,14,0.4)'; x.lineWidth = 0.7;
    x.save(); x.translate(1.8, 1.8); x.stroke(L); x.restore();

    // rivers from the mountains to the sea
    x.strokeStyle = 'rgba(30,80,150,0.75)'; x.lineWidth = 1.4; x.lineCap = 'round';
    const river = (pts) => { x.beginPath(); x.moveTo(pts[0][0] * w, pts[0][1] * h); for (let i = 1; i < pts.length; i++) { const p = pts[i], q = pts[i - 1]; x.quadraticCurveTo(q[0] * w + 8, (q[1] + p[1]) / 2 * h, p[0] * w, p[1] * h); } x.stroke(); };
    river([[0.66, 0.3], [0.6, 0.4], [0.56, 0.48], [0.42, 0.58], [0.3, 0.66], [0.2, 0.72]]);
    river([[0.78, 0.3], [0.86, 0.42], [0.95, 0.5]]);
    river([[0.32, 0.3], [0.2, 0.24], [0.1, 0.2]]);

    // Greenmarch: a wood of little trees around the drowned-in-leaves cathedral
    {
      const [cx, cy] = R.greenmarch;
      for (let i = 0; i < 26; i++) {
        const a = rng() * Math.PI * 2, r = 18 + rng() * w * 0.13;
        tree(x, cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.7, 9 + rng() * 4, rng);
      }
    }
    // Cinder Marches: mountains with lava
    {
      const [cx, cy] = R.cinder;
      const peaks = [];
      for (let i = 0; i < 12; i++) { const a = rng() * Math.PI * 2, r = 20 + rng() * w * 0.12; peaks.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.6]); }
      peaks.sort((a, b) => a[1] - b[1]);
      for (const [px, py] of peaks) mountain(x, px, py, 12 + rng() * 6, rng, rng() < 0.35);
    }
    // Barrow-Fens: reeds, pools and long mounds
    {
      const [cx, cy] = R.fens;
      for (let i = 0; i < 8; i++) {
        const px = cx + (rng() - 0.5) * w * 0.26, py = cy + (rng() - 0.5) * h * 0.14;
        x.fillStyle = 'rgba(40,50,90,0.4)'; x.beginPath(); x.ellipse(px, py, 8 + rng() * 6, 3, 0, 0, 7); x.fill();
      }
      for (let i = 0; i < 6; i++) {
        const px = cx + (rng() - 0.5) * w * 0.24, py = cy + (rng() - 0.5) * h * 0.12;
        x.fillStyle = '#9a8a6a'; x.beginPath(); x.ellipse(px, py, 11, 5, 0, Math.PI, 0); x.fill();
        x.strokeStyle = INK; x.lineWidth = 0.8; x.stroke();
      }
      x.strokeStyle = '#4a5a2a'; x.lineWidth = 0.8;
      for (let i = 0; i < 30; i++) {
        const px = cx + (rng() - 0.5) * w * 0.3, py = cy + (rng() - 0.5) * h * 0.16;
        for (let k = -1; k <= 1; k++) { x.beginPath(); x.moveTo(px, py); x.lineTo(px + k * 2, py - 5 - rng() * 2); x.stroke(); }
      }
    }
    // Saltglass: glinting strand and a half-drowned abbey just offshore
    {
      const [cx, cy] = R.saltglass;
      x.fillStyle = 'rgba(255,255,255,0.9)';
      for (let i = 0; i < 26; i++) {
        const px = cx + (rng() - 0.5) * 50, py = cy + (rng() - 0.5) * 40;
        x.save(); x.translate(px, py); x.rotate(Math.PI / 4); x.fillRect(-1, -1, 2, 2); x.restore();
      }
      const ax = cx - 28, ay = cy + 30;
      x.fillStyle = '#c9b48a'; x.fillRect(ax - 8, ay - 12, 16, 12);
      x.beginPath(); x.moveTo(ax - 10, ay - 12); x.lineTo(ax, ay - 22); x.lineTo(ax + 10, ay - 12); x.closePath(); x.fill();
      x.fillRect(ax + 5, ay - 26, 4, 14);
      x.strokeStyle = INK; x.lineWidth = 0.8; x.strokeRect(ax - 8, ay - 12, 16, 12);
      x.beginPath(); x.moveTo(ax - 10, ay - 12); x.lineTo(ax, ay - 22); x.lineTo(ax + 10, ay - 12); x.stroke();
      x.strokeStyle = 'rgba(230,245,255,0.8)'; x.lineWidth = 1;
      for (let k = 0; k < 3; k++) { x.beginPath(); x.moveTo(ax - 16, ay - 3 + k * 3); x.quadraticCurveTo(ax, ay - 6 + k * 3, ax + 16, ay - 3 + k * 3); x.stroke(); }
    }
    // Aurel: walled city with the Sunspire
    {
      const [cx, cy] = R.aurel;
      x.fillStyle = '#e8d6a6'; x.strokeStyle = INK; x.lineWidth = 0.9;
      x.beginPath(); x.ellipse(cx, cy + 6, 26, 10, 0, 0, 7); x.fill(); x.stroke();
      for (let i = -3; i <= 3; i++) {
        const bx = cx + i * 7, bh = 10 + (3 - Math.abs(i)) * 4;
        x.fillStyle = '#efe2bd'; x.fillRect(bx - 3, cy + 4 - bh, 6, bh); x.strokeRect(bx - 3, cy + 4 - bh, 6, bh);
        x.fillStyle = VERMILION; x.beginPath(); x.moveTo(bx - 4, cy + 4 - bh); x.lineTo(bx, cy - 2 - bh); x.lineTo(bx + 4, cy + 4 - bh); x.closePath(); x.fill(); x.stroke();
      }
      // the Sunspire, gilded
      x.fillStyle = goldGrad(x, cx - 4, cy - 50, cx + 4, cy);
      x.beginPath(); x.moveTo(cx - 4, cy - 10); x.lineTo(cx, cy - 52); x.lineTo(cx + 4, cy - 10); x.closePath(); x.fill(); x.stroke();
      const sg = x.createRadialGradient(cx, cy - 52, 0, cx, cy - 52, 18);
      sg.addColorStop(0, 'rgba(255,240,170,0.9)'); sg.addColorStop(1, 'rgba(255,220,120,0)');
      x.fillStyle = sg; x.beginPath(); x.arc(cx, cy - 52, 18, 0, 7); x.fill();
    }
    // Undercroft: the pit and its five chains
    {
      const [cx, cy] = R.undercroft;
      const g = x.createRadialGradient(cx, cy, 2, cx, cy, 30);
      g.addColorStop(0, '#05030a'); g.addColorStop(0.6, 'rgba(20,10,30,0.85)'); g.addColorStop(1, 'rgba(20,10,30,0)');
      x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 34, 18, 0, 0, 7); x.fill();
      x.strokeStyle = 'rgba(40,30,30,0.9)'; x.lineWidth = 1.2;
      for (let i = 0; i < 5; i++) {
        const a = Math.PI + (i / 4) * Math.PI;
        const x0 = cx + Math.cos(a) * 40, y0 = cy + Math.sin(a) * 22 - 6;
        for (let t = 0; t < 1; t += 0.12) {
          const px = x0 + (cx - x0) * t, py = y0 + (cy - y0) * t;
          x.beginPath(); x.ellipse(px, py, 2.2, 1.3, Math.atan2(cy - y0, cx - x0), 0, 7); x.stroke();
        }
      }
    }
    // the pilgrim's route, dotted vermilion, in the order of the journey
    x.save();
    x.setLineDash([2, 4]); x.lineCap = 'round';
    x.strokeStyle = 'rgba(168,35,26,0.85)'; x.lineWidth = 1.8;
    const order = ['greenmarch', 'saltglass', 'cinder', 'aurel', 'fens', 'undercroft'];
    x.beginPath();
    order.forEach((id, i) => {
      const [px, py] = R[id];
      if (!i) { x.moveTo(px, py); return; }
      const [qx, qy] = R[order[i - 1]];
      x.quadraticCurveTo((px + qx) / 2 + (qy - py) * 0.25, (py + qy) / 2 + (px - qx) * 0.25, px, py);
    });
    x.stroke();
    x.restore();

    // compass rose in the north-western ocean
    {
      const cx = w * 0.12, cy = h * 0.1, r = Math.min(w, h) * 0.07;
      x.save(); x.translate(cx, cy);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.6 : r;
        x.fillStyle = i % 2 ? AZURE : i === 0 ? VERMILION : goldGrad(x, -r, -r, r, r);
        x.beginPath(); x.moveTo(0, 0); x.lineTo(Math.cos(a - 0.25) * rr * 0.3, Math.sin(a - 0.25) * rr * 0.3); x.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); x.lineTo(Math.cos(a + 0.25) * rr * 0.3, Math.sin(a + 0.25) * rr * 0.3); x.closePath(); x.fill();
        x.strokeStyle = INK; x.lineWidth = 0.6; x.stroke();
      }
      x.fillStyle = INK; x.font = `700 ${r * 0.45}px Cinzel, serif`; x.textAlign = 'center';
      x.fillText('N', 0, -r - 3);
      x.restore();
    }
    // a sea-serpent in the south-eastern ocean, as all good maps have
    {
      const sx = w * 0.88, sy = h * 0.92;
      x.strokeStyle = '#2f6a5a'; x.lineWidth = 3.2; x.lineCap = 'round';
      for (let k = 0; k < 3; k++) {
        x.beginPath(); x.arc(sx - 24 + k * 13, sy, 5.5, Math.PI, 0); x.stroke();
      }
      x.fillStyle = '#2f6a5a';
      x.beginPath(); x.ellipse(sx + 18, sy - 4, 5, 3.4, -0.3, 0, 7); x.fill();
      x.fillStyle = VERMILION; x.beginPath(); x.moveTo(sx + 22, sy - 3); x.lineTo(sx + 28, sy - 1); x.lineTo(sx + 22, sy - 1); x.fill();
      x.strokeStyle = 'rgba(15,35,60,0.6)'; x.lineWidth = 0.7;
      x.beginPath(); x.moveTo(sx - 34, sy + 2); x.lineTo(sx + 26, sy + 2); x.stroke();
    }
    // a little ship on the western sea
    {
      const sx = w * 0.07, sy = h * 0.5;
      x.fillStyle = '#6a3a1a'; x.beginPath(); x.moveTo(sx - 9, sy); x.quadraticCurveTo(sx, sy + 6, sx + 9, sy); x.closePath(); x.fill();
      x.strokeStyle = INK; x.lineWidth = 0.7; x.stroke();
      x.beginPath(); x.moveTo(sx, sy); x.lineTo(sx, sy - 14); x.stroke();
      x.fillStyle = '#f4ead0'; x.beginPath(); x.moveTo(sx, sy - 13); x.quadraticCurveTo(sx + 8, sy - 8, sx, sy - 2); x.closePath(); x.fill(); x.stroke();
      x.fillStyle = VERMILION; x.fillRect(sx, sy - 16, 5, 2.5);
    }
    return c;
  });
}
