// A chapter's tale, told as an illuminated page: the scene before the battle and the payoff after.
// Heroes stand in a gilt niche on the left and breathe, blink and glance as they speak; the foe
// looms on the right in its own glass; the narrator speaks through a historiated initial.
import { h, button, lazyImg, shieldImg, elName } from '../kit.js';
import { DPR, dropCapURL, ruleSVG } from '../art.js';
import { STORY, VOICE_BENEATH, taleLines, markTale } from '../../data/story.js';
import { DUNGEON_BY_ID, REGION_BY_ID } from '../../data/dungeons.js';
import { HERO_BY_ID } from '../../data/heroes.js';
import { MONSTERS } from '../../data/monsters.js';
import { drawBust } from '../../render/portraits.js';
import { monsterRig, drawRig, rigSnapshot } from '../../render/monsters/index.js';
import { sceneCanvas } from '../../render/scenes.js';
import { ROMAN } from './map.js';

const isHero = (who) => !!HERO_BY_ID[who];
const isMon = (who) => !!MONSTERS[who];
const shortName = (hd) => hd.name.replace(/^(Sir|Ser|Lady|Brother|Sister|Old) /, '').split(' ')[0];

// ───────── a living bust: blinks, glances, looks at whoever is speaking ─────────
class HeroActor {
  constructor(id, app, size) {
    this.id = id; this.hero = HERO_BY_ID[id];
    this.evolved = !!app.save.heroes[id]?.evolved;
    this.size = size;
    this.px = Math.round(size * DPR);
    this.canvas = h('canvas.actor-cv', { width: this.px, height: this.px });
    this.ctx = this.canvas.getContext('2d');
    this.ex = { blink: 0, wince: 0, fierce: 0, gaze: [0, 0] };
    this.mood = { wince: 0, fierce: 0 };
    this.target = { wince: 0, fierce: 0 };
    this.gazeTo = [0.5, 0]; this.nextBlink = 1 + Math.random() * 2; this.blinkT = -1; this.glanceT = 2 + Math.random() * 2;
    this.speaking = false;
    this.el = h('div.actor.hero', {}, h('div.niche', {}, this.canvas), h('div.plate', {}, shortName(this.hero)));
  }
  setMood(m) { this.target = { wince: m === 'wince' ? 0.42 : 0, fierce: m === 'fierce' ? 0.3 : 0 }; }
  update(dt, t) {
    // blink
    this.nextBlink -= dt;
    if (this.nextBlink <= 0 && this.blinkT < 0) { this.blinkT = 0; this.nextBlink = 2 + Math.random() * 3.5; if (Math.random() < 0.15) this.nextBlink = 0.25; }
    let blink = 0;
    if (this.blinkT >= 0) { this.blinkT += dt; const k = this.blinkT / 0.16; blink = k < 1 ? Math.sin(k * Math.PI) : 0; if (k >= 1) this.blinkT = -1; }
    // glance: the speaker looks across at the foe; listeners look at the speaker, with wandering glances
    this.glanceT -= dt;
    if (this.glanceT <= 0) {
      this.glanceT = 1.4 + Math.random() * 2.6;
      this.gazeTo = this.speaking ? [0.75 + Math.random() * 0.25, -0.1 + Math.random() * 0.2] : [Math.random() < 0.6 ? 0.8 : -0.3 + Math.random() * 0.6, -0.3 + Math.random() * 0.5];
    }
    this.ex.gaze[0] += (this.gazeTo[0] - this.ex.gaze[0]) * Math.min(1, dt * 9);
    this.ex.gaze[1] += (this.gazeTo[1] - this.ex.gaze[1]) * Math.min(1, dt * 9);
    this.mood.wince += (this.target.wince - this.mood.wince) * Math.min(1, dt * 5);
    this.mood.fierce += (this.target.fierce - this.mood.fierce) * Math.min(1, dt * 5);
    this.ex.blink = blink; this.ex.wince = this.mood.wince; this.ex.fierce = this.mood.fierce;
    const c = this.ctx;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.px, this.px);
    // a speaking head moves a little: breath and the cadence of speech
    const bob = Math.sin(t * 1.7) * 0.6 + (this.speaking ? Math.sin(t * 7.3) * 0.5 : 0);
    try { drawBust(c, this.hero, this.evolved, 0, bob * DPR, this.px, this.ex, this.px); } catch (e) { /* painter not ready */ }
  }
}

