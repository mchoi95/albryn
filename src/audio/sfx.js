// Sound effects. Each takes (E, t, opts) and plays on the SFX bus.
import { glassData, drumData, chimeData, bellData, crackleData, pluckData } from './dsp.js';
import { INSTRUMENTS } from './instruments.js';

const rr = (a) => (Math.random() * 2 - 1) * a;

// D Dorian ladder for combo chimes: D5 E5 F5 G5 A5 B5 C6 D6 ...
const DORIAN = [0, 2, 3, 5, 7, 9, 10];
export function comboMidi(n) {
  const k = Math.max(0, Math.min(n - 1, 15));
  return 74 + DORIAN[k % 7] + 12 * Math.floor(k / 7);
}

function buf(E, key, gen, t, vol, rate = 1, dest = null, rev = null) {
  const ctx = E.ctx;
  const b = E.buffer(key, gen);
  const s = ctx.createBufferSource();
  s.buffer = b;
  s.playbackRate.setValueAtTime(rate, t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(vol, t);
  s.connect(g).connect(dest || E.sfxCh.input);
  if (rev) {
    const sg = ctx.createGain();
    sg.gain.value = rev * (E.sfxTrim || 1);
    g.connect(sg).connect(E.sfxRev);
    E.sfxCh.reg(s, [g, sg]);
  } else E.sfxCh.reg(s, [g]);
  s.start(t);
  s.stop(t + b.duration / rate + 0.05);
  return { s, g };
}

function tone(E, t, o) {
  const ctx = E.ctx;
  const osc = ctx.createOscillator();
  if (o.wave) osc.setPeriodicWave(E.wave(o.wave, o.midi));
  else osc.type = o.type || 'sine';
  const f2 = o.f2 ?? o.f;
  osc.frequency.setValueAtTime(o.f, t);
  if (f2 !== o.f) {
    if (o.lin) osc.frequency.linearRampToValueAtTime(f2, t + (o.glide ?? o.dur));
    else osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + (o.glide ?? o.dur));
  }
  if (o.detune) osc.detune.value = o.detune;
  const g = ctx.createGain();
  const a = o.a ?? 0.005;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(o.vol, t + a);
  if (o.hold) g.gain.setValueAtTime(o.vol, t + a + o.hold);
  g.gain.setTargetAtTime(0, t + a + (o.hold || 0), (o.decay ?? o.dur) / 4);
  let node = osc;
  const extra = [g];
  if (o.filter) {
    const f = ctx.createBiquadFilter();
    f.type = o.filter;
    f.frequency.setValueAtTime(o.ff, t);
    if (o.ff2) f.frequency.exponentialRampToValueAtTime(o.ff2, t + (o.fglide ?? o.dur));
    f.Q.value = o.q ?? 1;
    osc.connect(f);
    node = f;
    extra.push(f);
  }
  node.connect(g).connect(E.sfxCh.input);
  if (o.rev) {
    const sg = ctx.createGain();
    sg.gain.value = o.rev * (E.sfxTrim || 1);
    g.connect(sg).connect(E.sfxRev);
    extra.push(sg);
  }
  const stop = t + a + (o.hold || 0) + (o.decay ?? o.dur) * 1.6 + 0.05;
  osc.start(t);
  osc.stop(stop);
  E.sfxCh.reg(osc, extra);
  return osc;
}

function noise(E, t, o) {
  const ctx = E.ctx;
  const s = ctx.createBufferSource();
  s.buffer = E.noise;
  const f = ctx.createBiquadFilter();
  f.type = o.type || 'bandpass';
  f.frequency.setValueAtTime(o.f, t);
  if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + (o.glide ?? o.dur));
  f.Q.value = o.q ?? 1;
  const g = ctx.createGain();
  const a = o.a ?? 0.005;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(o.vol, t + a);
  if (o.hold) g.gain.setValueAtTime(o.vol, t + a + o.hold);
  g.gain.setTargetAtTime(0, t + a + (o.hold || 0), (o.decay ?? o.dur) / 4);
  s.connect(f).connect(g).connect(E.sfxCh.input);
  const extra = [f, g];
  if (o.rev) {
    const sg = ctx.createGain();
    sg.gain.value = o.rev * (E.sfxTrim || 1);
    g.connect(sg).connect(E.sfxRev);
    extra.push(sg);
  }
  s.start(t, Math.random() * 1.2);
  s.stop(t + a + (o.hold || 0) + (o.decay ?? o.dur) * 1.6 + 0.05);
  E.sfxCh.reg(s, extra);
}

