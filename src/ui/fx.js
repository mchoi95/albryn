// Glass ceremonies: a window cracks from a point of impact, bursts into leaded shards,
// and the new image is revealed behind in a blaze of light. Used by the Chapel and Exaltation.
import { makeRng, voronoi, jitterSites, mix, rgba } from '../render/util.js';
import { DPR } from './art.js';

// opts: { from: canvas|img (the window to break), to: canvas|img, color, w, h, onCrack, onShatter, onReveal, crackTime }
export function shatterReveal(container, opts) {
  return new Promise((resolve) => {
    const W = opts.w, H = opts.h;
    const cv = document.createElement('canvas');
    cv.className = 'fxcanvas';
    cv.width = W * DPR; cv.height = H * DPR;
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    container.append(cv);
    const x = cv.getContext('2d');
    const rng = makeRng(opts.seed || 77);
    const color = opts.color || '#ffe9a0';
    const from = opts.from, to = opts.to;
    // image placement (contain, centred)
    const fit = (img) => {
      const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
      const s = Math.min((W * 0.84) / iw, (H * 0.64) / ih);
      return { w: iw * s, h: ih * s, x: (W - iw * s) / 2, y: H * 0.42 - (ih * s) / 2 };
    };
    const F = fit(from), T = fit(to);
    // cracks: random branching polylines from an impact point
    const ix = F.x + F.w * (0.4 + rng() * 0.2), iy = F.y + F.h * (0.35 + rng() * 0.2);
    const cracks = [];
    const grow = (x0, y0, a, len, depth) => {
      const pts = [[x0, y0]];
      let px = x0, py = y0;
      const steps = 6 + Math.floor(rng() * 5);
      for (let i = 0; i < steps; i++) { a += (rng() - 0.5) * 0.7; px += Math.cos(a) * (len / steps); py += Math.sin(a) * (len / steps); pts.push([px, py]); }
      cracks.push({ pts, t0: depth * 0.18 + rng() * 0.12 });
      if (depth < 2) for (let k = 0; k < 2; k++) if (rng() < 0.7) { const p = pts[2 + Math.floor(rng() * (pts.length - 3))]; grow(p[0], p[1], a + (rng() - 0.5) * 2, len * 0.55, depth + 1); }
    };
    const nCr = 9;
    for (let i = 0; i < nCr; i++) grow(ix, iy, (i / nCr) * Math.PI * 2 + rng() * 0.4, Math.max(F.w, F.h) * (0.28 + rng() * 0.22), 0);
    // shards: voronoi cells biased towards the impact point
    const sites = jitterSites({ x: F.x, y: F.y, w: F.w, h: F.h }, 34, rng);
    for (let i = 0; i < 14; i++) { const a = rng() * Math.PI * 2, r = rng() * F.w * 0.18; sites.push([ix + Math.cos(a) * r, iy + Math.sin(a) * r]); }
    const cells = voronoi(sites, { x: F.x - 2, y: F.y - 2, w: F.w + 4, h: F.h + 4 }).filter((p) => p.length > 2);
    const shards = cells.map((poly) => {
      let cx = 0, cy = 0; for (const [px, py] of poly) { cx += px; cy += py; } cx /= poly.length; cy /= poly.length;
      const dx = cx - ix, dy = cy - iy, d = Math.hypot(dx, dy) + 1;
      const sp = (380 + rng() * 420) / Math.sqrt(d / 40 + 1);
      return { poly, cx, cy, vx: (dx / d) * sp + (rng() - 0.5) * 80, vy: (dy / d) * sp - 120 - rng() * 120, vr: (rng() - 0.5) * 9, delay: (d / Math.max(F.w, F.h)) * 0.12 };
    });
    const crackT = opts.crackTime ?? 1.1;
    const SH = crackT, REV = crackT + 0.15, END = crackT + 2.2;
    let t0 = performance.now(), flags = {};
    const fire = (k, fn) => { if (!flags[k]) { flags[k] = 1; fn && fn(); } };
    const frame = (now) => {
      const t = Math.max(0, (now - t0) / 1000);
      x.setTransform(DPR, 0, 0, DPR, 0, 0);
      x.clearRect(0, 0, W, H);
      // the revealed image + rays
      if (t > SH) {
        fire('rev', opts.onReveal);
        const k = Math.min(1, (t - SH) / 0.6);
        // rotating rays
        x.save();
        x.globalCompositeOperation = 'lighter';
        x.translate(W / 2, H * 0.42);
        x.rotate(t * 0.15);
        const R = Math.max(W, H) * 0.8;
        for (let i = 0; i < 24; i++) {
          x.rotate((Math.PI * 2) / 24);
          const g = x.createLinearGradient(0, 0, R, 0);
          g.addColorStop(0, rgba(color, 0.42 * k)); g.addColorStop(0.5, rgba(color, 0.12 * k)); g.addColorStop(1, rgba(color, 0));
          x.fillStyle = g;
          const wd = i % 2 ? 0.035 : 0.06;
          x.beginPath(); x.moveTo(0, 0); x.lineTo(R, -R * wd); x.lineTo(R, R * wd); x.closePath(); x.fill();
        }
        const halo = x.createRadialGradient(0, 0, 0, 0, 0, R * 0.45);
        halo.addColorStop(0, rgba('#ffffff', 0.35 * k)); halo.addColorStop(0.4, rgba(color, 0.18 * k)); halo.addColorStop(1, rgba(color, 0));
        x.fillStyle = halo; x.beginPath(); x.arc(0, 0, R * 0.45, 0, 7); x.fill();
        x.restore();
        x.save();
        x.globalAlpha = k;
        const sc = 0.92 + 0.08 * (1 - Math.pow(1 - k, 3));
        x.translate(W / 2, H * 0.42); x.scale(sc, sc); x.translate(-W / 2, -H * 0.42);
        x.drawImage(to, T.x, T.y, T.w, T.h);
        x.restore();
      }
      // the window before it breaks: cracks spreading, glow leaking through
      if (t < SH) {
        const shake = Math.max(0, t / SH - 0.4) * 4;
        x.save();
        x.translate((rng() - 0.5) * shake, (rng() - 0.5) * shake);
        x.drawImage(from, F.x, F.y, F.w, F.h);
        const ct = t / SH;
        if (ct > 0.05) fire('crack', opts.onCrack);
        x.lineCap = 'round'; x.lineJoin = 'round';
        x.save(); x.beginPath(); x.moveTo(F.x, F.y + F.h); x.lineTo(F.x, F.y + F.w * 0.55); x.quadraticCurveTo(F.x, F.y, F.x + F.w / 2, F.y); x.quadraticCurveTo(F.x + F.w, F.y, F.x + F.w, F.y + F.w * 0.55); x.lineTo(F.x + F.w, F.y + F.h); x.closePath(); x.clip();
        for (const cr of cracks) {
          const u = Math.max(0, Math.min(1, (ct - cr.t0) / 0.45));
          if (u <= 0) continue;
          const n = Math.max(2, Math.ceil(cr.pts.length * u));
          x.beginPath(); x.moveTo(...cr.pts[0]);
          for (let i = 1; i < n; i++) x.lineTo(...cr.pts[i]);
          x.strokeStyle = rgba(color, 0.55); x.lineWidth = 5; x.stroke();
          x.strokeStyle = '#fffbe8'; x.lineWidth = 1.4; x.stroke();
        }
        x.restore();
        const g = x.createRadialGradient(ix, iy, 0, ix, iy, F.w * 0.6 * ct);
        g.addColorStop(0, rgba('#ffffff', 0.6 * ct)); g.addColorStop(1, rgba(color, 0));
        x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.fillRect(0, 0, W, H);
        x.restore();
      } else {
        fire('sh', opts.onShatter);
        // flying shards
        const st = t - SH;
        for (const s of shards) {
          const u = Math.max(0, st - s.delay);
          const a = Math.max(0, 1 - u / 1.2);
          if (a <= 0) continue;
          const dx = s.vx * u, dy = s.vy * u + 700 * u * u;
          x.save();
          x.globalAlpha = a;
          x.translate(s.cx + dx, s.cy + dy); x.rotate(s.vr * u); x.translate(-s.cx, -s.cy);
          x.beginPath(); x.moveTo(...s.poly[0]); for (const p of s.poly.slice(1)) x.lineTo(...p); x.closePath();
          x.save(); x.clip(); x.drawImage(from, F.x, F.y, F.w, F.h); x.restore();
          x.strokeStyle = '#16110d'; x.lineWidth = 1.8; x.stroke();
          x.globalCompositeOperation = 'lighter'; x.fillStyle = rgba(color, 0.25 * a); x.fill();
          x.restore();
        }
        // the flash
        const fl = Math.max(0, 1 - st / 0.35);
        if (fl > 0) { x.fillStyle = rgba('#ffffff', fl * 0.85); x.fillRect(0, 0, W, H); }
      }
      if (t < END) requestAnimationFrame(frame);
      else { resolve(cv); }
    };
    requestAnimationFrame(frame);
  });
}