// ───────── the foe, alive in its glass ─────────
class MonsterActor {
  constructor(id, size, veiled) {
    this.id = id; this.tpl = MONSTERS[id]; this.veiled = !!veiled; this.size = size;
    this.px = Math.round(size * DPR);
    this.canvas = h('canvas.actor-cv', { width: this.px, height: this.px });
    this.ctx = this.canvas.getContext('2d');
    this.live = true;
    try { this.rig = monsterRig(this.tpl, this.px <= 220 ? 0.6 : 1.0); } catch (e) { this.rig = null; }
    this.el = h('div.actor.foe' + (this.tpl.boss ? '.boss' : '') + (veiled ? '.veiled' : ''), {}, this.canvas, h('div.plate', {}, veiled ? VOICE_BENEATH : this.tpl.name));
  }
  update(dt, t) {
    if (!this.rig) return;
    const c = this.ctx, b = this.rig.bounds;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.px, this.px);
    // bosses fill their side of the tableau; their bounds carry a margin for wings and flourishes
    const s = (this.px * (this.tpl.boss ? 1.14 : 0.94)) / Math.max(b.h, b.w * 1.04);
    const x = this.px / 2 + (100 - (b.x + b.w / 2)) * s;
    const y = this.px - 2 - (b.y + b.h - this.rig.ground) * s;
    if (this.live) {
      try { drawRig(c, this.rig, x, y, s, { t, frame: false, noBloom: true }); return; } catch (e) { this.live = false; }
    }
    try { const snap = rigSnapshot(this.rig, s, 0.4); c.drawImage(snap.canvas, (this.px - snap.canvas.width) / 2, this.px - snap.canvas.height); this.rig = null; } catch (e) { this.rig = null; }
  }
}