// play a music instrument on the sfx bus (for choir/bells/harp flourishes)
function inst(E, name, t, midi, dur, vel, rev = 0.5) {
  const I = INSTRUMENTS[name];
  const ch = E.sfxInstCh(name, rev);
  I.play(E, ch, t, midi, dur, vel * I.level * (E.sfxTrim || 1));
}

const glass = (E, t, vol, rate = 1, rev = 0.25) => {
  const v = (Math.random() * 6) | 0;
  return buf(E, 'crack' + v, (sr) => glassData(sr, 'crack', v), t, vol, rate, null, rev);
};
const chime = (E, t, midi, vol, rev = 0.35) => buf(E, 'chime:' + midi, (sr) => chimeData(sr, midi), t, vol, 1, null, rev);
const bell = (E, t, midi, vol, big = false, rev = 0.6) => buf(E, (big ? 'bellB:' : 'bell:') + midi, (sr) => bellData(sr, midi, big), t, vol, 1, null, rev);
const drum = (E, t, kind, vol, rate = 1, rev = 0.15) => buf(E, kind, (sr) => drumData(sr, kind), t, vol, rate, null, rev);
const pluck = (E, t, midi, vol, kind = 'harp', rev = 0.4) => buf(E, `${kind}:${midi}`, (sr) => pluckData(sr, midi, kind), t, vol, 1, null, rev);

function boom(E, t, vol, f0 = 90, f1 = 38, dur = 0.6) {
  tone(E, t, { f: f0, f2: f1, glide: dur * 0.6, dur, vol, a: 0.004 });
  noise(E, t, { type: 'lowpass', f: 400, f2: 80, dur: dur * 0.5, vol: vol * 0.5, q: 0.7 });
}

function whoosh(E, t, vol, f0, f1, dur, q = 1.2, rev = 0.3) {
  noise(E, t, { f: f0, f2: f1, glide: dur, dur: dur * 0.6, a: dur * 0.45, vol, q, rev });
}

const ELEMENT_CHORDS = [
  [62, 66, 69, 74], // ember: D major
  [62, 65, 69, 72], // tide: D minor 7
  [64, 67, 71, 76], // thorn: E minor
  [65, 69, 72, 77], // radiance: F major
  [64, 67, 70, 74], // gloam: E dim-ish
];