// Floating golden motes for the title and chapel
export function motes(container, { n = 40, color = '#ffe9a0', rise = -14 } = {}) {
  const cv = document.createElement('canvas');
  cv.className = 'motes';
  container.append(cv);
  const x = cv.getContext('2d');
  let W = 0, H = 0;
  const rng = makeRng(3);
  const ps = Array.from({ length: n }, () => ({ x: rng(), y: rng(), r: 0.6 + rng() * 1.8, s: 0.4 + rng(), ph: rng() * 6 }));
  let alive = true, last = performance.now();
  const frame = (now) => {
    if (!alive || !cv.isConnected) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (cv.clientWidth !== W || cv.clientHeight !== H) { W = cv.clientWidth; H = cv.clientHeight; cv.width = W * DPR; cv.height = H * DPR; }
    x.setTransform(DPR, 0, 0, DPR, 0, 0);
    x.clearRect(0, 0, W, H);
    x.globalCompositeOperation = 'lighter';
    for (const p of ps) {
      p.y += (rise * p.s * dt) / Math.max(1, H);
      p.x += Math.sin(now / 1000 * p.s + p.ph) * 0.00015;
      if (p.y < -0.05) { p.y = 1.05; p.x = rng(); }
      if (p.y > 1.05) { p.y = -0.05; p.x = rng(); }
      const a = 0.35 + 0.35 * Math.sin(now / 600 * p.s + p.ph);
      const g = x.createRadialGradient(p.x * W, p.y * H, 0, p.x * W, p.y * H, p.r * 4);
      g.addColorStop(0, rgba('#ffffff', a)); g.addColorStop(0.3, rgba(color, a * 0.6)); g.addColorStop(1, rgba(color, 0));
      x.fillStyle = g; x.beginPath(); x.arc(p.x * W, p.y * H, p.r * 4, 0, 7); x.fill();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  return { stop() { alive = false; cv.remove(); } };
}
