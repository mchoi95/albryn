// The rune board: tokens that slide, fall and break; the finger drag.
import { COLS, ROWS, N, idx, rowOf, colOf, BLIGHT, EMPTY } from '../core/board.js';
import { RUNE_INFO } from '../data/elements.js';
import { runeSprite, glowSprite } from '../render/runes.js';
import { makeCanvas, makeRng, rgba, mix, shade, clamp, easeOutCubic, easeOutBack } from '../render/util.js';
import { glass, shapePoly, LEAD } from '../render/glass.js';
import { runeCrack } from './fx.js';

let tokenId = 1;

export class BoardView {
  constructor(screen) {
    this.s = screen;
    this.tokens = new Array(N).fill(null);
    this.held = null; // {i, token, x, y, swaps, started}
    this.trail = [];
    this.bg = null;
    this.veil = 0; // 0..1 animated
    this.dim = 0;
  }

  layout(x, y, cell, dpr) {
    this.x = x; this.y = y; this.cell = cell; this.dpr = dpr;
    this.w = cell * COLS; this.h = cell * ROWS;
    this.runePx = Math.round(cell * 0.92 * dpr);
    this.bg = this.paintTray();
    for (let i = 0; i < N; i++) { const t = this.tokens[i]; if (t) { const c = this.center(i); t.x = c.x; t.y = c.y; } }
  }

  center(i) { return { x: this.x + (colOf(i) + 0.5) * this.cell, y: this.y + (rowOf(i) + 0.5) * this.cell }; }

  makeToken(kind, i, yOff = 0) {
    const c = this.center(i);
    return { id: tokenId++, kind, x: c.x, y: c.y - yOff, vy: 0, scale: 1, alpha: 1, glow: 0, crack: 0, cracks: null, state: 'rest', flash: 0, wob: 0 };
  }

  sync(board) {
    for (let i = 0; i < N; i++) this.tokens[i] = board[i] === EMPTY ? null : this.makeToken(board[i], i);
  }

  // Tray: carved dark oak frame with alternating panes of smoky glass under the runes.
  paintTray() {
    const d = this.dpr, pad = Math.round(this.cell * 0.12);
    const W = Math.ceil((this.w + pad * 2) * d), H = Math.ceil((this.h + pad * 2) * d);
    const c = makeCanvas(W, H);
    const x = c.getContext('2d');
    x.scale(d, d);
    const w = this.w, h = this.h;
    // frame
    const fg = x.createLinearGradient(0, 0, 0, h + pad * 2);
    fg.addColorStop(0, '#3a2a1c'); fg.addColorStop(0.5, '#24180f'); fg.addColorStop(1, '#140c07');
    x.fillStyle = fg;
    x.fillRect(0, 0, w + pad * 2, h + pad * 2);
    // gilt fillet
    x.strokeStyle = '#b68a3a'; x.lineWidth = 1.5;
    x.strokeRect(pad * 0.45, pad * 0.45, w + pad * 1.1, h + pad * 1.1);
    x.strokeStyle = 'rgba(255,230,160,0.35)'; x.lineWidth = 0.7;
    x.strokeRect(pad * 0.45 + 1.5, pad * 0.45 + 1.5, w + pad * 1.1 - 3, h + pad * 1.1 - 3);
    x.translate(pad, pad);
    const rng = makeRng(31);
    const cell = this.cell;
    for (let r = 0; r < ROWS; r++)
      for (let cc = 0; cc < COLS; cc++) {
        const dark = (r + cc) % 2 === 0;
        const col = dark ? '#1c1626' : '#261c2c';
        const x0 = cc * cell, y0 = r * cell;
        glass(x, shapePoly([[x0, y0], [x0 + cell, y0], [x0 + cell, y0 + cell], [x0, y0 + cell]]), {
          color: col, pieces: 1, lead: 0, seed: r * 7 + cc, lightAmt: 0.18, edgeDark: 0.5, grain: true, grainAmt: 0.5, streakAmt: 0.3, hueVary: 0, vary: 0.05,
        });
      }
    // lead cames between cells
    x.strokeStyle = LEAD; x.lineWidth = Math.max(1.5, cell * 0.04);
    x.beginPath();
    for (let cc = 0; cc <= COLS; cc++) { x.moveTo(cc * cell, 0); x.lineTo(cc * cell, h); }
    for (let r = 0; r <= ROWS; r++) { x.moveTo(0, r * cell); x.lineTo(w, r * cell); }
    x.stroke();
    x.strokeStyle = 'rgba(255,220,160,0.08)'; x.lineWidth = 0.8;
    x.beginPath();
    for (let cc = 0; cc <= COLS; cc++) { x.moveTo(cc * cell + 1, 0); x.lineTo(cc * cell + 1, h); }
    x.stroke();
    // inner shadow
    const ig = x.createLinearGradient(0, 0, 0, h);
    ig.addColorStop(0, 'rgba(0,0,0,0.45)'); ig.addColorStop(0.12, 'rgba(0,0,0,0)'); ig.addColorStop(0.9, 'rgba(0,0,0,0)'); ig.addColorStop(1, 'rgba(0,0,0,0.3)');
    x.fillStyle = ig; x.fillRect(0, 0, w, h);
    return { canvas: c, pad };
  }

