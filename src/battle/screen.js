// The battle screen: one canvas, a little DOM for dialogs. Animates the pure Battle model's events.
import { Battle } from '../core/combat.js';
import { COLS, ROWS, N, rowOf, colOf, findMatches, applyGravity, EMPTY, BLIGHT, GRACE, GLOAM } from '../core/board.js';
import { RUNE_INFO, ELEMENTS } from '../data/elements.js';
import { HERO_BY_ID } from '../data/heroes.js';
import { makeRng } from '../core/rng.js';
import { monsterRig, drawRig, rigSnapshot } from '../render/monsters/index.js';
import { bust, portrait, drawBust } from '../render/portraits.js';
import { faceSpec } from '../render/faces.js';
import { runeSprite, glowSprite } from '../render/runes.js';
import { sceneCanvas, AMBIENT } from '../render/scenes.js';
import { makeCanvas, rgba, mix, shade, clamp, lerp, easeOutCubic, easeInCubic, easeOutBack, easeInOut } from '../render/util.js';
import { BoardView } from './boardview.js';
import { Coach } from './coach.js';
import { defeatAdvice } from '../core/advice.js';
import { Particles, Shake, textSprite, shatterCanvas, makeCracks, drawCracks, burst, glowPuff, shards, rnd } from './fx.js';

const TAU = Math.PI * 2;
const COMBO_WORDS = [[12, 'Miraculous!'], [10, 'Legendary!'], [7, 'Glorious!'], [5, 'Valorous!'], [4, 'Well Struck']];
const GOLD = ['#fffbe0', '#ffd75a', '#c07a1a'];

export class BattleScreen {
  constructor(root, { app, dungeon, party, region, onExit }) {
    this.root = root;
    this.app = app;
    this.audio = app.audio;
    this.dungeon = dungeon;
    this.region = region;
    this.onExit = onExit;
    this.rng = makeRng();
    this.battle = new Battle({ party, dungeon, rng: this.rng });
    this.time = 0;
    this.speed = 1;
    this.waits = [];
    this.tweens = [];
    this.P = new Particles();
    this.shake = new Shake();
    this.board = new BoardView(this);
    this.board.sync(this.battle.board);
    this.enemyViews = [];
    this.projectiles = [];
    this.banners = [];
    this.state = 'loading';
    this.flash = { a: 0, color: '#ffffff' };
    this.dark = 0; // boss intro darkness
    this.hurt = 0; // red edge flash
    this.hpShown = this.battle.maxHp;
    this.hpTrail = this.battle.maxHp;
    this.heroViews = this.battle.heroes.map((h) => { const sp = faceSpec(h.def); return { charge: 0, fire: 0, shake: 0, bound: 0, ready: 0, glow: 0, sp, ex: { blink: 0, wince: 0, fierce: 0, gaze: sp.gaze.slice() }, nextBlink: 1 + Math.random() * 3, blinkT: -1, glanceT: 2 + Math.random() * 4, gazeTo: sp.gaze.slice(), gazeHold: 0, wince: 0, fierce: 0 }; });
    this.combo = 0; this.comboPop = 0;
    this.cutscene = null;
    this.timer = null;
    this.ambient = [];
    this.stats = { maxCombo: 0 };
    this.destroyed = false;
    this.revives = 0;
    this.coach = new Coach(this);

    root.innerHTML = '';
    this.canvas = document.createElement('canvas');
    this.canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;touch-action:none;display:block';
    root.appendChild(this.canvas);
    this.overlay = document.createElement('div');
    this.overlay.className = 'bt-overlay';
    root.appendChild(this.overlay);
    injectCss();
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    this._onResize = () => this.resize();
    window.addEventListener('resize', this._onResize);
    this.bindInput();
    this._last = performance.now();
    const loop = (now) => {
      if (this.destroyed) return;
      const dt = Math.min(0.05, (now - this._last) / 1000);
      this._last = now;
      this.frame(dt);
      this._raf = requestAnimationFrame(loop);
    };
    this._raf = requestAnimationFrame(loop);
    this.audio.music(region.music, { fade: 1.5 });
    this.audio.setIntensity(0.25);
    this.run();
  }

  destroy() {
    this.destroyed = true;
    cancelAnimationFrame(this._raf);
    window.removeEventListener('resize', this._onResize);
    this.root.innerHTML = '';
  }