export const SFX = {
  pick(E, t) {
    chime(E, t, 93 + ((Math.random() * 3) | 0), 0.22, 0.2);
    drum(E, t, 'tick', 0.35, 1.1);
  },
  swap(E, t, o) {
    // soft glassy tick; rises gently with the drag so long routes feel alive, never shrill
    const n = (o.n || 0) % 12;
    const rate = 0.92 + (o.row ?? 2) * 0.025 + n * 0.012 + rr(0.03);
    drum(E, t, 'tick', 0.26, rate, 0.08);
  },
  drop(E, t) {
    drum(E, t, 'knock', 0.45, 1);
    drum(E, t, 'tick', 0.2, 0.8);
  },
  match(E, t, o) {
    const n = o.combo || 1;
    const m = comboMidi(n);
    const lift = Math.min(1, (n - 1) / 10);
    glass(E, t, 0.55 + lift * 0.15, 0.9 + Math.random() * 0.25 + lift * 0.2);
    chime(E, t + 0.008, m, 0.55);
    chime(E, t + 0.012, m + 7, 0.16 + lift * 0.14); // fifth above, brighter as combos climb
    if (n >= 5) chime(E, t + 0.02, m + 12, 0.1 + lift * 0.1);
    // warm glow thump under the crack
    tone(E, t, { f: 220, f2: 110, dur: 0.12, vol: 0.22 });
    const k = o.kind;
    if (k === 0) buf(E, 'crackle', (sr) => crackleData(sr, 0.6), t, 0.18, 1.3);
    else if (k === 1) for (let i = 0; i < 3; i++) tone(E, t + 0.02 + i * 0.03, { f: 500 + Math.random() * 500, f2: 1400 + Math.random() * 600, dur: 0.05, vol: 0.08 });
    else if (k === 2) drum(E, t, 'knock', 0.25, 0.8);
    else if (k === 3) chime(E, t + 0.03, m + 19, 0.1);
    else if (k === 4) tone(E, t, { f: 110, f2: 70, dur: 0.3, vol: 0.16 });
    else if (k === 5) pluck(E, t + 0.01, m - 12, 0.25, 'harp');
    else if (k === 6) noise(E, t, { type: 'lowpass', f: 700, f2: 200, dur: 0.25, vol: 0.2 });
  },
  erupt(E, t, o) {
    const n = o.n || 7;
    const s = Math.min(1, Math.max(0.35, (n - 5) / 6));
    whoosh(E, t, 0.5 * s, 300, 5000, 0.7, 0.8, 0.4);
    boom(E, t + 0.45, 0.8 * s, 80, 30, 1.2);
    buf(E, 'shatter0', (sr) => glassData(sr, 'shatter', 0), t + 0.45, 0.45 * s, 1, null, 0.4);
    const ch = n >= 10 ? [62, 69, 74, 78, 81] : [62, 69, 74, 78];
    ch.forEach((m) => inst(E, 'choirStab', t + 0.45, m, 1.4, 0.55 * s, 0.7));
    bell(E, t + 0.45, 74, 0.5 * s);
    if (n >= 10) bell(E, t + 0.5, 81, 0.35);
  },
  attack(E, t, o) {
    const k = o.kind ?? 0;
    if (k === 0) {
      noise(E, t, { type: 'lowpass', f: 500, f2: 2600, glide: 0.15, dur: 0.35, a: 0.03, vol: 0.4, q: 2 });
      buf(E, 'crackle', (sr) => crackleData(sr, 0.6), t, 0.35, 1);
      tone(E, t, { f: 90, f2: 60, dur: 0.3, vol: 0.2 });
    } else if (k === 1) {
      noise(E, t, { f: 900, f2: 2600, glide: 0.08, dur: 0.3, a: 0.01, vol: 0.4, q: 1.2 });
      for (let i = 0; i < 5; i++) tone(E, t + 0.04 + Math.random() * 0.15, { f: 400 + Math.random() * 400, f2: 1300 + Math.random() * 900, glide: 0.04, dur: 0.06, vol: 0.12 });
    } else if (k === 2) {
      // bowstring whip, a wooden thock and a rustle of leaves
      noise(E, t, { f: 1500, f2: 5200, glide: 0.12, dur: 0.16, a: 0.05, vol: 0.4, q: 1.4 });
      drum(E, t + 0.06, 'knock', 0.55, 0.7);
      tone(E, t + 0.06, { f: 170, f2: 105, dur: 0.16, vol: 0.35 });
      noise(E, t + 0.08, { type: 'highpass', f: 3500, dur: 0.28, a: 0.03, vol: 0.12 });
    } else if (k === 3) {
      [84, 88, 91, 96].forEach((m, i) => chime(E, t + i * 0.03, m, 0.22, 0.5));
      noise(E, t, { type: 'highpass', f: 6000, dur: 0.3, a: 0.05, vol: 0.12, rev: 0.4 });
    } else {
      tone(E, t, { f: 140, f2: 55, dur: 0.4, a: 0.12, vol: 0.4 });
      tone(E, t, { f: 147, f2: 58, dur: 0.4, a: 0.12, vol: 0.25 });
      noise(E, t, { type: 'lowpass', f: 300, f2: 900, glide: 0.2, dur: 0.35, a: 0.15, vol: 0.3, rev: 0.3 });
    }
  },
  hit(E, t, o) {
    const big = !!o.big, crit = !!o.crit;
    boom(E, t, big ? 0.7 : 0.45, big ? 110 : 140, big ? 40 : 60, big ? 0.5 : 0.25);
    glass(E, t, big ? 0.6 : 0.42, (big ? 0.8 : 1) + Math.random() * 0.2);
    if (big) buf(E, 'shatter1', (sr) => glassData(sr, 'shatter', 1), t, 0.25, 1.15, null, 0.3);
    if (crit) {
      chime(E, t + 0.01, 98, 0.3, 0.5);
      chime(E, t + 0.05, 105, 0.18, 0.5);
    }
    const k = o.kind;
    if (k === 0) buf(E, 'crackle', (sr) => crackleData(sr, 0.6), t, 0.2, 1.1);
    if (k === 1) noise(E, t, { f: 1800, dur: 0.12, vol: 0.15, q: 1 });
  },
  enemyAttack(E, t, o) {
    const h = !!o.heavy;
    whoosh(E, t, h ? 0.4 : 0.28, 200, h ? 1200 : 1800, h ? 0.35 : 0.2, 1);
    const ti = t + (h ? 0.32 : 0.18);
    boom(E, ti, h ? 0.95 : 0.7, h ? 80 : 110, h ? 28 : 45, h ? 0.9 : 0.5);
    drum(E, ti, 'big', h ? 0.7 : 0.45, h ? 0.85 : 1.1);
    noise(E, ti, { type: 'lowpass', f: 1800, f2: 300, dur: 0.3, vol: h ? 0.35 : 0.2 });
  },
  hurt(E, t) {
    boom(E, t, 0.45, 120, 50, 0.3);
    noise(E, t, { type: 'bandpass', f: 600, f2: 250, dur: 0.25, vol: 0.25, q: 2 });
  },
  heal(E, t) {
    const notes = [74, 76, 78, 81, 83, 86, 88, 90];
    notes.forEach((m, i) => pluck(E, t + i * 0.045, m, 0.32 - i * 0.015, 'harp', 0.55));
    noise(E, t, { type: 'highpass', f: 7000, dur: 0.6, a: 0.2, vol: 0.08, rev: 0.6 });
    [74, 78, 81].forEach((m) => inst(E, 'choirO', t, m, 0.9, 0.35, 0.7));
  },
  skill(E, t, o) {
    const ch = ELEMENT_CHORDS[o.kind ?? 3] || ELEMENT_CHORDS[3];
    whoosh(E, t, 0.3, 200, 3000, 0.8, 0.8, 0.4);
    ch.forEach((m, i) => inst(E, 'choir', t + 0.05 + i * 0.02, m, 1.8, 0.6, 0.75));
    inst(E, 'choirO', t + 0.05, ch[0] - 12, 1.8, 0.5, 0.7);
    ch.forEach((m, i) => bell(E, t + 0.35 + i * 0.11, m + 12, 0.28, false, 0.6));
    boom(E, t + 0.3, 0.4, 90, 40, 0.8);
  },
  ward(E, t) {
    tone(E, t, { f: 440, dur: 1.0, a: 0.15, vol: 0.18, rev: 0.6 });
    tone(E, t, { f: 443.5, dur: 1.0, a: 0.15, vol: 0.18, rev: 0.6 });
    tone(E, t, { f: 660, dur: 0.8, a: 0.2, vol: 0.08, rev: 0.6 });
    bell(E, t, 81, 0.25);
    noise(E, t, { type: 'highpass', f: 5000, dur: 0.6, a: 0.15, vol: 0.06, rev: 0.5 });
  },
  bind(E, t) {
    for (let i = 0; i < 4; i++) drum(E, t + i * 0.07 + rr(0.01), 'clank', 0.35 - i * 0.05, 0.85 + Math.random() * 0.3, 0.3);
    boom(E, t + 0.28, 0.35, 100, 50, 0.3);
  },
  blight(E, t) {
    tone(E, t, { type: 'sawtooth', f: 220, f2: 90, dur: 0.6, a: 0.05, vol: 0.12, filter: 'lowpass', ff: 900, ff2: 250, q: 4 });
    tone(E, t, { type: 'sawtooth', f: 226, f2: 86, dur: 0.6, a: 0.05, vol: 0.1, filter: 'lowpass', ff: 900, ff2: 250, q: 4 });
    for (let i = 0; i < 4; i++) tone(E, t + 0.1 + i * 0.09, { f: 200 + Math.random() * 150, f2: 500, glide: 0.05, dur: 0.07, vol: 0.08 });
  },
  monsterDie(E, t) {
    buf(E, 'shatter' + ((Math.random() * 2) | 0), (sr) => glassData(sr, 'shatter', 2), t, 0.7, 0.95 + Math.random() * 0.1, null, 0.4);
    boom(E, t, 0.55, 100, 35, 0.8);
    [86, 81, 77, 74].forEach((m, i) => chime(E, t + 0.08 + i * 0.07, m, 0.2, 0.5));
  },
  bossDie(E, t) {
    buf(E, 'bigshatter', (sr) => glassData(sr, 'bigshatter', 3), t, 0.85, 0.9, null, 0.5);
    buf(E, 'shatter0', (sr) => glassData(sr, 'shatter', 0), t + 0.3, 0.5, 0.7, null, 0.5);
    boom(E, t, 0.95, 70, 25, 2.0);
    drum(E, t, 'big', 0.8, 0.8, 0.4);
    bell(E, t + 0.2, 50, 0.7, true);
    bell(E, t + 0.25, 62, 0.4, false);
    [62, 66, 69, 74, 78].forEach((m) => inst(E, 'choir', t + 0.3, m, 3.0, 0.5, 0.8));
  },
  roar(E, t, o) {
    const s = Math.max(0, Math.min(1, o.size ?? 0.5));
    const dur = 0.9 + s * 1.6;
    const f0 = 140 - s * 90, f1 = f0 * 0.6;
    const ctx = E.ctx;
    // growl source: two detuned saws + noise, amplitude rattled at ~25Hz
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.55, t + 0.12 + s * 0.2);
    g.gain.setValueAtTime(0.55, t + dur * 0.55);
    g.gain.linearRampToValueAtTime(0, t + dur);
    const rattle = ctx.createGain();
    rattle.gain.value = 0.6;
    const lfo = ctx.createOscillator();
    lfo.frequency.setValueAtTime(28 - s * 8, t);
    const lg = ctx.createGain();
    lg.gain.value = 0.4;
    lfo.connect(lg).connect(rattle.gain);
    const f1a = ctx.createBiquadFilter(), f2a = ctx.createBiquadFilter(), f3a = ctx.createBiquadFilter();
    f1a.type = f2a.type = f3a.type = 'bandpass';
    f1a.Q.value = 4; f2a.Q.value = 5; f3a.Q.value = 6;
    f1a.frequency.setValueAtTime(500 - s * 150, t);
    f1a.frequency.linearRampToValueAtTime(320 - s * 100, t + dur);
    f2a.frequency.setValueAtTime(1100 - s * 300, t);
    f2a.frequency.linearRampToValueAtTime(700 - s * 200, t + dur);
    f3a.frequency.setValueAtTime(2400 - s * 600, t);
    const mix = ctx.createGain();
    mix.gain.value = 1.4;
    const srcs = [];
    for (const d of [0, 9, -13]) {
      const o2 = ctx.createOscillator();
      o2.type = 'sawtooth';
      o2.frequency.setValueAtTime(f0 * 0.85, t);
      o2.frequency.linearRampToValueAtTime(f0, t + 0.15);
      o2.frequency.exponentialRampToValueAtTime(f1, t + dur);
      o2.detune.value = d;
      o2.connect(rattle);
      srcs.push(o2);
    }
    const n = ctx.createBufferSource();
    n.buffer = E.noise;
    const ng = ctx.createGain();
    ng.gain.value = 0.5;
    n.connect(ng).connect(rattle);
    srcs.push(n);
    rattle.connect(f1a); rattle.connect(f2a); rattle.connect(f3a);
    f1a.connect(mix); f2a.connect(mix); f3a.connect(mix);
    mix.connect(g);
    g.connect(E.sfxCh.input);
    const sg = ctx.createGain();
    sg.gain.value = 0.4 + s * 0.4;
    g.connect(sg).connect(E.sfxRev);
    const stop = t + dur + 0.1;
    for (const x of srcs) { x.start(t); x.stop(stop); }
    lfo.start(t); lfo.stop(stop);
    E.sfxCh.reg(srcs[0], [g, rattle, lg, f1a, f2a, f3a, mix, sg, ng]);
    for (const x of srcs.slice(1)) E.sfxCh.reg(x, []);
    E.sfxCh.reg(lfo, []);
    // sub-bass body for the big ones
    tone(E, t, { f: 55 - s * 15, f2: 35 - s * 8, dur: dur, a: 0.2, hold: dur * 0.4, decay: dur * 0.5, vol: 0.2 + s * 0.35 });
    if (s > 0.6) drum(E, t, 'big', 0.5 * s, 0.7, 0.5);
  },
  bell(E, t) {
    bell(E, t, 50, 0.85, true, 0.7);
  },
  timerTick(E, t) {
    drum(E, t, 'knock', 0.32, 1.6);
  },
  timerEnd(E, t) {
    drum(E, t, 'knock', 0.4, 1.2);
    drum(E, t + 0.08, 'knock', 0.35, 0.9);
  },
  click(E, t) {
    drum(E, t, 'knock', 0.3, 1.25, 0.05);
    noise(E, t, { f: 3000, dur: 0.03, vol: 0.06, q: 0.8 });
  },
  page(E, t) {
    noise(E, t, { f: 1200, f2: 4200, glide: 0.22, dur: 0.18, a: 0.08, vol: 0.22, q: 0.7 });
    noise(E, t + 0.12, { type: 'highpass', f: 2500, dur: 0.12, a: 0.03, vol: 0.12 });
  },
  summon(E, t) {
    const notes = [62, 64, 65, 67, 69, 71, 72, 74, 76, 77, 79, 81];
    let tt = t;
    notes.forEach((m, i) => {
      bell(E, tt, m, 0.22 + i * 0.012, false, 0.6);
      tt += 0.22 * Math.pow(0.88, i);
    });
    [50, 57, 62].forEach((m) => inst(E, 'choirO', t, m, tt - t + 0.3, 0.45, 0.7));
    [62, 69, 74].forEach((m) => inst(E, 'choir', t + 0.8, m, tt - t - 0.5, 0.45, 0.7));
    whoosh(E, t + 0.4, 0.3, 200, 4000, tt - t, 0.9, 0.5);
  },
  reveal(E, t) {
    boom(E, t, 0.7, 90, 35, 1.0);
    bell(E, t, 74, 0.5);
    bell(E, t + 0.01, 81, 0.3);
    [62, 66, 69, 74, 78].forEach((m) => inst(E, 'choirStab', t, m, 1.6, 0.55, 0.8));
    noise(E, t, { type: 'highpass', f: 6000, dur: 1.2, a: 0.02, vol: 0.12, rev: 0.6 });
    buf(E, 'shatter1', (sr) => glassData(sr, 'shatter', 1), t, 0.35, 1.2, null, 0.4);
  },
  levelup(E, t) {
    [74, 78, 81, 86].forEach((m, i) => chime(E, t + i * 0.08, m, 0.38, 0.5));
    chime(E, t + 0.32, 90, 0.25, 0.6);
  },
  evolve(E, t) {
    [50, 57, 62, 66, 69].forEach((m) => inst(E, 'organ', t, m, 2.6, 0.5, 0.7));
    [62, 66, 69, 74, 78].forEach((m) => inst(E, 'choir', t + 0.1, m, 2.6, 0.5, 0.8));
    [74, 78, 81, 86, 90, 93].forEach((m, i) => bell(E, t + 0.4 + i * 0.12, m, 0.24, false, 0.6));
    boom(E, t, 0.7, 70, 30, 1.6);
    whoosh(E, t, 0.3, 200, 6000, 1.2, 0.8, 0.5);
  },
  coin(E, t) {
    chime(E, t, 95, 0.28, 0.3);
    chime(E, t + 0.07, 100, 0.25, 0.3);
  },
  error(E, t) {
    tone(E, t, { type: 'square', f: 220, dur: 0.1, vol: 0.06, filter: 'lowpass', ff: 900 });
    tone(E, t + 0.12, { type: 'square', f: 175, dur: 0.14, vol: 0.06, filter: 'lowpass', ff: 900 });
  },
};