export function sceneScreen(meta, { id, part = 'before', onDone, replay = false }) {
  const app = meta.app, save = app.save;
  const d = DUNGEON_BY_ID[id], reg = REGION_BY_ID[d.region], tale = STORY[id];
  const lines = taleLines(save, id, part);
  if (!replay) { markTale(save, id, part); app.persist(); }
  let finished = false;
  const done = () => { if (finished) return; finished = true; stop(); onDone && onDone(); };

  const skip = h('button.btn.gilt.small.skipbtn', { type: 'button', onclick: () => { app.audio.sfx('click'); done(); } }, h('span', {}, 'Skip'));
  const { page, body, foot } = meta.page({
    kicker: `Chapter ${ROMAN[d.tier - 1]} · ${part === 'after' ? 'Explicit' : 'Incipit'}`,
    title: tale.title, cls: 'scenepage ' + part + (d.boss ? ' bosstale' : ''), right: skip,
  });

  // the tableau: the place itself, with the speakers standing before it
  const W = Math.min(window.innerWidth || 390, 540);
  const tw = Math.round(Math.max(280, W - 64)), th = Math.round(tw * 0.9);
  const bg = lazyImg('scene' + reg.id + 'tab' + DPR, () => sceneCanvas(reg.id, Math.round(tw * DPR), Math.round(th * DPR)), 'tab-bg');
  const shade = h('div.tab-shade');
  const left = h('div.sc-slot.left'), right = h('div.sc-slot.right');
  const tableau = h('div.tableau', {}, bg, shade, right, left, h('div.tab-frame'));
  const placeName = h('div.tab-place', {}, d.name);
  tableau.append(placeName);

  const who = h('div.who');
  const text = h('div.line');
  const cap = h('img.scap', { alt: '', draggable: 'false' });
  const speech = h('div.speech', {}, who, h('div.linewrap', {}, cap, text));
  const pips = h('div.pips', {}, ...lines.map(() => h('i')));
  const hint = h('div.taphint', {}, 'Tap to continue');
  body.append(tableau, speech, h('div.scene-foot', {}, pips, hint));

  const heroSize = Math.round(tw * 0.42), monSize = Math.round(tw * 0.62);
  let heroA = null, monA = null;
  const actors = new Set();
  const place = (slot, actor, old) => {
    if (old) { old.el.classList.add('leaving'); setTimeout(() => { old.el.remove(); actors.delete(old); }, 420); }
    slot.append(actor.el); actors.add(actor);
    requestAnimationFrame(() => actor.el.classList.add('in'));
  };
  // the chapter's foe looms in shadow before it speaks
  const firstFoe = lines.find((l) => isMon(l.who));
  if (firstFoe && part === 'before') {
    monA = new MonsterActor(firstFoe.who, monSize, true);
    monA.el.classList.add('looming');
    monA.el.querySelector('.plate').textContent = '';
    place(right, monA);
  }

  let i = -1, revealing = false, revealTimer = null;
  const spans = [];
  function show(n) {
    i = n;
    const L = lines[i];
    pips.querySelectorAll('i').forEach((p, k) => p.className = k < i ? 'was' : k === i ? 'now' : '');
    let name = '', el = null, roleCls = 'narr';
    if (isHero(L.who)) {
      const hd = HERO_BY_ID[L.who];
      if (!heroA || heroA.id !== L.who) { const old = heroA; heroA = new HeroActor(L.who, app, heroSize); place(left, heroA, old); if (!old && !lines.slice(0, i).some((x) => x.who === L.who) && part === 'after' && d.rewards.recruit === L.who) app.audio.sfx('reveal', { rarity: hd.rarity }); }
      heroA.setMood(L.mood);
      name = hd.name; el = hd.element; roleCls = 'hero';
    } else if (isMon(L.who)) {
      const m = MONSTERS[L.who];
      const fresh = !monA || monA.id !== L.who || monA.veiled !== !!L.veiled || monA.el.classList.contains('looming');
      if (fresh) {
        const old = monA;
        monA = new MonsterActor(L.who, monSize, L.veiled);
        place(right, monA, old);
        // a foe announces itself
        if (L.veiled) { app.audio.duck(0.55, 2.5); app.audio.sfx('blight'); }
        else if (m.boss) { app.audio.sfx('roar', { size: m.final ? 1.6 : 1.1 }); app.haptic(40); tableau.classList.remove('quake'); void tableau.offsetWidth; tableau.classList.add('quake'); }
        else app.audio.sfx('roar', { size: 0.45 });
        if (L.who === 'abbess') setTimeout(() => app.audio.sfx('bell'), 300);
      }
      name = L.veiled ? VOICE_BENEATH : m.name; el = L.veiled ? null : m.element; roleCls = L.veiled ? 'veil' : 'foe';
    }
    for (const a of actors) { a.speaking = false; a.el.classList.remove('speaking'); }
    const speaker = roleCls === 'hero' ? heroA : (roleCls === 'foe' || roleCls === 'veil') ? monA : null;
    if (speaker) { speaker.speaking = true; speaker.el.classList.add('speaking'); speaker.glanceT = 0; }
    tableau.dataset.role = roleCls;
    speech.dataset.role = roleCls;
    // the speaker's name, rubricated, with their arms
    who.innerHTML = '';
    if (roleCls === 'narr') who.append(h('span.whoname', {}, 'The Chronicle'));
    else { if (el != null) who.append(shieldImg(el, 18, 'shield tiny')); who.append(h('span.whoname', {}, name)); }
    // narrator lines open with a painted initial; speech is quoted
    let body = L.text;
    if (roleCls === 'narr') { cap.src = dropCapURL(body[0].toUpperCase(), (d.tier + i) % 4); cap.style.display = ''; body = body.slice(1); }
    else { cap.style.display = 'none'; body = '“' + body + '”'; }
    text.innerHTML = '';
    spans.length = 0;
    const words = body.split(/(\s+)/);
    let k = 0;
    for (const w of words) {
      if (/^\s+$/.test(w)) { text.append(w); continue; }
      const s = h('span.w', { style: { animationDelay: (k * 0.055).toFixed(3) + 's' } }, w);
      spans.push(s); text.append(s); k++;
    }
    text.classList.remove('done');
    revealing = true;
    hint.classList.remove('on');
    clearTimeout(revealTimer);
    revealTimer = setTimeout(finishReveal, k * 55 + 420);
    if (i === lines.length - 1) foot.classList.add('pending');
  }
  function finishReveal() {
    revealing = false;
    text.classList.add('done');
    clearTimeout(revealTimer);
    if (i < lines.length - 1) hint.classList.add('on');
    else showEnd();
  }
  let ended = false;
  function showEnd() {
    if (ended) return;
    ended = true;
    foot.classList.remove('pending');
    const label = part === 'before' ? (replay ? 'Close the Book' : 'To Battle') : (replay ? 'Close the Book' : 'Onward');
    const b = button(label, done, 'seal big', app, part === 'before' && !replay ? 'bell' : 'click');
    foot.append(b);
    b.classList.add('pop');
  }
  function advance() {
    if (finished) return;
    if (revealing) { finishReveal(); return; }
    if (i < lines.length - 1) { app.audio.sfx('click'); app.haptic(5); show(i + 1); }
    else { const b = foot.querySelector('.btn'); if (b) { b.classList.remove('nudge'); void b.offsetWidth; b.classList.add('nudge'); } }
  }
  tableau.addEventListener('click', advance);
  speech.addEventListener('click', advance);
  body.addEventListener('click', (e) => { if (e.target === body) advance(); });

  // animation loop for the living portraits
  let raf = 0, last = 0, t0 = 0, running = true;
  function frame(ts) {
    if (!running) return;
    if (!last) { last = ts; t0 = ts; }
    const dt = Math.min(0.05, (ts - last) / 1000); last = ts;
    const t = (ts - t0) / 1000;
    for (const a of actors) a.update(dt, t);
    raf = requestAnimationFrame(frame);
  }
  function stop() { running = false; cancelAnimationFrame(raf); clearTimeout(revealTimer); }

  return {
    el: page,
    enter() {
      app.audio.music(part === 'after' ? (d.final ? 'title' : 'chapel') : (d.boss ? 'chapel' : 'map'), { fade: 1.4 });
      raf = requestAnimationFrame(frame);
      setTimeout(() => { if (!finished && lines.length) show(0); }, 380);
      if (!lines.length) showEnd();
    },
    leave() { stop(); },
  };
}