  // ───────── layout ─────────
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = window.innerWidth, H = window.innerHeight;
    this.dpr = dpr; this.W = W; this.H = H;
    this.canvas.width = Math.round(W * dpr);
    this.canvas.height = Math.round(H * dpr);
    const cs = getComputedStyle(document.documentElement);
    const probe = document.createElement('div');
    probe.style.cssText = 'position:fixed;top:0;left:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom);visibility:hidden';
    document.body.appendChild(probe);
    const ps = getComputedStyle(probe);
    this.safeTop = parseFloat(ps.paddingTop) || 0;
    this.safeBottom = parseFloat(ps.paddingBottom) || 0;
    probe.remove();
    // central column (phones use the full width; tablets/desktop get a phone-shaped column)
    const colW = Math.min(W, H * 0.6, 520);
    this.colX = (W - colW) / 2;
    this.colW = colW;
    const cell = Math.floor(Math.min((colW - 14) / COLS, H * 0.084));
    const boardW = cell * COLS;
    const bottom = H - this.safeBottom - Math.max(8, cell * 0.16);
    const boardY = bottom - cell * ROWS;
    const boardX = (W - boardW) / 2;
    this.board.layout(boardX, boardY, cell, dpr);
    // party row
    const slots = 5;
    const slotW = Math.floor((colW - 10) / slots);
    this.slotW = slotW;
    this.hpH = Math.max(14, Math.round(cell * 0.24));
    this.hpY = boardY - cell * 0.14 - this.hpH;
    this.partyY = this.hpY - 4 - slotW + 4;
    this.partyH = slotW - 4;
    this.partyX = (W - slotW * slots) / 2;
    this.zoneTop = this.safeTop;
    this.zoneBottom = this.partyY - 6;
    this.topBarH = 40;
    this.groundY = this.zoneBottom - Math.max(40, (this.zoneBottom - this.zoneTop) * 0.12);
    this.sceneImg = sceneCanvas(this.region.id, Math.round(W * dpr * 0.5), Math.round(this.zoneBottom * dpr * 0.5));
    this.panel = this.paintPanel();
    for (const ev of this.enemyViews) this.placeEnemies();
    if (this.enemyViews.length) this.placeEnemies();
    this.initAmbient();
  }

  paintPanel() {
    // the oak-and-gilt strip behind the party and board
    const d = this.dpr, W = this.W, top = this.partyY - 10, H = this.H - top;
    const c = makeCanvas(W * d, H * d);
    const x = c.getContext('2d');
    x.scale(d, d);
    const g = x.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, '#2a1c12'); g.addColorStop(0.08, '#1a110b'); g.addColorStop(1, '#0d0806');
    x.fillStyle = g; x.fillRect(0, 0, W, H);
    // wood grain
    x.globalAlpha = 0.07;
    for (let i = 0; i < 70; i++) {
      x.strokeStyle = i % 2 ? '#000' : '#6a4a2a';
      x.lineWidth = 0.6 + Math.random();
      x.beginPath();
      const y0 = Math.random() * H;
      x.moveTo(0, y0);
      x.bezierCurveTo(W * 0.3, y0 + (Math.random() - 0.5) * 10, W * 0.6, y0 + (Math.random() - 0.5) * 10, W, y0 + (Math.random() - 0.5) * 6);
      x.stroke();
    }
    x.globalAlpha = 1;
    // gilded rail along the top with a running vine
    const rg = x.createLinearGradient(0, 0, 0, 6);
    rg.addColorStop(0, '#fff0b0'); rg.addColorStop(0.5, '#c8902e'); rg.addColorStop(1, '#5a3a10');
    x.fillStyle = rg; x.fillRect(0, 0, W, 4);
    x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 4, W, 2);
    return { canvas: c, top };
  }

  initAmbient() {
    const A = AMBIENT[this.region.id] || AMBIENT.undercroft;
    this.ambient = [];
    for (let i = 0; i < A.n; i++) this.ambient.push(this.newMote(A, true));
  }
  newMote(A, anywhere) {
    const zh = this.zoneBottom;
    return { x: rnd() * this.W, y: anywhere ? rnd() * zh : A.rise < 0 ? zh + 5 : -5, s: A.size[0] + rnd() * (A.size[1] - A.size[0]), ph: rnd() * TAU, sp: 0.6 + rnd() * 0.8 };
  }

  // ───────── clock ─────────
  wait(sec) { return new Promise((res) => this.waits.push({ at: this.time + sec, res })); }
  tween(dur, fn, ease = (k) => k) {
    return new Promise((res) => this.tweens.push({ t0: this.time, dur, fn, ease, res }));
  }
  async until(pred, max = 3) { const t0 = this.time; while (!pred() && this.time - t0 < max) await this.wait(0.016); }

  frame(dt) {
    const gdt = dt * this.speed;
    this.time += gdt;
    for (let i = this.waits.length - 1; i >= 0; i--) if (this.time >= this.waits[i].at) { const w = this.waits[i]; this.waits.splice(i, 1); w.res(); }
    for (let i = this.tweens.length - 1; i >= 0; i--) {
      const tw = this.tweens[i];
      const k = clamp((this.time - tw.t0) / tw.dur, 0, 1);
      tw.fn(tw.ease(k), k);
      if (k >= 1) { this.tweens.splice(i, 1); tw.res(); }
    }
    this.update(gdt, dt);
    this.draw();
  }

  update(dt, realDt) {
    this.P.update(dt);
    this.shake.update(dt);
    this.board.update(dt);
    this.coach.update(dt);
    // timer during the drag runs on real time
    if (this.timer && this.timer.running) {
      this.timer.left -= realDt;
      const whole = Math.ceil(this.timer.left);
      if (this.timer.left < 3 && whole !== this.timer.lastTick && whole >= 1) { this.timer.lastTick = whole; this.audio.sfx('timerTick'); }
      if (this.timer.left <= 0) { this.audio.sfx('timerEnd'); this.endDrag(); }
    }
    this.flash.a = Math.max(0, this.flash.a - dt * 2.2);
    this.hurt = Math.max(0, this.hurt - dt * 1.6);
    this.comboPop = Math.max(0, this.comboPop - dt * 3);
    this.hpTrail += (this.hpShown - this.hpTrail) * Math.min(1, dt * (this.hpTrail > this.hpShown ? 2.2 : 12));
    for (const ev of this.enemyViews) {
      ev.flash = Math.max(0, ev.flash - dt * 4);
      ev.flinch = Math.max(0, ev.flinch - dt * 4);
      ev.hpTrail += (ev.hpShown - ev.hpTrail) * Math.min(1, dt * (ev.hpTrail > ev.hpShown ? 1.8 : 12));
      ev.wardA += ((ev.e.ward || ev.e.elemWard ? 1 : 0) * (ev.wardShown ? 1 : 0) - ev.wardA) * Math.min(1, dt * 6);
    }
    this.updateFaces(dt);
    for (const hv of this.heroViews) {
      hv.fire = Math.max(0, hv.fire - dt * 3);
      hv.shake = Math.max(0, hv.shake - dt * 3);
      hv.glow += (Math.min(1, hv.charge * 0.35) - hv.glow) * Math.min(1, dt * 8);
    }
    this.battle.heroes.forEach((h, i) => {
      const hv = this.heroViews[i];
      const ready = this.battle.canUseActive(i) && this.state !== 'loading' ? 1 : 0;
      if (ready && !hv.wasReady && this.state === 'idle') { hv.readyFlash = 1; this.audio.sfx('bell', { soft: true }); }
      hv.wasReady = ready;
      hv.ready += (ready - hv.ready) * Math.min(1, dt * 5);
      if (hv.readyFlash) hv.readyFlash = Math.max(0, hv.readyFlash - dt * 1.5);
    });
    // projectiles
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];
      p.t += dt / p.dur;
      const e = easeInCubic(Math.min(1, p.t)) * 0.65 + Math.min(1, p.t) * 0.35;
      const u = 1 - e;
      p.px = p.x; p.py = p.y;
      p.x = u * u * p.x0 + 2 * u * e * p.cx + e * e * p.x1;
      p.y = u * u * p.y0 + 2 * u * e * p.cy + e * e * p.y1;
      if (rnd() < 0.7) this.P.add({ kind: 'glow', img: glowSprite(p.color, 64), x: p.x, y: p.y, size: p.size * (1.4 + rnd()), life: 0.25, add: true, alpha: 0.6 });
      if (p.t >= 1) { this.projectiles.splice(i, 1); p.onHit && p.onHit(p); }
    }
    for (let i = this.banners.length - 1; i >= 0; i--) { const b = this.banners[i]; b.t += dt; if (b.t > b.dur) this.banners.splice(i, 1); }
    // ambient motes
    const A = AMBIENT[this.region.id] || AMBIENT.undercroft;
    for (let i = 0; i < this.ambient.length; i++) {
      const m = this.ambient[i];
      m.y += A.rise * m.sp * dt;
      m.x += Math.sin(this.time * 0.6 + m.ph) * A.drift * dt;
      if (m.y < -10 || m.y > this.zoneBottom + 10) this.ambient[i] = this.newMote(A, false);
    }
  }

  // Living faces: blink, glance about, look up at the foe while striking, wince when struck, glare when casting.
  updateFaces(dt) {
    const attacking = this.state === 'attack' || this.state === 'skill';
    const t = this.battle.target >= 0 ? this.enemyViews[this.battle.target] : this.enemyViews.find((v) => !v.e.dead);
    this.heroViews.forEach((hv, i) => {
      const ex = hv.ex;
      // blinking (weary and wounded faces blink more)
      hv.nextBlink -= dt;
      if (hv.nextBlink <= 0 && hv.blinkT < 0) { hv.blinkT = 0; hv.nextBlink = (2 + Math.random() * 4) * (this.hpShown / this.battle.maxHp < 0.3 ? 0.5 : 1); if (Math.random() < 0.15) hv.nextBlink = 0.25; }
      if (hv.blinkT >= 0) { hv.blinkT += dt; ex.blink = Math.sin(Math.min(1, hv.blinkT / 0.16) * Math.PI); if (hv.blinkT > 0.16) { hv.blinkT = -1; ex.blink = 0; } }
      // where they look
      if (attacking && t) {
        const s = this.slotCenter(i), a = this.enemyAnchor(t);
        hv.gazeTo = [clamp((a.x - s.x) / 140, -1, 1), -0.9];
        hv.gazeHold = 0.6;
      } else if (this.state === 'drag' || this.state === 'resolve') {
        // watching the board (and the runes of their own element)
        const H = this.board.held;
        const s = this.slotCenter(i);
        hv.gazeTo = H ? [clamp((H.x - s.x) / 120, -1, 1), 0.9] : [hv.sp.gaze[0] * 0.3, 0.8];
      } else {
        hv.gazeHold -= dt;
        hv.glanceT -= dt;
        if (hv.glanceT <= 0) {
          hv.glanceT = 2.5 + Math.random() * 5;
          hv.gazeTo = Math.random() < 0.45 ? hv.sp.gaze.slice() : [Math.random() * 2 - 1, Math.random() * 1.2 - 0.6];
          // sometimes they look at a neighbour in the line
          if (Math.random() < 0.3 && this.heroViews.length > 1) { const j = i === 0 ? 1 : i - 1; hv.gazeTo = [j < i ? -1 : 1, 0.1]; }
        }
      }
      const k = Math.min(1, dt * 14);
      ex.gaze[0] += (hv.gazeTo[0] - ex.gaze[0]) * k;
      ex.gaze[1] += (hv.gazeTo[1] - ex.gaze[1]) * k;
      // feelings fade
      hv.wince = Math.max(hv.bound ? 0.35 : 0, hv.wince - dt * 1.4);
      hv.fierce = Math.max(0, hv.fierce - dt * 1.2);
      ex.wince = easeOutCubic(Math.min(1, hv.wince));
      ex.fierce = Math.min(1, hv.fierce) * (1 - ex.wince);
      if (this.cutscene && this.cutscene.hero === i) ex.fierce = 1;
    });
  }

  // ───────── enemies ─────────
  async loadFloorViews() {
    const B = this.battle;
    const n = B.enemies.length;
    const sizes = B.enemies.map((e) => e.tpl.size || (e.boss ? 1.3 : 1));
    const availW = this.colW - 10;
    const availH = this.groundY - this.zoneTop - this.topBarH;
    const boss = B.enemies.some((e) => e.boss);
    // every monster is set in its own medallion (~190 units across); a boss bursts far out of its own
    const estW = (e) => (e.boss ? 300 : 190), estH = (e) => (e.boss ? 250 : 196);
    let base = Math.min(availW / B.enemies.reduce((a, e, i) => a + sizes[i] * estW(e), 0), availH / Math.max(...B.enemies.map((e, i) => sizes[i] * estH(e))));
    base = Math.min(base, boss ? 1.9 : 1.05);
    this.enemyViews = B.enemies.map((e, i) => {
      const s = base * sizes[i];
      const bake = Math.min(3.2, s * this.dpr);
      const rig = monsterRig(e.tpl, Math.round(bake * 4) / 4);
      return {
        e, rig, s, x: 0, y: this.groundY, flash: 0, flinch: 0, lunge: 0, alpha: 0, intro: 0,
        hpShown: e.hp, hpTrail: e.hp, maxHp: e.maxHp, dying: false, gone: false, cracks: [], wardA: 0, wardShown: !!(e.ward || e.elemWard),
        element: e.element, phaseGlow: 0, enrage: 0, seed: rnd() * 100,
      };
    });
    // fit: medallions side by side; a boss's wings and coils may break its frame but not the screen
    const need = this.enemyViews.reduce((a, v) => a + this.medW(v) * v.s, 0);
    if (need > availW) for (const v of this.enemyViews) v.s *= availW / need;
    for (const v of this.enemyViews) {
      const fb = v.rig.fbounds || v.rig.bounds;
      if (!v.e.boss) continue;
      const fit = Math.min(2.2, (this.colW - 6) / fb.w, (this.groundY - this.zoneTop - this.topBarH * 0.6) / (v.rig.ground - fb.y));
      if (n === 1 && v.rig.frame && fit > v.s * 1.08) {
        // a lone boss is sized to fill the screen; bake it again at the true size so it stays sharp
        v.s = fit;
        v.rig = monsterRig(v.e.tpl, Math.round(Math.min(2.6, fit * this.dpr) * 4) / 4);
      } else v.s = Math.min(v.s, fit);
    }
    this.placeEnemies();
    // crack maps from a small snapshot of each monster
    for (const ev of this.enemyViews) {
      const ss = 1.2;
      const snap = rigSnapshot(ev.rig, ss, 0);
      const raw = makeCracks(snap.canvas, makeRng((ev.seed * 1000) | 0), ev.e.boss ? 14 : 9);
      const b = ev.rig.bounds;
      ev.cracks = raw.map((c) => ({ at: c.at, pts: c.pts.map(([px, py]) => [b.x + (px - 4) / ss, b.y + (py - 4) / ss]) }));
    }
  }

  placeEnemies() {
    const n = this.enemyViews.length;
    if (!n) return;
    const widths = this.enemyViews.map((v) => this.medW(v) * v.s);
    const total = widths.reduce((a, b) => a + b, 0);
    const gap = Math.max(0, (this.colW - 10 - total) / (n + 1));
    let x = this.colX + 5 + gap;
    this.enemyViews.forEach((v, i) => {
      v.x = x + widths[i] / 2;
      x += widths[i] + gap;
      v.y = this.groundY;
      if (v.e.boss && n === 1) {
        // centre the boss's whole silhouette (it may spread further one way than the other)
        const fb = v.rig.fbounds || v.rig.bounds;
        v.x = this.colX + this.colW / 2 - (fb.x + fb.w / 2 - 100) * v.s;
        v.x = clamp(v.x, this.colX + this.colW / 2 - 30, this.colX + this.colW / 2 + 30);
        v.y = this.groundY + 6;
      }
    });
  }

  // the width of a monster's window: its medallion (or the creature itself, for unframed rigs)
  medW(v) { const f = v.rig.frame; return f ? f.r * 2 + 26 : Math.min(v.rig.bounds.w, 320) * 0.92; }

  enemyAnchor(v) {
    // the creature's heart (core point) on screen
    const c = v.rig.core || [100, 120];
    return { x: v.x + (c[0] - 100) * v.s, y: v.y + (c[1] - v.rig.ground) * v.s };
  }
  enemyTop(v) { return v.y + (v.rig.bounds.y - v.rig.ground) * v.s; }

  // ───────── main flow ─────────
  async run() {
    await (document.fonts ? document.fonts.ready : Promise.resolve());
    this.state = 'loading';
    await this.nextFloor(true);
  }

  async nextFloor(first) {
    const B = this.battle;
    if (!first) {
      // advance: the light shifts as the party walks on
      this.state = 'advance';
      await this.tween(0.5, (k) => { this.fade = k; });
    } else this.fade = 1;
    const evs = B.startFloor();
    await this.loadFloorViews();
    const boss = this.enemyViews.some((v) => v.e.boss);
    const fin = this.enemyViews.some((v) => v.e.final);
    this.banner(B.floor + 1 === B.dungeon.floors.length && boss ? 'The Last Door' : `Floor ${B.floor + 1} of ${B.dungeon.floors.length}`, { size: 20, dur: 1.6, y: 0.45, sub: B.floor === 0 ? this.dungeon.name : null });
    await this.tween(0.45, (k) => { this.fade = 1 - k; });
    this.fade = 0;
    if (boss) await this.bossIntro(fin);
    else {
      await this.tween(0.55, (k) => { for (const v of this.enemyViews) { v.intro = k; v.alpha = k; } }, easeOutCubic);
    }
    for (const v of this.enemyViews) { v.intro = 1; v.alpha = 1; }
    // pre-emptive acts
    const pre = evs.filter((e) => e.t !== 'floor');
    if (pre.length) { await this.wait(0.2); await this.playEnemy(pre); }
    if (this.checkLose()) return;
    this.beginTurn();
  }

  async bossIntro(fin) {
    const v = this.enemyViews.find((x) => x.e.boss);
    this.audio.music(fin ? 'final_boss' : 'boss', { fade: 0.6 });
    this.audio.setIntensity(0.55);
    this.state = 'intro';
    await this.tween(0.6, (k) => { this.dark = k * 0.85; });
    this.audio.sfx('bell');
    await this.wait(0.35);
    for (const o of this.enemyViews) if (o !== v) o.alpha = 0;
    if (v.rig.frame) await this.bossWindow(v);
    // the boss rises out of the dark, white-hot, then cools into glass
    v.flash = 1;
    this.audio.sfx('roar', { size: fin ? 1.6 : 1.1 });
    this.shake.kick(fin ? 16 : 11);
    const a = this.enemyAnchor(v);
    glowPuff(this.P, a.x, a.y, v.rig.glow, 300 * v.s, 1.1, false, 1.5);
    for (let i = 0; i < 5; i++) this.P.add({ kind: 'ring', x: a.x, y: a.y, r0: 20, r1: 220 + i * 60, color: rgba(v.rig.glow, 0.6), width: 6, life: 0.7 + i * 0.15, add: true });
    if (v.rig.frame) {
      // it bursts out of its window: glass flies from the broken rim, the body slams forward then settles
      this.windowShards(v);
      v.bodyA = 1;
      await this.tween(1.1, (k) => { v.intro = k; v.lunge = 1 - k; v.flash = 1 - k * 0.9; this.dark = 0.85 - k * 0.45; }, easeOutCubic);
      v.lunge = 0;
    } else await this.tween(1.1, (k) => { v.intro = k; v.alpha = Math.min(1, k * 1.6); v.flash = 1 - k * 0.9; this.dark = 0.85 - k * 0.45; }, easeOutCubic);
    this.banner(v.e.name, { size: 32, font: 'UnifrakturMaguntia', weight: 400, dur: 2.6, y: 0.3, sub: v.e.tpl.title || '', red: true });
    await this.wait(1.4);
    for (const o of this.enemyViews) if (o !== v) await this.tween(0.25, (k) => { o.alpha = k; o.intro = k; });
    await this.tween(0.6, (k) => { this.dark = 0.4 * (1 - k) + 0.15 * k; });
  }

  // boss intro, part one: an empty medallion glows out of the dark, its rim already cracking
  async bossWindow(v) {
    v.alpha = 1; v.intro = 1; v.bodyA = 0; v.frameA = 0;
    await this.tween(0.7, (k) => { v.frameA = k; }, easeOutCubic);
    for (let i = 0; i < 3; i++) { v.shakeX = (i % 2 ? -1 : 1) * 4; this.shake.kick(3); await this.wait(0.12); }
    v.shakeX = 0;
  }
  windowShards(v) {
    const f = v.rig.frame;
    const cx = v.x + (f.cx - 100) * v.s, cy = v.y + (f.cy - v.rig.ground) * v.s;
    for (const [a0, a1] of f.gaps || []) {
      const am = (a0 + a1) / 2, px = cx + Math.cos(am) * f.r * v.s, py = cy + Math.sin(am) * f.r * v.s;
      shards(this.P, px, py, v.element, 40, { n: 6, speed: 420 });
      burst(this.P, px, py, v.rig.glow, { n: 10, speed: 360, size: 3 });
    }
  }

  beginTurn() {
    this.state = 'idle';
    this.speed = 1;
    this.combo = 0;
    if (this.battle.ensurePlayable().length) this.reconcileBoard(); // never deal an unplayable hand
    this.maybeTutorial();
    this.coach.turnStart();
  }

  // ───────── input ─────────
  bindInput() {
    const c = this.canvas;
    const pos = (e) => ({ x: e.clientX, y: e.clientY });
    c.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const p = pos(e);
      if (this.state === 'resolve' || this.state === 'attack' || this.state === 'enemy') { this.speed = 2.2; return; }
      if (this.state !== 'idle') return;
      if (this.skillCard) { this.closeCard(); }
      // pause button
      if (p.y < this.safeTop + this.topBarH && p.x < this.colX + 56) { this.openPause(); return; }
      if (this.board.pick(p.x, p.y)) {
        try { c.setPointerCapture(e.pointerId); } catch (err) {}
        this.dragPointer = e.pointerId;
        this.state = 'drag';
        this.timer = { left: this.battle.moveTime(), total: this.battle.moveTime(), running: false };
        this.audio.sfx('pick');
        this.app.haptic(8);
        this.hideHint();
        this.coach.dragStart();
        return;
      }
      // hero portraits
      const hi = this.heroAt(p.x, p.y);
      if (hi >= 0) { this.openCard(hi); return; }
      // enemies: tap to target
      for (const v of this.enemyViews) {
        if (v.e.dead) continue;
        const w = Math.min(this.medW(v), 230) * v.s / 2, top = this.enemyTop(v);
        if (Math.abs(p.x - v.x) < w && p.y > top && p.y < v.y + 30) {
          this.battle.target = this.battle.target === v.e.idx ? -1 : v.e.idx;
          this.audio.sfx('click');
          return;
        }
      }
    });
    const move = (e) => {
      if (this.state !== 'drag' || e.pointerId !== this.dragPointer) return;
      e.preventDefault();
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : [e];
      for (const ce of (list.length ? list : [e])) this.board.move(ce.clientX, ce.clientY, (from, to, n) => this.onSwap(from, to, n));
    };
    c.addEventListener('pointermove', move);
    const up = (e) => {
      if (this.state === 'drag' && e.pointerId === this.dragPointer) this.endDrag();
    };
    c.addEventListener('pointerup', up);
    c.addEventListener('pointercancel', up);
    c.addEventListener('lostpointercapture', up);
  }

  onSwap(from, to, n) {
    if (!this.timer.running) this.timer.running = true;
    this.audio.sfx('swap', { n, row: rowOf(to) });
    this.app.haptic(4);
  }

  endDrag() {
    if (this.state !== 'drag') return;
    const H = this.board.drop();
    this.timer = null;
    this.dragPointer = null;
    this.audio.sfx('drop');
    if (!H || H.swaps === 0) { this.state = 'idle'; return; }
    this.battle.board.set(this.board.boardKinds());
    this.resolveTurn();
  }

  heroAt(x, y) {
    if (y < this.partyY - 4 || y > this.hpY + this.hpH) return -1;
    const i = Math.floor((x - this.partyX) / this.slotW);
    return i >= 0 && i < this.battle.heroes.length ? i : -1;
  }

  // ───────── the turn ─────────
  async resolveTurn() {
    this.state = 'resolve';
    const B = this.battle;
    const bd = B.board;
    const all = [];
    let combo = 0;
    await this.wait(0.12);
    for (let wave = 0; wave < 30; wave++) {
      const groups = findMatches(bd);
      if (!groups.length) break;
      for (const g of groups) {
        if (g.kind !== BLIGHT) combo++;
        await this.clearGroup(g, combo);
        all.push(g);
        await this.wait(Math.max(0.1, 0.24 - combo * 0.012));
      }
      for (const g of groups) for (const i of g.cells) { bd[i] = EMPTY; this.board.tokens[i] = null; }
      await this.wait(0.08);
      const grav = applyGravity(bd, B.rng, B.skyWeights()(bd), true);
      const T = this.board.tokens.slice();
      const next = T.slice();
      for (const m of grav.moves) next[m.from] = null;
      for (const m of grav.moves) { const tk = T[m.from]; next[m.to] = tk; if (tk) { tk.state = 'fall'; tk.vy = 0; } }
      this.board.tokens = next;
      for (const s of grav.spawns) {
        const tok = this.board.makeToken(s.kind, s.to, s.drop * this.board.cell + this.board.cell * 0.4);
        tok.state = 'fall'; tok.vy = 0;
        this.board.tokens[s.to] = tok;
      }
      await this.until(() => !this.board.falling(), 2);
      await this.wait(0.06);
    }
    this.combo = combo;
    this.coach.turnEnd(combo);
    this.stats.maxCombo = Math.max(this.stats.maxCombo, combo);
    if (combo >= 7) await this.erupt(combo);
    else if (combo >= 4) { const w = COMBO_WORDS.find(([n]) => combo >= n); if (w) this.banner(w[1], { size: 26, dur: 1.1, y: 0.5, font: 'Cinzel Decorative' }); }
    if (!all.length) { this.state = 'idle'; return; }
    // the strike
    this.state = 'attack';
    const evs = B.playerAttack(all);
    await this.playAttack(evs);
    for (const hv of this.heroViews) hv.charge = 0;
    this.audio.setIntensity(this.enemyViews.some((v) => v.e.boss) ? 0.55 : 0.25);
    if (B.over === 'win') return this.victory();
    if (B.aliveEnemies().length === 0) { await this.wait(0.5); return this.nextFloor(false); }
    // the foe answers
    this.state = 'enemy';
    await this.wait(0.25);
    const eev = B.enemyPhase();
    await this.playEnemy(eev);
    this.reconcileBoard();
    if (this.checkLose()) return;
    this.beginTurn();
  }

  async clearGroup(g, combo) {
    const info = RUNE_INFO[g.kind];
    const col = info.glass.glow;
    const toks = g.cells.map((i) => this.board.tokens[i]).filter(Boolean);
    let cx = 0, cy = 0;
    for (const i of g.cells) { const c = this.board.center(i); cx += c.x; cy += c.y; }
    cx /= g.cells.length; cy /= g.cells.length;
    // 1) crack and glow
    this.audio.sfx('match', { combo: g.kind === BLIGHT ? 1 : combo, kind: g.kind });
    this.app.haptic(g.kind === BLIGHT ? 6 : 12);
    await this.tween(0.13, (k) => { for (const t of toks) { t.crack = k; t.glow = k * 1.2; t.scale = 1 + k * 0.08; } });
    // 2) shatter
    const cell = this.board.cell;
    for (const t of toks) {
      shards(this.P, t.x, t.y, g.kind, cell, { n: 5, speed: 260 + combo * 12, top: true });
      glowPuff(this.P, t.x, t.y, col, cell * 1.8, 0.4, true, 0.8);
      t.alpha = 0; t.state = 'dying';
    }
    burst(this.P, cx, cy, col, { n: 10 + combo * 2, speed: 300 + combo * 20, top: true, size: 2.5 });
    this.P.add({ kind: 'ring', x: cx, y: cy, r0: cell * 0.3, r1: cell * (1.2 + g.count * 0.15), color: rgba(col, 0.8), width: 5, life: 0.4, add: true }, true);
    if (g.count >= 5) this.shake.kick(3 + g.count * 0.4);
    if (combo >= 5 && g.kind !== BLIGHT) this.P.add({ kind: 'beam', x: cx, y0: cy, y1: -20, w: cell * 0.5, color: col, life: 0.55, add: true });
    if (g.kind !== BLIGHT) {
      this.comboPop = 1;
      this.combo = combo;
      this.P.add({ kind: 'text', img: textSprite(`${combo} Combo`, { size: 16 + Math.min(combo, 12) * 0.9, font: 'Cinzel', weight: 900, fill: combo >= 7 ? ['#ffffff', '#fff0a0', '#ff9a2a'] : GOLD, glow: combo >= 5 ? rgba(col, 0.8) : null, dpr: this.dpr }), dpr: this.dpr, x: cx, y: cy, vy: -70, life: 0.6 }, true);
      this.audio.setIntensity(Math.min(1, 0.3 + combo * 0.08));
    }
    // 3) power flows to the heroes of that element (or to the party's life for Grace)
    if (g.kind === GRACE) {
      const tx = this.partyX + this.slotW * 2.5, ty = this.hpY + this.hpH / 2;
      for (let k = 0; k < Math.min(6, g.count); k++) this.mote(cx, cy, tx + (rnd() - 0.5) * this.slotW * 3, ty, col, 0.45 + rnd() * 0.15);
    } else if (g.kind !== BLIGHT) {
      this.battle.heroes.forEach((h, hi) => {
        if (h.element !== g.kind || h.bound > 0) return;
        const hv = this.heroViews[hi];
        const s = this.slotCenter(hi);
        for (let k = 0; k < 3; k++) this.mote(cx, cy, s.x, s.y, col, 0.4 + k * 0.06, () => { hv.charge += 1 / 3; hv.fire = 0.6; });
      });
    } else {
      for (let k = 0; k < 8; k++) this.P.add({ kind: 'smoke', x: cx + (rnd() - 0.5) * cell, y: cy + (rnd() - 0.5) * cell, vy: -30, color: 'rgba(40,20,50,0.35)', size: cell * 0.25, life: 0.8 }, true);
    }
  }

  mote(x0, y0, x1, y1, color, dur, onArrive) {
    this.P.add({ kind: 'mote', img: glowSprite(color, 64), x: x0, y: y0, x0, y0, home: { x: x1, y: y1 }, bend: [(rnd() - 0.5) * 160, -60 - rnd() * 80], size: 9, life: dur, add: true, trail: true, color: rgba(color, 0.6), ease: easeInOut, onArrive }, true);
  }

  slotCenter(i) { return { x: this.partyX + this.slotW * (i + 0.5), y: this.partyY + this.partyH / 2 }; }

  async erupt(combo) {
    // the whole board erupts: every rune leaps, pillars of light rise from every column
    this.audio.sfx('erupt', { n: combo });
    this.app.haptic(40);
    this.shake.kick(8 + Math.min(10, combo - 7) * 1.2);
    this.flash = { a: 0.45, color: '#fff4d0' };
    const bv = this.board;
    for (const t of bv.tokens) if (t) { t.state = 'fall'; t.vy = -(500 + rnd() * 500) * (bv.cell / 64); t.flash = 1; }
    for (let c = 0; c < COLS; c++) {
      const kind = bv.tokens[(ROWS - 1) * COLS + c]?.kind ?? 3;
      const col = RUNE_INFO[kind].glass.glow;
      const x = bv.x + (c + 0.5) * bv.cell;
      this.P.add({ kind: 'beam', x, y0: bv.y + bv.h, y1: -40, w: bv.cell * 0.55, color: col, life: 0.9 + c * 0.05, add: true });
      burst(this.P, x, bv.y + bv.h * 0.5, col, { n: 14, speed: 520, size: 3, g: 200, top: true });
    }
    const cx = bv.x + bv.w / 2, cy = bv.y + bv.h / 2;
    for (let i = 0; i < 3; i++) this.P.add({ kind: 'ring', x: cx, y: cy, r0: 10, r1: bv.w * (0.6 + i * 0.3), color: 'rgba(255,240,190,0.8)', width: 8, life: 0.6 + i * 0.15, add: true }, true);
    const w = COMBO_WORDS.find(([n]) => combo >= n);
    this.banner(w ? w[1] : 'Glorious!', { size: 34 + Math.min(10, combo - 7) * 1.5, dur: 1.5, y: 0.5, font: 'Cinzel Decorative', rays: true });
    await this.wait(0.35);
    await this.until(() => !bv.falling(), 1.5);
  }

  // Player attack events → projectiles, hit after hit.
  async playAttack(evs) {
    const hits = evs.filter((e) => e.t === 'hit');
    const stagger = clamp(1.1 / Math.max(1, hits.length), 0.045, 0.12);
    let pending = 0;
    for (let k = 0; k < evs.length; k++) {
      const e = evs[k];
      if (e.t === 'hit') {
        const phase = evs[k + 1] && evs[k + 1].t === 'kill' ? evs[k + 2] : evs[k + 1];
        pending++;
        this.fireHit(e, phase && phase.t === 'phase' && phase.enemy === e.enemy ? phase : null, () => pending--);
        await this.wait(stagger);
      } else if (e.t === 'heal') {
        await this.healFx(e.amount);
      } else if (e.t === 'unbound') {
        this.heroViews[e.hero].bound = 0;
        this.audio.sfx('click');
      } else if (e.t === 'wardEnd') {
        this.wardBreak(e.enemy, e.broken);
      }
    }
    await this.until(() => pending <= 0, 4);
    await this.until(() => !this.enemyViews.some((v) => v.dying && !v.gone), 3);
    await this.wait(0.2);
  }

  fireHit(e, phaseEv, done) {
    const v = this.enemyViews[e.enemy];
    const s = this.slotCenter(e.hero);
    const a = this.enemyAnchor(v);
    const col = RUNE_INFO[e.kind].glass.glow;
    const hv = this.heroViews[e.hero];
    hv.fire = 1;
    hv.fierce = Math.max(hv.fierce, e.skill ? 1.4 : 0.9);
    hv.charge = Math.max(0, hv.charge - 0.25);
    const tx = a.x + (rnd() - 0.5) * 40 * v.s, ty = a.y + (rnd() - 0.5) * 40 * v.s;
    this.audio.sfx('attack', { kind: e.kind });
    this.projectiles.push({
      x0: s.x, y0: s.y - 10, x1: tx, y1: ty, cx: (s.x + tx) / 2 + (rnd() - 0.5) * 140, cy: Math.min(s.y, ty) - 40 - rnd() * 60,
      x: s.x, y: s.y, t: 0, dur: e.skill ? 0.45 : 0.32, color: col, kind: e.kind, size: e.skill ? 34 : e.aoe ? 26 : 18,
      onHit: () => { this.impact(v, e, tx, ty); if (phaseEv) this.phaseShift(v, phaseEv); done(); },
    });
  }

  impact(v, e, x, y) {
    const col = RUNE_INFO[e.kind].glass.glow;
    if (e.blocked) {
      // the ward turns the blow
      this.audio.sfx('ward');
      v.wardShown = true;
      this.P.add({ kind: 'ring', x, y, r0: 10, r1: 70, color: 'rgba(220,230,255,0.9)', width: 4, life: 0.35, add: true });
      this.floatText(e.blocked === 'immune' ? 'Immune' : 'Warded', x, y - 20, { size: 15, fill: ['#ffffff', '#c8d4ff', '#6070a0'] });
      return;
    }
    const big = e.dmg > v.maxHp * 0.12 || e.skill;
    v.flash = 1;
    v.flinch = 1;
    v.hpShown = Math.max(0, v.hpShown - e.dmg);
    this.audio.sfx('hit', { kind: e.kind, big, crit: e.mult > 1 });
    this.shake.kick(big ? 5 : 1.8);
    glowPuff(this.P, x, y, col, big ? 200 : 110, 0.3, false, 0.8);
    burst(this.P, x, y, col, { n: big ? 18 : 9, speed: big ? 460 : 300, size: big ? 3.5 : 2.5 });
    shards(this.P, x, y, e.kind, 40, { n: big ? 7 : 3, speed: 300 });
    if (e.kind === GLOAM || e.kind === 3) this.P.add({ kind: 'ring', x, y, r0: 6, r1: big ? 90 : 50, color: rgba(col, 0.8), width: 4, life: 0.3, add: true });
    const weak = e.mult > 1, resist = e.mult < 1;
    const sz = clamp(14 + Math.log10(Math.max(10, e.dmg)) * 3.4, 15, 34) * (e.skill ? 1.25 : 1);
    this.floatText(fmt(e.dmg) + (weak ? '!' : ''), x + (rnd() - 0.5) * 30, y - 10 - rnd() * 30, {
      size: sz,
      fill: weak ? ['#ffffff', '#ffe46a', '#ff7a1a'] : resist ? ['#e8eef8', '#9aa8c0', '#4a5670'] : ['#ffffff', '#f4ead0', '#b89a60'],
      glow: weak ? rgba(col, 0.9) : null,
    });
    if (e.killed || (v.hpShown <= 0 && v.e.dead)) this.kill(v);
  }

  floatText(str, x, y, o = {}) {
    const img = textSprite(str, { size: o.size || 18, font: o.font || 'Cinzel', weight: o.weight || 900, fill: o.fill || GOLD, glow: o.glow || null, dpr: this.dpr });
    this.P.add({ kind: 'text', img, dpr: this.dpr, x, y, vy: o.vy ?? -55, drag: 0.04, life: o.life || 1.0 }, true);
  }

  kill(v) {
    if (v.dying) return;
    v.dying = true;
    const boss = v.e.boss;
    this.audio.sfx(boss ? 'bossDie' : 'monsterDie');
    this.app.haptic(boss ? 60 : 20);
    const go = () => {
      const snapScale = v.s * this.dpr;
      const snap = rigSnapshot(v.rig, snapScale, this.time);
      const pieces = shatterCanvas(snap.canvas, boss ? 46 : 22);
      const b = v.rig.bounds;
      const ox = v.x + (b.x - 100) * v.s - 4 / this.dpr, oy = v.y + (b.y - v.rig.ground) * v.s - 4 / this.dpr;
      const a = this.enemyAnchor(v);
      for (const p of pieces) {
        const px = ox + p.cx / this.dpr, py = oy + p.cy / this.dpr;
        const ang = Math.atan2(py - a.y, px - a.x);
        const sp = (boss ? 260 : 200) * (0.5 + rnd());
        this.P.add({ kind: 'piece', img: p.canvas, x: px, y: py, size: p.w / this.dpr, aspect: p.h / p.w, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 160, g: 700, rot: 0, vr: (rnd() - 0.5) * 7, life: boss ? 1.8 : 1.1, noFade: true });
      }
      glowPuff(this.P, a.x, a.y, v.rig.glow, 260 * v.s, 0.6, false, 1.2);
      burst(this.P, a.x, a.y, v.rig.glow, { n: boss ? 60 : 24, speed: boss ? 700 : 420, size: 3.5 });
      this.P.add({ kind: 'ring', x: a.x, y: a.y, r0: 10, r1: 260 * v.s, color: rgba(v.rig.glow, 0.8), width: 8, life: 0.6, add: true });
      v.gone = true;
      if (v.rig.frame) { v.frameA = 1; this.tween(boss ? 1.6 : 0.9, (k) => { v.frameA = 1 - k; }, easeInCubic); }
      if (boss) { this.flash = { a: 0.8, color: '#ffffff' }; this.shake.kick(18); }
      else this.shake.kick(5);
    };
    if (boss) {
      // a boss shudders, cracks spreading, then bursts
      this.tween(1.1, (k) => { v.flash = 0.3 + 0.7 * Math.abs(Math.sin(k * 20)); v.shakeX = (rnd() - 0.5) * 10 * k; }).then(go);
      this.speed = 1;
    } else this.wait(0.12).then(go);
  }

  async phaseShift(v, ev) {
    const col = ELEMENTS[ev.element].glass.glow;
    v.element = ev.element;
    this.flash = { a: 0.6, color: col };
    this.shake.kick(10);
    this.audio.sfx('roar', { size: 1.4 });
    const a = this.enemyAnchor(v);
    for (let i = 0; i < 3; i++) this.P.add({ kind: 'ring', x: a.x, y: a.y, r0: 20, r1: 300 + i * 50, color: rgba(col, 0.7), width: 7, life: 0.8 + i * 0.1, add: true });
    v.phaseGlow = 1;
    this.banner(ev.name || `${ELEMENTS[ev.element].name} Ascendant`, { size: 24, font: 'UnifrakturMaguntia', weight: 400, dur: 2, y: 0.3, red: true, sub: `${v.e.name} turns to ${ELEMENTS[ev.element].name}` });
  }

  wardBreak(i, broken) {
    const v = this.enemyViews[i];
    if (!v) return;
    v.wardShown = false;
    if (broken) {
      const a = this.enemyAnchor(v);
      burst(this.P, a.x, a.y, '#dfe8ff', { n: 30, speed: 400 });
      this.audio.sfx('hit', { kind: 3, big: true });
    }
  }

  async healFx(amount) {
    if (amount <= 0) return;
    this.audio.sfx('heal');
    const y = this.hpY + this.hpH / 2;
    for (let i = 0; i < 16; i++) this.P.add({ kind: 'glow', img: glowSprite('#ff9ad0', 64), x: this.partyX + rnd() * this.slotW * 5, y: y + (rnd() - 0.5) * 10, vy: -40 - rnd() * 60, size: 14 + rnd() * 14, life: 0.8, add: true }, true);
    this.hpShown = Math.min(this.battle.maxHp, this.hpShown + amount);
    this.floatText('+' + fmt(amount), this.W / 2, y - 14, { size: 18, fill: ['#ffffff', '#ffc8e6', '#d0408a'] });
    await this.wait(0.25);
  }

  // Enemy events: banners, lunges, blows.
  async playEnemy(evs) {
    for (const e of evs) {
      const v = this.enemyViews[e.enemy];
      switch (e.t) {
        case 'preempt': break;
        case 'enemyAction': {
          if (!v) break;
          this.actionBanner(v, e.name || '');
          if (e.kind === 'attack' || e.kind === 'gravity') { await this.wait(0.3); break; }
          await this.wait(0.35);
          await this.enemySpecial(v, e);
          break;
        }
        case 'enemyHit':
          await this.enemyBlow(v, e);
          break;
        case 'heal':
          await this.healFx(e.amount);
          break;
        case 'shieldEnd': break;
        case 'steadfast': this.banner('Steadfast!', { size: 26, dur: 1.4, y: 0.42, sub: 'Your company will not fall to a single blow.' }); await this.wait(0.5); break;
        case 'defeat': break;
      }
    }
    await this.wait(0.2);
  }

  async enemyBlow(v, e) {
    this.audio.sfx('enemyAttack', { heavy: e.heavy });
    // draw back (coil, rear) before striking out of the window
    if (v.rig.frame && !e.hitIdx) await this.tween(e.heavy ? 0.32 : 0.22, (k) => { v.lunge = -k; }, easeOutCubic);
    const l0 = v.lunge;
    await this.tween(e.hits > 1 ? 0.12 : 0.18, (k) => { v.lunge = l0 + (1 - l0) * k; }, easeInCubic);
    this.shake.kick(e.heavy ? 14 : 8);
    this.hurt = Math.min(1, this.hurt + (e.heavy ? 0.9 : 0.6));
    this.audio.sfx('hurt');
    this.app.haptic(e.heavy ? 50 : 25);
    this.hpShown = Math.max(0, this.hpShown - e.dmg);
    for (const hv of this.heroViews) { hv.shake = 1; hv.wince = Math.min(1.3, hv.wince + (e.heavy ? 1.2 : 0.9)); hv.blinkT = -1; }
    // claw-rake of light across the party
    const y = this.partyY + this.partyH * 0.5;
    for (let k = 0; k < 3; k++) {
      const x = this.W * (0.3 + k * 0.2) + (rnd() - 0.5) * 30;
      this.P.add({ kind: 'slash', x: x + 50, y: y - 50, dx: -100, dy: 100, color: k === 1 ? '#ffffff' : '#ff6a4a', width: 7, life: 0.35, add: true }, true);
    }
    burst(this.P, this.W / 2, y, '#ff5030', { n: 14, speed: 380, top: true });
    this.floatText('−' + fmt(e.dmg), this.W / 2 + (rnd() - 0.5) * 60, this.hpY - 6, { size: e.heavy ? 24 : 19, fill: ['#ffffff', '#ff9a8a', '#b01010'] });
    await this.tween(e.hits > 1 ? 0.14 : 0.3, (k) => { v.lunge = 1 - k; }, easeOutCubic);
    v.lunge = 0;
    await this.wait(e.hits > 1 ? 0.04 : 0.15);
  }

  async enemySpecial(v, e) {
    const a = this.enemyAnchor(v);
    const col = ELEMENTS[v.element].glass.glow;
    v.flash = 0.6;
    switch (e.kind) {
      case 'bind':
        this.audio.sfx('bind');
        for (const i of e.heroes) {
          const s = this.slotCenter(i);
          this.mote(a.x, a.y, s.x, s.y, '#c0c0d0', 0.4, () => { this.heroViews[i].bound = 1; this.heroViews[i].shake = 1; this.heroViews[i].wince = 1.2; });
        }
        await this.wait(0.5);
        break;
      case 'blight':
      case 'convert': {
        this.audio.sfx(e.kind === 'blight' ? 'blight' : 'skill', { kind: v.element });
        const to = e.kind === 'blight' ? BLIGHT : e.to;
        const colT = RUNE_INFO[to].glass.glow;
        for (const i of e.cells) {
          const c = this.board.center(i);
          this.mote(a.x, a.y, c.x, c.y, colT, 0.35 + rnd() * 0.2, () => {
            const t = this.board.tokens[i];
            if (t) { t.kind = to; t.flash = 1; t.wob = 1; }
            glowPuff(this.P, c.x, c.y, colT, this.board.cell * 1.5, 0.3, true);
            if (to === BLIGHT) for (let k = 0; k < 3; k++) this.P.add({ kind: 'smoke', x: c.x, y: c.y, vy: -30, vx: (rnd() - 0.5) * 30, color: 'rgba(50,20,60,0.4)', size: this.board.cell * 0.2, life: 0.7 }, true);
          });
        }
        await this.wait(0.65);
        break;
      }
      case 'ward': case 'elemWard':
        this.audio.sfx('ward');
        v.wardShown = true;
        this.P.add({ kind: 'ring', x: a.x, y: a.y, r0: 150 * v.s, r1: 40, color: 'rgba(220,230,255,0.8)', width: 5, life: 0.5, add: true });
        await this.wait(0.45);
        break;
      case 'haste':
        this.audio.sfx('timerTick');
        this.floatText(`Time −${e.secs}s`, this.W / 2, this.hpY - 10, { size: 18, fill: ['#ffffff', '#ffb0a0', '#a02020'] });
        await this.wait(0.4);
        break;
      case 'veil':
        this.audio.sfx('blight');
        for (let k = 0; k < 20; k++) this.P.add({ kind: 'smoke', x: this.board.x + rnd() * this.board.w, y: this.board.y + rnd() * this.board.h, vy: -10, color: 'rgba(70,50,110,0.35)', size: this.board.cell * 0.4, life: 1.0 }, true);
        await this.wait(0.5);
        break;
      case 'enrage':
        this.audio.sfx('roar', { size: 0.9 });
        v.enrage = 1;
        this.shake.kick(6);
        glowPuff(this.P, a.x, a.y, '#ff3020', 300 * v.s, 0.6);
        await this.wait(0.5);
        break;
      case 'heal':
        this.audio.sfx('heal');
        v.hpShown = Math.min(v.maxHp, v.hpShown + e.amount);
        for (let k = 0; k < 14; k++) this.P.add({ kind: 'glow', img: glowSprite('#c9ff7a', 64), x: a.x + (rnd() - 0.5) * 120 * v.s, y: a.y + (rnd() - 0.5) * 80 * v.s, vy: -50, size: 18, life: 0.8, add: true });
        await this.wait(0.45);
        break;
      default:
        await this.wait(0.3);
    }
  }

  reconcileBoard() {
    const bd = this.battle.board;
    for (let i = 0; i < N; i++) {
      const t = this.board.tokens[i];
      if (!t || t.kind !== bd[i]) {
        if (t) { t.kind = bd[i]; t.flash = 1; } else this.board.tokens[i] = this.board.makeToken(bd[i], i);
      }
    }
    this.battle.heroes.forEach((h, i) => { this.heroViews[i].bound = h.bound > 0 ? 1 : 0; });
    this.hpShown = this.battle.hpNow;
    for (const v of this.enemyViews) if (!v.dying) v.hpShown = v.e.hp;
  }

  // ───────── actives ─────────
  openCard(i) {
    const h = this.battle.heroes[i];
    const def = h.def;
    const ready = this.battle.canUseActive(i);
    this.audio.sfx('click');
    const L = i === 0 ? (h.evolved ? def.evoLeader : def.leader) : null;
    const el = ELEMENTS[h.element];
    const card = document.createElement('div');
    card.className = 'bt-card';
    card.style.setProperty('--el', el.glass.base);
    card.style.setProperty('--glow', el.glass.glow);
    card.innerHTML = `<div class="bt-card-name">${h.evolved ? def.evoName : def.name}</div>
      <div class="bt-card-sk"><span class="bt-card-k">${h.active.name}</span><span class="bt-card-cd">${h.bound ? 'Bound' : ready ? 'Ready' : `${h.cdLeft} turn${h.cdLeft === 1 ? '' : 's'}`}</span></div>
      <div class="bt-card-d">${h.active.desc}</div>
      ${L ? `<div class="bt-card-l"><span class="bt-card-k">Leader · ${L.name}</span><div class="bt-card-d">${L.desc}</div></div>` : ''}
      <div class="bt-card-btns">${ready ? '<button class="bt-btn bt-unleash">Unleash</button>' : ''}<button class="bt-btn bt-close">Close</button></div>`;
    const sx = this.slotCenter(i).x;
    card.style.left = clamp(sx - 140, 8, this.W - 288) + 'px';
    card.style.bottom = this.H - this.partyY + 10 + 'px';
    this.overlay.appendChild(card);
    this.skillCard = card;
    card.querySelector('.bt-close').onclick = () => { this.audio.sfx('click'); this.closeCard(); };
    const u = card.querySelector('.bt-unleash');
    if (u) u.onclick = () => { this.closeCard(); this.unleash(i); };
  }
  closeCard() { if (this.skillCard) { this.skillCard.remove(); this.skillCard = null; } }

  async unleash(i) {
    if (this.state !== 'idle' || !this.battle.canUseActive(i)) return;
    this.state = 'skill';
    this.hideHint();
    const h = this.battle.heroes[i];
    const evs = this.battle.useActive(i);
    this.audio.sfx('skill', { kind: h.element });
    this.audio.duck(0.4, 1.2);
    this.app.haptic(30);
    // cutscene: the hero's window swings in, rays of their element behind
    const el = ELEMENTS[h.element];
    const ph = Math.min(this.H * 0.55, 420);
    const img = portrait(h.def, h.evolved, Math.round((ph / 1.35) * this.dpr), 'fierce');
    this.heroViews[i].fierce = 2;
    this.cutscene = { img, hero: i, t: 0, name: h.active.name, color: el.glass.glow, base: el.glass.base, h: ph };
    await this.tween(1.25, (k) => { this.cutscene.t = k; });
    this.cutscene = null;
    for (const e of evs) {
      switch (e.t) {
        case 'convert': await this.convertFx(e, h); break;
        case 'hit': {
          let done = false;
          this.fireHit(e, null, () => { done = true; });
          await this.until(() => done, 2);
          break;
        }
        case 'phase': { const v = this.enemyViews[e.enemy]; this.phaseShift(v, e); await this.wait(0.6); break; }
        case 'heal': await this.healFx(e.amount); break;
        case 'unbound': this.heroViews[e.hero].bound = 0; break;
        case 'buff': await this.buffFx(e, h); break;
        case 'delay':
          this.audio.sfx('bell');
          for (const v of this.enemyViews) if (!v.e.dead) { const a = this.enemyAnchor(v); this.floatText(`Delayed ${e.turns}`, a.x, a.y - 30, { size: 16, fill: ['#ffffff', '#d8c8ff', '#6040a0'] }); v.flash = 0.5; }
          await this.wait(0.5);
          break;
        case 'wardEnd': this.wardBreak(e.enemy, e.broken); await this.wait(0.2); break;
      }
    }
    await this.until(() => !this.enemyViews.some((v) => v.dying && !v.gone), 3);
    this.reconcileBoard();
    if (this.battle.over === 'win') return this.victory();
    if (this.battle.aliveEnemies().length === 0) { await this.wait(0.5); return this.nextFloor(false); }
    this.state = 'idle';
  }

  async convertFx(e, h) {
    const bv = this.board;
    const cells = e.cells.slice().sort((a, b) => colOf(a) - colOf(b) || rowOf(a) - rowOf(b));
    const kinds = this.battle.board;
    for (const i of cells) {
      const t = bv.tokens[i];
      const delay = colOf(i) * 0.05 + rowOf(i) * 0.015;
      this.wait(delay).then(() => {
        if (!t) return;
        const to = kinds[i];
        const c = bv.center(i);
        this.tween(0.22, (k) => {
          t.scale = Math.abs(Math.cos(k * Math.PI));
          if (k >= 0.5 && t.kind !== to) { t.kind = to; t.flash = 1; }
        }).then(() => { t.scale = 1; });
        glowPuff(this.P, c.x, c.y, RUNE_INFO[to].glass.glow, bv.cell * 1.6, 0.35, true);
      });
    }
    this.audio.sfx('reveal');
    await this.wait(0.45 + COLS * 0.05);
  }

  async buffFx(e, h) {
    const col = ELEMENTS[h.element].glass.glow;
    if (e.kind === 'shield') {
      this.audio.sfx('ward');
      this.P.add({ kind: 'ring', x: this.W / 2, y: this.partyY + this.partyH / 2, r0: 20, r1: this.W * 0.6, color: 'rgba(255,230,150,0.9)', width: 8, life: 0.7, add: true }, true);
      this.floatText(`Shielded ${Math.round(e.pct * 100)}%`, this.W / 2, this.partyY - 10, { size: 18 });
    } else if (e.kind === 'time') {
      this.audio.sfx('bell');
      this.floatText(`+${e.secs}s to move`, this.W / 2, this.partyY - 10, { size: 18 });
    } else if (e.kind === 'boost') {
      this.audio.sfx('levelup');
      this.battle.heroes.forEach((x, i) => { if (e.elems === 'all' || e.elems.includes(x.element)) { const s = this.slotCenter(i); glowPuff(this.P, s.x, s.y, ELEMENTS[x.element].glass.glow, this.slotW * 2, 0.6, true); this.heroViews[i].fire = 1; } });
      this.floatText(`ATK ×${e.mult}`, this.W / 2, this.partyY - 10, { size: 20 });
    }
    await this.wait(0.55);
  }

  // ───────── win / lose ─────────
  checkLose() {
    if (this.battle.over !== 'lose') return false;
    this.defeat();
    return true;
  }

  async victory() {
    this.state = 'victory';
    await this.until(() => !this.enemyViews.some((v) => v.dying && !v.gone), 3);
    await this.wait(0.6);
    this.audio.music('victory', { fade: 0.3 });
    this.banner('Victory', { size: 52, font: 'Cinzel Decorative', dur: 99, y: 0.45, rays: true, sub: this.dungeon.name });
    for (let i = 0; i < 40; i++) this.wait(i * 0.04).then(() => burst(this.P, rnd() * this.W, rnd() * this.zoneBottom, ELEMENTS[i % 5].glass.glow, { n: 8, speed: 260 }));
    await this.wait(2.8);
    this.finish({ win: true });
  }

  async defeat() {
    this.state = 'defeat';
    this.audio.sfx('timerEnd');
    this.audio.setIntensity(0.1);
    await this.tween(0.8, (k) => { this.dark = Math.max(this.dark, k * 0.6); });
    const cost = 5;
    const can = (this.app.save.items.sigil || 0) >= cost;
    const box = document.createElement('div');
    box.className = 'bt-dialog';
    const tips = defeatAdvice(this.battle).map((t) => `<div class="bt-dlg-tip">${t}</div>`).join('');
    box.innerHTML = `<div class="bt-dlg-t">The Light Gutters</div><div class="bt-dlg-d">Your company has fallen on floor ${this.battle.floor + 1}. Spend ${cost} Sigils of the Wellsprings to rekindle them where they lie?</div>
      <div class="bt-dlg-tips"><div class="bt-dlg-tiph">Counsel for the next attempt</div>${tips}</div>
      <div class="bt-dlg-s">Sigils: ${this.app.save.items.sigil || 0}</div>
      <div class="bt-card-btns">${can ? '<button class="bt-btn bt-unleash" data-a="revive">Rekindle</button>' : ''}<button class="bt-btn" data-a="flee">Retreat</button></div>`;
    this.overlay.appendChild(box);
    box.querySelectorAll('button').forEach((b) => (b.onclick = async () => {
      this.audio.sfx('click');
      box.remove();
      if (b.dataset.a === 'revive') {
        this.app.save.items.sigil -= cost;
        this.app.persist();
        this.revives++;
        this.battle.revive();
        this.audio.sfx('evolve');
        await this.tween(0.6, (k) => { this.dark = 0.6 * (1 - k); });
        await this.healFx(this.battle.maxHp - this.hpShown);
        this.reconcileBoard();
        this.beginTurn();
      } else {
        this.finish({ win: false });
      }
    }));
  }

  finish(r) {
    if (this.finished) return;
    this.finished = true;
    this.onExit({ ...r, stats: { ...this.battle.stats, maxCombo: this.stats.maxCombo, floor: this.battle.floor, revives: this.revives } });
  }

  openPause() {
    this.audio.sfx('click');
    this.state = 'paused';
    const box = document.createElement('div');
    box.className = 'bt-dialog';
    box.innerHTML = `<div class="bt-dlg-t">${this.dungeon.name}</div><div class="bt-dlg-d">Floor ${this.battle.floor + 1} of ${this.dungeon.floors.length}</div>
      <div class="bt-card-btns"><button class="bt-btn bt-unleash" data-a="resume">Resume</button><button class="bt-btn" data-a="flee">Retreat</button></div>
      <div class="bt-card-btns"><button class="bt-btn bt-coach-t" data-a="coach">Squire’s Counsel: ${this.app.save.settings.coach !== false ? 'On' : 'Off'}</button></div>`;
    this.overlay.appendChild(box);
    box.querySelectorAll('button').forEach((b) => (b.onclick = () => {
      this.audio.sfx('click');
      if (b.dataset.a === 'coach') {
        const st = this.app.save.settings; st.coach = st.coach === false; this.app.persist();
        b.textContent = `Squire’s Counsel: ${st.coach ? 'On' : 'Off'}`;
        if (!st.coach) { this.coach.ghost = null; this.coach.hide(); }
        return;
      }
      box.remove();
      if (b.dataset.a === 'resume') this.state = 'idle';
      else this.finish({ win: false, retreat: true });
    }));
  }

  // ───────── tutorial hints ─────────
  maybeTutorial() {
    const f = this.app.save.flags;
    if (!f.tutDrag) {
      this.hint('Press a rune and drag it anywhere — it shoves the others aside. Line up three or more of one colour to strike. You have a few seconds once it starts moving.', 'drag');
      f.tutDrag = true; this.app.persist();
    } else if (!f.tutSkill && this.battle.heroes.some((h, i) => this.battle.canUseActive(i))) {
      this.hint('A hero\u2019s window is shining: tap it to read their power, then Unleash it.', 'skill');
      f.tutSkill = true; this.app.persist();
    } else if (!f.tutTarget && this.battle.enemies.filter((e) => !e.dead).length > 1 && this.battle.floor > 0) {
      this.hint('Tap a foe to make it your heroes\u2019 target.', 'target');
      f.tutTarget = true; this.app.persist();
    }
  }
  hint(text, kind) {
    this.hideHint();
    const d = document.createElement('div');
    d.className = 'bt-hint';
    d.textContent = text;
    d.style.bottom = (kind === 'drag' ? this.H - this.board.y + 8 : this.H - this.partyY + 10) + 'px';
    this.overlay.appendChild(d);
    this.hintEl = d;
    this.hintKind = kind;
    if (kind !== 'drag') this.wait(5).then(() => this.hideHint());
  }
  hideHint() { if (this.hintEl) { this.hintEl.remove(); this.hintEl = null; } }

  // ───────── banners ─────────
  banner(text, o = {}) {
    const img = textSprite(text, { size: o.size || 28, font: o.font || 'Cinzel', weight: o.weight ?? 900, fill: o.red ? ['#fff0e0', '#ff6a4a', '#7a0a0a'] : GOLD, glow: o.red ? 'rgba(255,60,30,0.6)' : 'rgba(255,210,120,0.55)', dpr: this.dpr });
    const sub = o.sub ? textSprite(o.sub, { size: 13, font: 'IM Fell English', weight: 400, italic: true, fill: ['#f4e6c4', '#e0c890'], strokeW: 0.22, dpr: this.dpr }) : null;
    this.banners.push({ img, sub, t: 0, dur: o.dur || 1.5, y: o.y ?? 0.4, rays: o.rays });
  }

  actionBanner(v, name) {
    if (!name) return;
    const img = textSprite(name, { size: 15, font: 'IM Fell English', weight: 400, italic: true, fill: ['#2a1608', '#4a2410'], stroke: '#f0dfb8', strokeW: 0.05, dpr: this.dpr });
    const a = this.enemyAnchor(v);
    this.banners.push({ img, ribbon: true, x: clamp(v.x, 90, this.W - 90), yAbs: Math.max(this.safeTop + 54, this.enemyTop(v) + 10), t: 0, dur: 1.3 });
  }

  // ───────── drawing ─────────
  draw() {
    const ctx = this.ctx, d = this.dpr;
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const W = this.W, H = this.H;
    ctx.fillStyle = '#07050a';
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.translate(this.shake.x, this.shake.y);
    // scene
    ctx.drawImage(this.sceneImg, -8, -8, W + 16, this.zoneBottom + 16);
    this.drawAmbient(ctx);
    if (this.dark > 0) { ctx.fillStyle = `rgba(4,2,6,${this.dark})`; ctx.fillRect(-10, -10, W + 20, this.zoneBottom + 20); }
    this.drawEnemies(ctx);
    this.P.draw(ctx, false);
    this.drawProjectiles(ctx);
    this.drawEnemyHud(ctx);
    if (this.fade > 0) { ctx.fillStyle = `rgba(4,3,6,${this.fade})`; ctx.fillRect(-10, -10, W + 20, this.zoneBottom + 20); }
    ctx.restore();
    // lower panel stays steadier than the scene
    ctx.save();
    ctx.translate(this.shake.x * 0.35, this.shake.y * 0.35);
    ctx.drawImage(this.panel.canvas, 0, this.panel.top, W, H - this.panel.top);
    this.drawParty(ctx);
    this.board.draw(ctx, this.time);
    this.coach.draw(ctx);
    if (this.board.veil > 0.02 && !this.board.held) {
      ctx.globalAlpha = this.board.veil * 0.25; ctx.fillStyle = '#1a0f2a'; ctx.fillRect(this.board.x, this.board.y, this.board.w, this.board.h); ctx.globalAlpha = 1;
    }
    this.drawComboCounter(ctx);
    ctx.restore();
    this.P.draw(ctx, true);
    this.drawTopBar(ctx);
    this.drawBanners(ctx);
    if (this.cutscene) this.drawCutscene(ctx);
    // edges: red when struck, ember-pulse when near death
    const low = this.hpShown / this.battle.maxHp;
    const danger = low < 0.25 && this.state !== 'victory' ? 0.25 + Math.sin(this.time * 5) * 0.12 : 0;
    const red = Math.max(this.hurt * 0.75, danger);
    if (red > 0.01) {
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
      g.addColorStop(0, 'rgba(160,0,0,0)'); g.addColorStop(1, `rgba(170,10,0,${red})`);
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    if (this.flash.a > 0) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = rgba(this.flash.color, this.flash.a * 0.6); ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = 'source-over'; }
  }

  drawAmbient(ctx) {
    const A = AMBIENT[this.region.id] || AMBIENT.undercroft;
    ctx.globalCompositeOperation = 'lighter';
    const img = glowSprite(A.color, 32);
    for (const m of this.ambient) {
      const fl = A.flicker ? 0.5 + 0.5 * Math.sin(this.time * 3 + m.ph * 5) : 1;
      ctx.globalAlpha = 0.55 * fl;
      const s = m.s * 4;
      ctx.drawImage(img, m.x - s / 2, m.y - s / 2, s, s);
    }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
  }

  drawEnemies(ctx) {
    const t = this.time;
    for (const v of this.enemyViews) {
      if (v.alpha <= 0) continue;
      const framed = !!v.rig.frame;
      if (v.gone) {
        // the creature has shattered out of its window; the empty medallion dims away
        if (framed && v.frameA > 0.01) drawRig(ctx, v.rig, v.x, v.y, v.s, { t: t + v.seed, alpha: v.alpha, bodyAlpha: 0, frameAlpha: v.frameA });
        continue;
      }
      const intro = v.intro;
      const sc = v.s * (v.e.boss ? (framed ? 1 : 1.12 - 0.12 * easeOutCubic(intro)) : 0.9 + 0.1 * intro);
      const x = v.x + (v.shakeX || 0) + v.flinch * (framed ? 3 : 7) * Math.sin(v.flinch * 20);
      const y = v.y + (1 - intro) * (framed ? (v.e.boss ? 0 : 12) : 30) + (framed ? Math.max(0, v.lunge) * 8 : v.lunge * 26);
      // ground shadow (a monster set in a window casts none)
      if (!v.rig.floating && !framed) {
        ctx.globalAlpha = 0.5 * v.alpha;
        ctx.fillStyle = '#000';
        ctx.beginPath(); ctx.ellipse(x, y + 2, Math.min(v.rig.bounds.w, 200) * sc * 0.36, 9 * sc, 0, 0, TAU); ctx.fill();
        ctx.globalAlpha = 1;
      }
      // aura: bosses and phase shifts glow from behind
      const a = this.enemyAnchor(v);
      if (v.e.boss || v.phaseGlow) {
        const col = ELEMENTS[v.element].glass.glow;
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = v.alpha * (0.22 + 0.08 * Math.sin(t * 2) + v.phaseGlow * 0.4);
        const r = (framed ? this.medW(v) * 0.7 : 220) * sc;
        ctx.drawImage(glowSprite(col, 128), a.x - r, a.y - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
        v.phaseGlow = Math.max(0, v.phaseGlow - 0.01);
      }
      if (v.e.enrage) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = 0.3 + 0.15 * Math.sin(t * 8);
        const r = 180 * sc;
        ctx.drawImage(glowSprite('#ff2a10', 128), a.x - r, a.y - r, r * 2, r * 2);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      // recoil: knocked back within (and out of) its window; the medallion stays put and dims in death
      const recoil = framed ? Math.sin(Math.min(1, v.flinch) * Math.PI * 0.5) : 0;
      drawRig(ctx, v.rig, x, y, sc, { t: t + v.seed, flash: Math.min(1, v.flash), alpha: v.alpha, lunge: v.lunge, recoil, squash: framed ? 0 : v.flinch * 0.04, bodyAlpha: v.bodyA ?? 1, frameAlpha: v.frameA ?? 1 });
      // cracks accumulate with the wounds
      const lost = 1 - v.hpTrail / v.maxHp;
      if (lost > 0.02 && v.cracks.length) {
        ctx.save();
        ctx.translate(x, y);
        ctx.scale(sc, sc);
        ctx.translate(-100, -v.rig.ground + (v.rig.floating ? Math.sin((t + v.seed) * 1.3) * 3.5 : 0));
        ctx.globalAlpha = v.alpha;
        drawCracks(ctx, v.cracks, lost * 1.05, v.rig.glow, sc);
        ctx.restore();
      }
      // ward: a ring of runic light
      if (v.wardA > 0.02) {
        const r = (framed ? this.medW(v) * 0.5 : Math.min(v.rig.bounds.w, 200) * 0.55) * sc;
        ctx.save();
        if (framed) ctx.translate(x + (v.rig.frame.cx - 100) * sc, y + (v.rig.frame.cy - v.rig.ground) * sc); else ctx.translate(a.x, a.y);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = v.wardA * (0.6 + 0.2 * Math.sin(t * 4));
        const wc = v.e.elemWard ? ELEMENTS[v.e.elemWard.elem].glass.glow : '#dfe8ff';
        ctx.strokeStyle = wc; ctx.lineWidth = 2.5;
        ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.stroke();
        ctx.rotate(t * 0.6);
        ctx.lineWidth = 1.2;
        for (let k = 0; k < 12; k++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(r - 6, 0); ctx.lineTo(r + 6, 0); ctx.moveTo(r, -4); ctx.lineTo(r + 4, 0); ctx.stroke(); }
        ctx.restore();
      }
    }
  }

  drawProjectiles(ctx) {
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.projectiles) {
      const img = glowSprite(p.color, 128);
      ctx.drawImage(img, p.x - p.size * 1.5, p.y - p.size * 1.5, p.size * 3, p.size * 3);
      ctx.drawImage(glowSprite('#ffffff', 64), p.x - p.size * 0.4, p.y - p.size * 0.4, p.size * 0.8, p.size * 0.8);
      if (p.px !== undefined) {
        ctx.strokeStyle = rgba(p.color, 0.8);
        ctx.lineWidth = p.size * 0.35; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(p.px - (p.x - p.px) * 2.5, p.py - (p.y - p.py) * 2.5); ctx.lineTo(p.x, p.y); ctx.stroke();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    // the rune emblem rides in the heart of the bolt
    for (const p of this.projectiles) {
      const s = p.size * 0.9;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(this.time * 9);
      ctx.drawImage(runeSprite(p.kind, Math.round(48 * this.dpr)), -s / 2, -s / 2, s, s);
      ctx.restore();
    }
  }

  drawEnemyHud(ctx) {
    const B = this.battle;
    const soloBoss = this.enemyViews.length === 1 && this.enemyViews[0].e.boss;
    for (const v of this.enemyViews) {
      if (v.gone || v.alpha < 0.05) continue;
      ctx.globalAlpha = v.alpha;
      const boss = v.e.boss && soloBoss;
      const bw = boss ? this.colW - 40 : clamp(this.medW(v) * v.s * 0.72, 64, 130);
      const bx = boss ? this.colX + 20 : v.x - bw / 2;
      const by = boss ? this.safeTop + this.topBarH + 14 : v.y + 12;
      const bh = boss ? 10 : 7;
      // element gem + bar
      const pct = v.hpShown / v.maxHp, trail = v.hpTrail / v.maxHp;
      ctx.fillStyle = 'rgba(10,6,4,0.85)';
      roundRect(ctx, bx - 2, by - 2, bw + 4, bh + 4, 4); ctx.fill();
      ctx.fillStyle = '#e8e0d0';
      ctx.fillRect(bx, by, bw * trail, bh);
      const g = ctx.createLinearGradient(0, by, 0, by + bh);
      const E = ELEMENTS[v.element].glass;
      g.addColorStop(0, E.light); g.addColorStop(1, E.deep);
      ctx.fillStyle = g;
      ctx.fillRect(bx, by, bw * pct, bh);
      ctx.strokeStyle = '#b68a3a'; ctx.lineWidth = 1;
      roundRect(ctx, bx - 2, by - 2, bw + 4, bh + 4, 4); ctx.stroke();
      const gem = boss ? 22 : 18;
      ctx.drawImage(runeSprite(v.element, Math.round(gem * this.dpr)), bx - gem * 0.85, by + bh / 2 - gem * 0.56, gem * 1.12, gem * 1.12);
      if (boss) {
        ctx.font = '700 12px "Cinzel"'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.fillStyle = '#000'; ctx.fillText(v.e.name, bx + bw / 2 + 1, by - 3);
        ctx.fillStyle = '#f4e2b0'; ctx.fillText(v.e.name, bx + bw / 2, by - 4);
      }
      // countdown shield
      if (!v.e.dead) {
        const cx = boss ? bx + bw + 2 : bx + bw + 13, cy = by + bh / 2;
        const turns = v.e.cdLeft;
        ctx.fillStyle = turns <= 1 ? '#8a1010' : '#2a2030';
        shieldPath(ctx, cx - 9, cy - 10, 18, 21); ctx.fill();
        ctx.strokeStyle = '#d8b060'; ctx.lineWidth = 1.2; ctx.stroke();
        ctx.font = '900 11px "Cinzel"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = '#fff2d0'; ctx.fillText(String(Math.max(0, turns)), cx, cy - 0.5);
        if (v.e.ward && v.wardShown) {
          ctx.font = '700 10px "Cinzel"'; ctx.fillStyle = '#dfe8ff';
          ctx.fillText(`Ward ${v.e.ward.combos}+ combos`, bx + bw / 2, by + bh + 10);
        }
      }
      // target reticle
      if (B.target === v.e.idx && !v.e.dead) {
        const a = this.enemyAnchor(v);
        const r = Math.min(this.medW(v), 160) * v.s * 0.36;
        ctx.save(); ctx.translate(a.x, a.y); ctx.rotate(this.time * 0.8);
        ctx.strokeStyle = 'rgba(255,220,120,0.9)'; ctx.lineWidth = 2;
        for (let k = 0; k < 4; k++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.arc(0, 0, r, -0.4, 0.4); ctx.stroke(); ctx.beginPath(); ctx.moveTo(r + 4, 0); ctx.lineTo(r + 12, 0); ctx.stroke(); }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }
  }

  drawParty(ctx) {
    const B = this.battle;
    const sw = this.slotW, ph = this.partyH;
    for (let i = B.heroes.length; i < 5; i++) {
      const x = this.partyX + i * sw + 2, y = this.partyY, s = sw - 4;
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; roundRect(ctx, x, y, s, ph, 5); ctx.fill();
      ctx.strokeStyle = 'rgba(182,138,58,0.35)'; ctx.lineWidth = 1; roundRect(ctx, x + 0.5, y + 0.5, s - 1, ph - 1, 4.5); ctx.stroke();
    }
    B.heroes.forEach((h, i) => {
      const hv = this.heroViews[i];
      const x = this.partyX + i * sw + 2, y = this.partyY + (hv.shake ? Math.sin(hv.shake * 30) * hv.shake * 3 : 0) - hv.fire * 4;
      const s = sw - 4;
      const el = ELEMENTS[h.element].glass;
      // ready: rays of the element turn behind the window
      if (hv.ready > 0.02) {
        ctx.save();
        ctx.translate(x + s / 2, y + ph / 2);
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = hv.ready * (0.55 + 0.25 * Math.sin(this.time * 4 + i));
        ctx.drawImage(glowSprite(el.glow, 128), -s, -s, s * 2, s * 2);
        ctx.rotate(this.time * 0.7);
        ctx.fillStyle = rgba(el.glow, 0.35);
        for (let k = 0; k < 8; k++) { ctx.rotate(TAU / 8); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(s * 0.85, -s * 0.09); ctx.lineTo(s * 0.85, s * 0.09); ctx.fill(); }
        ctx.restore();
      }
      if (hv.glow > 0.02 || hv.fire > 0) {
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = Math.min(1, hv.glow + hv.fire * 0.6);
        ctx.drawImage(glowSprite(el.glow, 128), x - s * 0.35, y - s * 0.35, s * 1.7, s * 1.7);
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = 1;
      // frame
      ctx.fillStyle = '#120c08';
      roundRect(ctx, x - 1, y - 1, s + 2, ph + 2, 5); ctx.fill();
      ctx.save();
      roundRect(ctx, x + 1.5, y + 1.5, s - 3, ph - 3, 4); ctx.clip();
      drawBust(ctx, h.def, h.evolved, x, y + (ph - s) / 2, s, hv.ex, Math.round(s * this.dpr));
      if (hv.bound > 0) {
        ctx.fillStyle = 'rgba(20,20,30,0.55)'; ctx.fillRect(x, y, s, ph);
        ctx.strokeStyle = '#a8a8b8'; ctx.lineWidth = 3;
        for (let k = -1; k <= 1; k++) { ctx.beginPath(); for (let q = 0; q < 6; q++) { const cx = x + (q / 5) * s, cy = y + ph / 2 + k * ph * 0.3 + (q - 2.5) * 3; ctx.moveTo(cx + 4, cy); ctx.ellipse(cx, cy, 4, 2.6, 0.4, 0, TAU); } ctx.stroke(); }
      }
      ctx.restore();
      const fr = ctx.createLinearGradient(0, y, 0, y + ph);
      fr.addColorStop(0, '#ffeaa0'); fr.addColorStop(0.5, '#b8802a'); fr.addColorStop(1, '#6a4410');
      ctx.strokeStyle = fr; ctx.lineWidth = 2;
      roundRect(ctx, x + 0.5, y + 0.5, s - 1, ph - 1, 4.5); ctx.stroke();
      ctx.strokeStyle = rgba(el.base, 0.9); ctx.lineWidth = 1.2;
      roundRect(ctx, x + 2.5, y + 2.5, s - 5, ph - 5, 3); ctx.stroke();
      // element gem
      const gs = Math.max(12, s * 0.27);
      ctx.drawImage(runeSprite(h.element, Math.round(gs * this.dpr)), x - 3, y - 3, gs * 1.12, gs * 1.12);
      // leader crown
      if (i === 0) {
        ctx.fillStyle = '#ffd75a'; ctx.strokeStyle = '#4a2a08'; ctx.lineWidth = 1;
        const cx = x + s - 10, cy = y + 2;
        ctx.beginPath(); ctx.moveTo(cx - 7, cy + 8); ctx.lineTo(cx - 7, cy + 2); ctx.lineTo(cx - 3.5, cy + 5); ctx.lineTo(cx, cy); ctx.lineTo(cx + 3.5, cy + 5); ctx.lineTo(cx + 7, cy + 2); ctx.lineTo(cx + 7, cy + 8); ctx.closePath(); ctx.fill(); ctx.stroke();
      }
      // cooldown
      if (h.cdLeft > 0 && !hv.bound) {
        ctx.fillStyle = 'rgba(12,8,6,0.85)';
        ctx.beginPath(); ctx.arc(x + s - 8, y + ph - 8, 8, 0, TAU); ctx.fill();
        ctx.strokeStyle = '#b68a3a'; ctx.lineWidth = 1; ctx.stroke();
        ctx.font = '900 10px "Cinzel"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f4e2b0';
        ctx.fillText(String(h.cdLeft), x + s - 8, y + ph - 7.5);
      }
      if (hv.readyFlash) { ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = hv.readyFlash; ctx.fillStyle = rgba(el.glow, 0.6); roundRect(ctx, x, y, s, ph, 5); ctx.fill(); ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over'; }
    });
    // HP ribbon, or the draining candle of the move timer
    const x0 = this.partyX + 2, w = sw * 5 - 4, y = this.hpY, h = this.hpH;
    ctx.fillStyle = '#0a0604';
    roundRect(ctx, x0 - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.fill();
    if (this.timer) {
      const k = clamp(this.timer.left / this.timer.total, 0, 1);
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      const hot = k < 0.3;
      g.addColorStop(0, hot ? '#ffd0a0' : '#fff4c0'); g.addColorStop(1, hot ? '#c03010' : '#d08a20');
      ctx.fillStyle = g;
      roundRect(ctx, x0, y, Math.max(h, w * k), h, h / 2); ctx.fill();
      // flame at the end
      const fx = x0 + w * k, fy = y + h / 2;
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(glowSprite(hot ? '#ff6a2a' : '#ffd070', 64), fx - h * 1.6, fy - h * 1.6, h * 3.2, h * 3.2);
      ctx.globalCompositeOperation = 'source-over';
      ctx.font = `900 ${Math.round(h * 0.72)}px "Cinzel"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#2a1404';
      ctx.fillText(this.timer.running ? this.timer.left.toFixed(1) : 'Move!', x0 + w / 2, y + h / 2 + 0.5);
    } else {
      const max = this.battle.maxHp;
      const p = clamp(this.hpShown / max, 0, 1), tr = clamp(this.hpTrail / max, 0, 1);
      ctx.fillStyle = '#f0d8c0';
      if (tr > p) { roundRect(ctx, x0, y, Math.max(h, w * tr), h, h / 2); ctx.fill(); }
      const g = ctx.createLinearGradient(0, y, 0, y + h);
      const lowc = p < 0.25;
      g.addColorStop(0, lowc ? '#ff8a6a' : '#ff8aa8'); g.addColorStop(0.5, lowc ? '#c01818' : '#c42a5a'); g.addColorStop(1, lowc ? '#600808' : '#6a0a28');
      ctx.fillStyle = g;
      if (p > 0) { roundRect(ctx, x0, y, Math.max(h, w * p), h, h / 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(x0 + h / 2, y + 2, Math.max(0, w * p - h), h * 0.22);
      ctx.font = `700 ${Math.round(h * 0.7)}px "Cinzel"`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = '#000'; ctx.fillText(`${fmt(Math.round(this.hpShown))} / ${fmt(max)}`, x0 + w / 2 + 1, y + h / 2 + 1.5);
      ctx.fillStyle = '#fff4e4'; ctx.fillText(`${fmt(Math.round(this.hpShown))} / ${fmt(max)}`, x0 + w / 2, y + h / 2 + 0.5);
      // buffs
      let bx = x0 + 4;
      const B2 = this.battle;
      const chip = (label, col) => { ctx.font = `900 ${Math.round(h * 0.55)}px "Cinzel"`; const tw = ctx.measureText(label).width + 8; ctx.fillStyle = col; roundRect(ctx, bx, y + 2, tw, h - 4, (h - 4) / 2); ctx.fill(); ctx.fillStyle = '#1a0e04'; ctx.textAlign = 'left'; ctx.fillText(label, bx + 4, y + h / 2 + 0.5); bx += tw + 3; };
      if (B2.buffs.shield) chip(`Shield ${B2.buffs.shield.turns}`, '#f0d070');
      if (B2.buffs.time) chip(`+${B2.buffs.time.secs}s`, '#bfe8ff');
      for (const b of B2.buffs.boosts) chip(`ATK×${b.mult}`, '#ffb070');
      if (B2.debuffs.haste) chip(`−${B2.debuffs.haste.secs}s`, '#ff9080');
      if (B2.debuffs.veil) chip('Veiled', '#c8b0f0');
    }
    ctx.strokeStyle = '#b68a3a'; ctx.lineWidth = 1.2;
    roundRect(ctx, x0 - 2, y - 2, w + 4, h + 4, h / 2 + 2); ctx.stroke();
  }

  drawComboCounter(ctx) {
    if (this.combo < 2 || (this.state !== 'resolve' && this.state !== 'attack')) return;
    const img = textSprite(`${this.combo}`, { size: 34, font: 'Cinzel Decorative', weight: 900, fill: this.combo >= 7 ? ['#ffffff', '#ffe46a', '#ff7a1a'] : GOLD, glow: 'rgba(255,200,90,0.6)', dpr: this.dpr });
    const lbl = textSprite('COMBO', { size: 11, font: 'Cinzel', weight: 900, fill: GOLD, dpr: this.dpr });
    const s = 1 + this.comboPop * 0.35;
    const x = this.colX + this.colW - 40, y = this.safeTop + (this.enemyViews.length === 1 && this.enemyViews[0].e.boss ? 100 : 74);
    ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
    ctx.drawImage(img, -img.width / this.dpr / 2, -img.height / this.dpr / 2, img.width / this.dpr, img.height / this.dpr);
    ctx.restore();
    ctx.drawImage(lbl, x - lbl.width / this.dpr / 2, y + 14, lbl.width / this.dpr, lbl.height / this.dpr);
  }

  drawTopBar(ctx) {
    const y = this.safeTop + 6;
    // pause roundel
    const px = this.colX + 24, py = y + 14;
    ctx.fillStyle = 'rgba(12,8,6,0.7)';
    ctx.beginPath(); ctx.arc(px, py, 15, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#c8a050'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#f0dca8'; ctx.fillRect(px - 5, py - 6, 3.5, 12); ctx.fillRect(px + 1.5, py - 6, 3.5, 12);
    // floor pips
    const B = this.battle;
    const n = B.dungeon.floors.length;
    const cx = this.W / 2;
    for (let i = 0; i < n; i++) {
      const x = cx + (i - (n - 1) / 2) * 18;
      const isBoss = i === n - 1 && B.dungeon.boss;
      ctx.fillStyle = i < B.floor ? '#d8a84a' : i === B.floor ? '#fff0b0' : 'rgba(40,30,20,0.8)';
      ctx.strokeStyle = '#8a6a30'; ctx.lineWidth = 1;
      ctx.beginPath();
      if (isBoss) { ctx.moveTo(x, py - 7); ctx.lineTo(x + 7, py); ctx.lineTo(x, py + 7); ctx.lineTo(x - 7, py); ctx.closePath(); }
      else ctx.arc(x, py, 4.5, 0, TAU);
      ctx.fill(); ctx.stroke();
    }
  }

  drawBanners(ctx) {
    const d = this.dpr;
    for (const b of this.banners) {
      const k = b.t / b.dur;
      const inK = clamp(b.t / 0.25, 0, 1), outK = clamp((b.dur - b.t) / 0.35, 0, 1);
      const a = Math.min(inK, outK);
      if (b.ribbon) {
        const w = b.img.width / d + 30, h = 26;
        const x = b.x, y = b.yAbs - (1 - inK) * 8;
        ctx.globalAlpha = a;
        ctx.fillStyle = '#e8d4a4';
        ctx.beginPath();
        ctx.moveTo(x - w / 2 - 10, y - h / 2); ctx.lineTo(x + w / 2 + 10, y - h / 2); ctx.lineTo(x + w / 2 + 2, y); ctx.lineTo(x + w / 2 + 10, y + h / 2); ctx.lineTo(x - w / 2 - 10, y + h / 2); ctx.lineTo(x - w / 2 - 2, y); ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#7a1a10'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.drawImage(b.img, x - b.img.width / d / 2, y - b.img.height / d / 2, b.img.width / d, b.img.height / d);
        ctx.globalAlpha = 1;
        continue;
      }
      const y = this.zoneTop + (this.zoneBottom - this.zoneTop) * b.y;
      const s = 0.85 + 0.15 * easeOutBack(inK);
      if (b.rays) {
        ctx.save(); ctx.translate(this.W / 2, y); ctx.rotate(this.time * 0.25);
        ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * 0.4;
        ctx.fillStyle = 'rgba(255,220,140,0.35)';
        for (let i = 0; i < 16; i++) { ctx.rotate(TAU / 16); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(this.W * 0.7, -24); ctx.lineTo(this.W * 0.7, 24); ctx.fill(); }
        ctx.restore();
        ctx.globalCompositeOperation = 'source-over';
      }
      ctx.globalAlpha = a;
      // dark band behind
      const bh = b.img.height / d * 0.9;
      const g = ctx.createLinearGradient(0, y - bh, 0, y + bh);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(0.5, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.fillRect(0, y - bh, this.W, bh * 2 + (b.sub ? 20 : 0));
      ctx.save(); ctx.translate(this.W / 2, y); ctx.scale(s, s);
      ctx.drawImage(b.img, -b.img.width / d / 2, -b.img.height / d / 2, b.img.width / d, b.img.height / d);
      ctx.restore();
      if (b.sub) ctx.drawImage(b.sub, this.W / 2 - b.sub.width / d / 2, y + b.img.height / d * 0.32, b.sub.width / d, b.sub.height / d);
      ctx.globalAlpha = 1;
    }
  }

  drawCutscene(ctx) {
    const c = this.cutscene;
    const k = c.t;
    const inK = easeOutCubic(clamp(k / 0.25, 0, 1)), outK = clamp((1 - k) / 0.2, 0, 1);
    const a = Math.min(inK, outK);
    const W = this.W, H = this.H;
    ctx.fillStyle = `rgba(4,2,6,${0.7 * a})`;
    ctx.fillRect(0, 0, W, H);
    const cy = H * 0.42;
    ctx.save();
    ctx.translate(W / 2, cy);
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha = a * 0.7;
    ctx.rotate(this.time * 0.4);
    for (let i = 0; i < 18; i++) { ctx.rotate(TAU / 18); ctx.fillStyle = rgba(i % 2 ? c.color : c.base, 0.4); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(W, -30); ctx.lineTo(W, 30); ctx.fill(); }
    ctx.restore();
    ctx.globalCompositeOperation = 'source-over';
    const ph = c.h, pw = ph / 1.35;
    const x = W / 2 - pw / 2 + (1 - inK) * -W * 0.6 + (1 - outK) * W * 0.6;
    ctx.globalAlpha = a;
    ctx.drawImage(c.img, x, cy - ph / 2, pw, ph);
    const t = textSprite(c.name, { size: 30, font: 'UnifrakturMaguntia', weight: 400, fill: ['#ffffff', '#ffe9a0', '#d08a20'], glow: rgba(c.color, 0.8), dpr: this.dpr });
    const ts = 0.9 + 0.1 * inK;
    ctx.save(); ctx.translate(W / 2, cy + ph / 2 + 24); ctx.scale(ts, ts);
    ctx.drawImage(t, -t.width / this.dpr / 2, -t.height / this.dpr / 2, t.width / this.dpr, t.height / this.dpr);
    ctx.restore();
    ctx.globalAlpha = 1;
  }
}

function fmt(n) { return Math.round(n).toLocaleString('en-US'); }
function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function shieldPath(ctx, x, y, w, h) {
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h * 0.5);
  ctx.quadraticCurveTo(x + w, y + h * 0.85, x + w / 2, y + h);
  ctx.quadraticCurveTo(x, y + h * 0.85, x, y + h * 0.5);
  ctx.closePath();
}

let cssDone = false;
function injectCss() {
  if (cssDone) return;
  cssDone = true;
  const s = document.createElement('style');
  s.textContent = `
.bt-overlay{position:absolute;inset:0;pointer-events:none;font-family:"IM Fell English",serif}
.bt-overlay>*{pointer-events:auto}
.bt-card,.bt-dialog{position:absolute;width:280px;box-sizing:border-box;padding:14px 16px 12px;color:#2a1808;
  background:radial-gradient(ellipse at 30% 20%,#f8ecd0,#e8d4a8 60%,#d4b884);border-radius:6px;
  box-shadow:0 0 0 2px #6a4418,0 0 0 4px #d8b060,0 0 0 5px #3a2408,0 10px 40px rgba(0,0,0,.7);animation:btIn .22s ease-out}
.bt-dialog{left:50%;top:42%;transform:translate(-50%,-50%);width:300px;text-align:center;animation:btIn2 .3s ease-out}
@keyframes btIn{from{opacity:0;transform:translateY(10px) scale(.96)}to{opacity:1;transform:none}}
@keyframes btIn2{from{opacity:0;transform:translate(-50%,-46%) scale(.96)}to{opacity:1;transform:translate(-50%,-50%)}}
.bt-card-name{font-family:"Cinzel",serif;font-weight:900;font-size:15px;color:#7a1a10;border-bottom:1px solid rgba(120,60,20,.35);padding-bottom:5px;margin-bottom:6px}
.bt-card-sk{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.bt-card-k{font-family:"Cinzel",serif;font-weight:700;font-size:13px;color:#1a3a8a}
.bt-card-cd{font-family:"Cinzel",serif;font-size:12px;font-weight:700;color:#6a4418}
.bt-card-d{font-size:15px;line-height:1.3;margin:4px 0 6px}
.bt-card-l{border-top:1px solid rgba(120,60,20,.25);padding-top:6px}
.bt-card-btns{display:flex;gap:10px;justify-content:center;margin-top:8px}
.bt-btn{font-family:"Cinzel",serif;font-weight:900;font-size:14px;letter-spacing:.06em;min-height:44px;padding:0 18px;border-radius:22px;border:none;cursor:pointer;
  color:#f8ecd0;background:linear-gradient(#5a3a1c,#2a1a0c);box-shadow:inset 0 0 0 1.5px #c8a050,0 3px 8px rgba(0,0,0,.4)}
.bt-btn:active{transform:translateY(1px) scale(.98);filter:brightness(1.2)}
.bt-unleash{color:#2a1404;background:linear-gradient(#fff0b0,#d8a040 60%,#8a5a18);box-shadow:inset 0 0 0 1.5px #5a3408,0 0 16px var(--glow,#ffd070),0 3px 8px rgba(0,0,0,.4)}
.bt-dlg-t{font-family:"UnifrakturMaguntia",serif;font-size:28px;color:#7a1a10;margin-bottom:6px}
.bt-dlg-d{font-size:16px;line-height:1.35}
.bt-dlg-s{font-family:"Cinzel",serif;font-size:12px;margin-top:6px;color:#6a4418}
.bt-hint{position:absolute;left:0;right:0;margin:0 auto;width:min(340px,calc(100% - 24px));overflow-wrap:break-word;box-sizing:border-box;padding:10px 14px;font-size:15px;line-height:1.3;text-align:center;
  color:#f4e6c4;background:rgba(20,12,8,.88);border:1px solid #c8a050;border-radius:8px;pointer-events:none;animation:btIn .3s ease-out}
`;
  document.head.appendChild(s);
}