  cellAt(px, py) {
    const c = Math.floor((px - this.x) / this.cell), r = Math.floor((py - this.y) / this.cell);
    if (c < 0 || r < 0 || c >= COLS || r >= ROWS) return -1;
    return idx(r, c);
  }

  // ───────── drag ─────────
  pick(px, py) {
    const i = this.cellAt(px, py);
    if (i < 0 || !this.tokens[i]) return false;
    const tok = this.tokens[i];
    this.held = { i, token: tok, x: px, y: py, lx: px, ly: py, swaps: 0, path: [i], start: i };
    tok.state = 'held';
    this.trail.length = 0;
    return true;
  }

  // Feed one finger position; interpolates so fast flicks still visit every cell.
  move(px, py, onSwap) {
    const H = this.held;
    if (!H) return;
    const m = this.cell * 0.36;
    px = clamp(px, this.x + m, this.x + this.w - m);
    py = clamp(py, this.y + m, this.y + this.h - m);
    const dx = px - H.lx, dy = py - H.ly;
    const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / (this.cell * 0.2)));
    for (let k = 1; k <= steps; k++) {
      const sx = H.lx + (dx * k) / steps, sy = H.ly + (dy * k) / steps;
      this.stepTo(sx, sy, onSwap);
    }
    H.lx = px; H.ly = py; H.x = px; H.y = py;
    this.trail.push({ x: px, y: py, t: this.s.time });
    if (this.trail.length > 24) this.trail.shift();
  }

  stepTo(px, py, onSwap) {
    const H = this.held;
    const j = this.cellAt(px, py);
    if (j < 0 || j === H.i) return;
    const cj = this.center(j);
    // hysteresis: must be well inside the new cell, so finger jitter on a border does not ping-pong
    const lim = this.cell * 0.4;
    if (Math.abs(px - cj.x) > lim || Math.abs(py - cj.y) > lim) return;
    const dr = Math.abs(rowOf(j) - rowOf(H.i)), dc = Math.abs(colOf(j) - colOf(H.i));
    if (dr > 1 || dc > 1) return;
    // swap: the displaced rune slides into the hole the held rune left
    const other = this.tokens[j];
    this.tokens[j] = H.token;
    this.tokens[H.i] = other;
    if (other) { other.state = 'slide'; other.wob = 1; }
    const from = H.i;
    H.i = j;
    H.swaps++;
    H.path.push(j);
    onSwap && onSwap(from, j, H.swaps);
  }

  drop() {
    const H = this.held;
    if (!H) return null;
    H.token.state = 'settle';
    H.token.x = H.x; H.token.y = H.y;
    this.held = null;
    return H;
  }

  boardKinds() { return this.tokens.map((t) => (t ? t.kind : EMPTY)); }

  // ───────── per-frame ─────────
  update(dt) {
    const k = 1 - Math.pow(0.0000005, dt); // fast exponential approach
    for (let i = 0; i < N; i++) {
      const t = this.tokens[i];
      if (!t || t.state === 'held') continue;
      const c = this.center(i);
      if (t.state === 'fall') {
        t.vy += 4200 * dt * (this.cell / 64);
        t.y += t.vy * dt;
        t.x += (c.x - t.x) * k;
        if (t.y >= c.y) {
          t.y = c.y;
          if (t.vy > 300) { t.vy = -t.vy * 0.18; t.squash = 0.16; } else { t.vy = 0; t.state = 'rest'; }
        }
      } else {
        const kk = t.state === 'slide' ? 1 - Math.pow(0.000002, dt) : k;
        t.x += (c.x - t.x) * kk;
        t.y += (c.y - t.y) * kk;
        if (Math.abs(c.x - t.x) < 0.3 && Math.abs(c.y - t.y) < 0.3) { t.x = c.x; t.y = c.y; if (t.state !== 'dying') t.state = 'rest'; }
      }
      if (t.squash) t.squash = Math.max(0, t.squash - dt * 1.2);
      if (t.wob) t.wob = Math.max(0, t.wob - dt * 5);
      if (t.flash) t.flash = Math.max(0, t.flash - dt * 3);
    }
    const target = this.s.battle && this.s.battle.debuffs.veil > 0 ? 1 : 0;
    this.veil += (target - this.veil) * Math.min(1, dt * 4);
  }

  falling() {
    for (const t of this.tokens) if (t && t.state === 'fall') return true;
    return false;
  }

  draw(ctx, time) {
    const { x, y, w, h, cell } = this;
    const pad = this.bg.pad;
    ctx.drawImage(this.bg.canvas, x - pad, y - pad, w + pad * 2, h + pad * 2);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();
    const H = this.held;
    // highlight the cell under the finger
    if (H) {
      const c = this.center(H.i);
      const info = RUNE_INFO[H.token.kind].glass;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glowSprite(info.glow, 128), c.x - cell * 0.7, c.y - cell * 0.7, cell * 1.4, cell * 1.4);
      ctx.globalCompositeOperation = 'source-over';
    }
    const rs = cell * 0.92;
    const veilR = cell * 1.25;
    for (let i = 0; i < N; i++) {
      const t = this.tokens[i];
      if (!t || t.state === 'held') continue;
      this.drawToken(ctx, t, rs, time, H && this.veil > 0.02 ? Math.hypot(t.x - H.x, t.y - H.y) < veilR : false);
    }
    // the trail of light behind the finger
    if (H && this.trail.length > 1) {
      const info = RUNE_INFO[H.token.kind].glass;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      for (let k = 1; k < this.trail.length; k++) {
        const a = this.trail[k - 1], b = this.trail[k];
        const age = this.s.time - b.t;
        const al = Math.max(0, 1 - age * 4) * (k / this.trail.length);
        if (al <= 0) continue;
        ctx.strokeStyle = rgba(info.glow, al * 0.5);
        ctx.lineWidth = cell * 0.22 * al;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();
    // held rune above everything, lifted toward the viewer
    if (H) {
      const t = H.token;
      const s = rs * 1.16;
      ctx.save();
      ctx.globalAlpha = 0.45;
      ctx.fillStyle = '#000';
      ctx.beginPath(); ctx.ellipse(H.x + cell * 0.06, H.y + cell * 0.12, s * 0.42, s * 0.36, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      const info = RUNE_INFO[t.kind].glass;
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = 0.5 + Math.sin(time * 10) * 0.1;
      ctx.drawImage(glowSprite(info.glow, 128), H.x - s, H.y - s, s * 2, s * 2);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      ctx.drawImage(runeSprite(t.kind, this.runePx), H.x - s * 0.56, H.y - s * 0.56, s * 1.12, s * 1.12);
    }
  }

  drawToken(ctx, t, rs, time, revealed) {
    let s = rs * t.scale;
    const sq = t.squash || 0;
    const wob = t.wob ? Math.sin(t.wob * 9) * t.wob * 0.06 : 0;
    const sx = s * (1 + sq + wob), sy = s * (1 - sq - wob);
    const ox = t.x, oy = t.y + (sq * s) / 2;
    const info = RUNE_INFO[t.kind].glass;
    if (t.glow > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, t.glow) * t.alpha;
      const g = s * (1.2 + t.glow * 0.6);
      ctx.drawImage(glowSprite(info.glow, 128), ox - g, oy - g, g * 2, g * 2);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = t.alpha;
    const veiled = this.veil > 0.02 && !revealed;
    ctx.drawImage(runeSprite(t.kind, this.runePx), ox - sx * 0.56, oy - sy * 0.56, sx * 1.12, sy * 1.12);
    if (veiled) {
      // Gloam veil: the glass clouds over with smoke
      ctx.globalAlpha = this.veil * 0.94 * t.alpha;
      ctx.drawImage(veilSprite(this.runePx), ox - sx * 0.56, oy - sy * 0.56, sx * 1.12, sy * 1.12);
    }
    if (t.crack > 0) {
      if (!t.cracks) t.cracks = runeCrack(Math.random, s * 0.5);
      ctx.save();
      ctx.translate(ox, oy);
      ctx.globalAlpha = t.alpha;
      ctx.lineCap = 'round';
      const n = t.crack;
      ctx.strokeStyle = 'rgba(20,10,4,0.9)';
      ctx.lineWidth = Math.max(1.2, s * 0.035);
      this.crackPath(ctx, t.cracks, n);
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = mix(info.glow, '#ffffff', 0.5);
      ctx.lineWidth = Math.max(0.8, s * 0.02);
      ctx.stroke();
      ctx.restore();
    }
    if (t.flash > 0) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = t.flash;
      ctx.drawImage(glowSprite('#ffffff', 128), ox - s * 0.7, oy - s * 0.7, s * 1.4, s * 1.4);
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.globalAlpha = 1;
  }

  crackPath(ctx, lines, k) {
    ctx.beginPath();
    for (const pts of lines) {
      const n = Math.max(2, Math.ceil(pts.length * k));
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < n && i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    }
  }
}

let _veil = null;
function veilSprite(px) {
  if (_veil && _veil._px === px) return _veil; // cache by size (makeCanvas rounds up, so compare the key, not the width)
  const c = makeCanvas(px * 1.12, px * 1.12);
  const x = c.getContext('2d');
  const r = px * 0.47, cx = c.width / 2, cy = c.height / 2;
  const g = x.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
  g.addColorStop(0, '#5a4a78'); g.addColorStop(0.7, '#2a2040'); g.addColorStop(1, '#140e20');
  x.fillStyle = g;
  x.beginPath(); x.arc(cx, cy, r, 0, Math.PI * 2); x.fill();
  // wisps
  x.strokeStyle = 'rgba(200,180,240,0.35)'; x.lineWidth = px * 0.03; x.lineCap = 'round';
  for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx + (i - 1) * r * 0.2, cy + (i - 1) * r * 0.25, r * (0.3 + i * 0.15), 0.4 + i, 2.2 + i); x.stroke(); }
  x.fillStyle = 'rgba(230,220,255,0.6)';
  x.font = `700 ${px * 0.42}px "Cinzel"`; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText('?', cx, cy + px * 0.02);
  c._px = px;
  _veil = c;
  return c;
}
