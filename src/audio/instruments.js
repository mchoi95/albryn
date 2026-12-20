// Instruments: buffer-based (strings, bells, drums) and realtime voices (recorder, shawm,
// hurdy-gurdy, sackbut, organ, choir). Each play() schedules one note on a channel.
import { mtof, pluckData, bellData, chimeData, drumData } from './dsp.js';

const r = (a) => (Math.random() * 2 - 1) * a;

// ── Periodic waves (one oscillator gives a full instrument timbre) ──
function formantAmp(f, formants) {
  let s = 0;
  for (const [F, a, B] of formants) {
    const x = (f - F) / B;
    s += a / (1 + x * x);
  }
  return s;
}
const VOWELS = {
  a: [[730, 1, 110], [1090, 0.55, 120], [2440, 0.28, 170], [3300, 0.12, 250]],
  o: [[430, 1, 90], [820, 0.5, 110], [2400, 0.12, 180], [3200, 0.05, 250]],
  u: [[320, 1, 80], [800, 0.3, 120], [2250, 0.06, 200]],
};
export function makeWave(ctx, key, midi) {
  const f0 = mtof(midi || 60);
  const nyq = ctx.sampleRate * 0.45;
  let H = 48;
  const real = new Float32Array(H + 1), imag = new Float32Array(H + 1);
  const set = (k, a) => { if (k <= H && k * f0 < nyq) imag[k] = a; };
  if (key === 'recorder') {
    [1, 0.06, 0.16, 0.025, 0.045, 0.012, 0.015].forEach((a, i) => set(i + 1, a));
  } else if (key === 'organ') {
    // principal 8' + octave 4' + twelfth + fifteenth + a little mixture
    const h = { 1: 1, 2: 0.62, 3: 0.32, 4: 0.42, 5: 0.08, 6: 0.18, 8: 0.2, 10: 0.04, 12: 0.07, 16: 0.04 };
    for (const k in h) set(+k, h[k]);
  } else if (key === 'pedal') {
    const h = { 1: 1, 2: 0.55, 3: 0.18, 4: 0.2, 6: 0.05, 8: 0.05 };
    for (const k in h) set(+k, h[k]);
  } else if (key.startsWith('choir')) {
    const v = VOWELS[key.slice(5)] || VOWELS.a;
    for (let k = 1; k <= H; k++) set(k, (1 / Math.pow(k, 0.9)) * (0.04 + formantAmp(k * f0, v)));
  } else if (key === 'shawm') {
    const F = [[1150, 1, 260], [2650, 0.55, 420], [3900, 0.22, 600]];
    for (let k = 1; k <= H; k++) set(k, (1 / Math.pow(k, 0.55)) * (0.18 + formantAmp(k * f0, F)));
  } else if (key === 'gurdy') {
    const F = [[290, 0.8, 90], [520, 0.6, 140], [1150, 0.7, 260], [2600, 0.35, 500]];
    for (let k = 1; k <= H; k++) set(k, (1 / k) * (0.25 + formantAmp(k * f0, F)) * (k % 2 ? 1 : 0.8));
  }
  return ctx.createPeriodicWave(real, imag);
}

// Envelope: linear attack, exponential settle to sustain, exponential release. Returns end time.
function env(g, t, a, peak, sus, end, rel, dTau = 0.12) {
  g.setValueAtTime(0, t);
  g.linearRampToValueAtTime(peak, t + a);
  const e = Math.max(t + a + 0.002, end);
  if (sus !== 1) g.setTargetAtTime(peak * sus, t + a, dTau);
  g.setTargetAtTime(0, e, rel / 4);
  return e + rel * 1.5;
}

function osc(ctx, wave, f, t, stop) {
  const o = ctx.createOscillator();
  if (typeof wave === 'string') o.type = wave;
  else o.setPeriodicWave(wave);
  o.frequency.setValueAtTime(f, t);
  o.start(t);
  o.stop(stop);
  return o;
}

function playBuffer(E, ch, buf, t, gain, rate = 1, dur = null) {
  const ctx = E.ctx;
  const s = ctx.createBufferSource();
  s.buffer = buf;
  s.playbackRate.setValueAtTime(rate, t);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gain, t);
  s.connect(g).connect(ch.input);
  s.start(t);
  let stop = t + buf.duration / rate + 0.02;
  if (dur != null) {
    // damp the string/bell when the written note ends (keeps fast passages clean)
    const end = t + dur;
    if (end < stop - 0.1) {
      g.gain.setTargetAtTime(0, end, 0.09);
      stop = end + 0.5;
    }
  }
  s.stop(stop);
  ch.reg(s, [g]);
  return s;
}

// ── Pluck family ──
function pluck(kind, damp) {
  return {
    play(E, ch, t, midi, dur, vel) {
      const buf = E.buffer(`${kind}:${midi}`, (sr) => pluckData(sr, midi, kind));
      playBuffer(E, ch, buf, t, vel, 1, damp ? Math.max(dur * damp, 0.25) : null);
    },
  };
}

function bodyChain(E, eq) {
  const ctx = E.ctx;
  const nodes = eq.map(([type, f, q, gain]) => {
    const b = ctx.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    if (gain != null) b.gain.value = gain;
    return b;
  });
  for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]);
  return { input: nodes[0], output: nodes[nodes.length - 1] };
}

// ── Recorder: soft flute tone, breath noise, chiff, delayed vibrato ──
const recorder = {
  play(E, ch, t, midi, dur, vel) {
    const ctx = E.ctx, f = mtof(midi);
    const end = t + dur * 0.97;
    const stop = end + 0.2;
    const o = osc(ctx, E.wave('recorder'), f, t, stop);
    o.detune.setValueAtTime(-18, t);
    o.detune.linearRampToValueAtTime(0, t + 0.045);
    const g = ctx.createGain();
    env(g.gain, t, 0.035, vel, 0.82, end, 0.08, 0.15);
    o.connect(g).connect(ch.input);
    const nodes = [g];
    if (dur > 0.35) {
      const l = ctx.createOscillator();
      l.frequency.value = 4.6 + Math.random() * 0.8;
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(0, t + 0.22);
      lg.gain.linearRampToValueAtTime(11, t + Math.min(dur, 0.7));
      l.connect(lg).connect(o.detune);
      l.start(t);
      l.stop(stop);
      nodes.push(lg);
      ch.reg(l, []);
    }
    // breath + chiff
    const n = ctx.createBufferSource();
    n.buffer = E.noise;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(9000, f * 2.2);
    bp.Q.value = 1.4;
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0, t);
    ng.gain.linearRampToValueAtTime(vel * 0.32, t + 0.012);
    ng.gain.setTargetAtTime(vel * 0.05, t + 0.014, 0.03);
    ng.gain.setTargetAtTime(0, end, 0.03);
    n.connect(bp).connect(ng).connect(ch.input);
    n.start(t, Math.random() * 1.5);
    n.stop(stop);
    ch.reg(o, nodes);
    ch.reg(n, [bp, ng]);
  },
};

// ── Shawm (double reed): nasal formant wave, quick attack, light vibrato ──
const shawm = {
  play(E, ch, t, midi, dur, vel) {
    const ctx = E.ctx, f = mtof(midi);
    const end = t + dur * 0.95, stop = end + 0.25;
    const o = osc(ctx, E.wave('shawm', midi), f, t, stop);
    const o2 = osc(ctx, E.wave('shawm', midi), f, t, stop);
    o2.detune.value = 3;
    o.detune.setValueAtTime(-33, t);
    o.detune.linearRampToValueAtTime(-3, t + 0.05);
    const g = ctx.createGain();
    env(g.gain, t, 0.025, vel * 0.55, 0.85, end, 0.07, 0.1);
    o.connect(g);
    o2.connect(g);
    g.connect(ch.input);
    if (dur > 0.4) {
      const l = ctx.createOscillator();
      l.frequency.value = 5.4;
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(8, t + 0.5);
      l.connect(lg).connect(o.detune);
      l.start(t);
      l.stop(stop);
      ch.reg(l, [lg]);
    }
    ch.reg(o, [g]);
    ch.reg(o2, []);
  },
};

// ── Hurdy-gurdy drone: bowed wheel tone with slow swell and gentle wheel flutter ──
const gurdy = {
  play(E, ch, t, midi, dur, vel) {
    const ctx = E.ctx, f = mtof(midi);
    const end = t + dur, stop = end + 0.6;
    const o = osc(ctx, E.wave('gurdy', midi), f, t, stop);
    const o2 = osc(ctx, E.wave('gurdy', midi), f * 1.0025, t, stop);
    const g = ctx.createGain();
    env(g.gain, t, 0.18, vel * 0.5, 1, end, 0.4);
    const trem = ctx.createOscillator();
    trem.frequency.value = 5.8;
    const tg = ctx.createGain();
    tg.gain.value = vel * 0.04;
    trem.connect(tg).connect(g.gain);
    trem.start(t);
    trem.stop(stop);
    o.connect(g);
    o2.connect(g);
    g.connect(ch.input);
    ch.reg(o, [g]);
    ch.reg(o2, []);
    ch.reg(trem, [tg]);
  },
};

// ── Sackbut / horn: brassy saw with a filter that opens on the attack ──
const horn = {
  play(E, ch, t, midi, dur, vel) {
    const ctx = E.ctx, f = mtof(midi);
    const end = t + dur * 0.96, stop = end + 0.35;
    const o = osc(ctx, 'sawtooth', f, t, stop);
    const o2 = osc(ctx, 'sawtooth', f, t, stop);
    o2.detune.value = 3.5;
    o.detune.setValueAtTime(-43, t);
    o.detune.linearRampToValueAtTime(-3.5, t + 0.06);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 0.9;
    const base = Math.min(f * 2.2, 3000), open = Math.min(f * (4 + 4 * vel), 7000);
    lp.frequency.setValueAtTime(base * 0.6, t);
    lp.frequency.linearRampToValueAtTime(open, t + 0.07);
    lp.frequency.setTargetAtTime(base * 1.6, t + 0.08, 0.25);
    lp.frequency.setTargetAtTime(base * 0.7, end, 0.1);
    const g = ctx.createGain();
    env(g.gain, t, 0.04, vel * 0.42, 0.8, end, 0.12, 0.2);
    o.connect(lp);
    o2.connect(lp);
    lp.connect(g).connect(ch.input);
    ch.reg(o, [lp, g]);
    ch.reg(o2, []);
  },
};

// ── Positive organ ──
function organVoice(waveKey, level) {
  return {
    play(E, ch, t, midi, dur, vel) {
      const ctx = E.ctx, f = mtof(midi);
      const end = t + dur * 0.98, stop = end + 0.3;
      const o = osc(ctx, E.wave(waveKey), f, t, stop);
      const o2 = osc(ctx, E.wave(waveKey), f, t, stop);
      o.detune.value = -1.75;
      o2.detune.value = 1.75; // two ranks slightly apart
      const g = ctx.createGain();
      env(g.gain, t, 0.02, vel * level, 1, end, 0.12);
      o.connect(g);
      o2.connect(g);
      g.connect(ch.input);
      // pipe chiff
      const n = ctx.createBufferSource();
      n.buffer = E.noise;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = Math.min(8000, f * 4);
      bp.Q.value = 3;
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0, t);
      ng.gain.linearRampToValueAtTime(vel * 0.08, t + 0.008);
      ng.gain.setTargetAtTime(0, t + 0.01, 0.02);
      n.connect(bp).connect(ng).connect(ch.input);
      n.start(t, Math.random());
      n.stop(t + 0.15);
      ch.reg(o, [g]);
      ch.reg(o2, []);
      ch.reg(n, [bp, ng]);
    },
  };
}

// ── Choir: three detuned singers per note with vowel-formant spectra ──
function choirVoice(vowel, attack = 0.35) {
  return {
    play(E, ch, t, midi, dur, vel) {
      const ctx = E.ctx, f = mtof(midi);
      const end = t + dur, stop = end + 1.2;
      const g = ctx.createGain();
      env(g.gain, t, Math.min(attack, dur * 0.6), vel * 0.36, 1, end, 0.8);
      const w = E.wave('choir' + vowel, midi);
      const det = [-11, 2, 12];
      det.forEach((d, i) => {
        const o = osc(ctx, w, f, t + i * 0.012, stop);
        o.detune.value = d + r(3);
        o.connect(g);
        ch.reg(o, i === 0 ? [g] : []);
      });
      // a slow shared vibrato drifting the pitch
      const l = ctx.createOscillator();
      l.frequency.value = 4.2 + Math.random();
      const lg = ctx.createGain();
      lg.gain.setValueAtTime(0, t);
      lg.gain.linearRampToValueAtTime(vel * 0.03, t + 0.6);
      l.connect(lg).connect(g.gain);
      l.start(t);
      l.stop(stop);
      ch.reg(l, [lg]);
      g.connect(ch.input);
    },
  };
}

function bufInst(kind, gen, rateJitter = 0.015) {
  return {
    play(E, ch, t, midi, dur, vel) {
      const buf = E.buffer(kind, gen);
      playBuffer(E, ch, buf, t, vel, 1 + r(rateJitter));
    },
  };
}

function bellInst(big) {
  return {
    play(E, ch, t, midi, dur, vel) {
      const buf = E.buffer(`bell${big ? 'B' : ''}:${midi}`, (sr) => bellData(sr, midi, big));
      playBuffer(E, ch, buf, t, vel);
    },
  };
}

const chime = {
  play(E, ch, t, midi, dur, vel) {
    const buf = E.buffer(`chime:${midi}`, (sr) => chimeData(sr, midi));
    playBuffer(E, ch, buf, t, vel);
  },
};

// level = loudness calibration so every instrument at vel 1 sits at a similar RMS.
export const INSTRUMENTS = {
  lute: { ...pluck('lute', 1.6), level: 1.5, rev: 0.25, chain: (E) => bodyChain(E, [['peaking', 210, 1.1, 4], ['peaking', 2400, 1.2, 2.5], ['lowpass', 6500, 0.7]]) },
  harp: { ...pluck('harp', 0), level: 1.6, rev: 0.4, chain: (E) => bodyChain(E, [['peaking', 320, 0.8, 2], ['lowpass', 8500, 0.6]]) },
  dulcimer: { ...pluck('dulcimer', 0), level: 1.3, rev: 0.35, chain: (E) => bodyChain(E, [['highpass', 160, 0.7], ['peaking', 3000, 1, 2]]) },
  recorder: { ...recorder, level: 0.48, rev: 0.35, chain: (E) => bodyChain(E, [['lowpass', 7000, 0.6]]) },
  shawm: { ...shawm, level: 0.75, rev: 0.3, chain: (E) => bodyChain(E, [['highpass', 180, 0.7], ['lowpass', 6000, 0.7]]) },
  gurdy: { ...gurdy, level: 0.28, rev: 0.3, chain: (E) => bodyChain(E, [['highpass', 70, 0.7], ['lowpass', 3800, 0.6]]) },
  horn: { ...horn, level: 0.8, rev: 0.35, chain: (E) => bodyChain(E, [['highpass', 60, 0.7], ['peaking', 1200, 0.8, 2]]) },
  organ: { ...organVoice('organ', 0.32), level: 0.55, rev: 0.5, chain: (E) => bodyChain(E, [['lowpass', 7500, 0.6]]) },
  pedal: { ...organVoice('pedal', 0.5), level: 0.4, rev: 0.45, chain: (E) => bodyChain(E, [['lowpass', 1800, 0.6]]) },
  choir: { ...choirVoice('a'), level: 0.7, rev: 0.6, chain: (E) => bodyChain(E, [['highpass', 90, 0.7], ['lowpass', 6000, 0.6]]) },
  choirO: { ...choirVoice('o', 0.5), level: 0.8, rev: 0.65, chain: (E) => bodyChain(E, [['highpass', 80, 0.7], ['lowpass', 5000, 0.6]]) },
  choirStab: { ...choirVoice('a', 0.05), level: 0.75, rev: 0.6, chain: (E) => bodyChain(E, [['highpass', 100, 0.7]]) },
  bell: { ...bellInst(false), level: 0.9, rev: 0.55, chain: null },
  bigbell: { ...bellInst(true), level: 1.0, rev: 0.6, chain: null },
  chime: { ...chime, level: 0.35, rev: 0.5, chain: null },
  frame: { ...bufInst('frame', (sr) => drumData(sr, 'frame')), level: 1.0, rev: 0.2, chain: null },
  tabor: { ...bufInst('tabor', (sr) => drumData(sr, 'tabor')), level: 1.4, rev: 0.2, chain: null },
  big: { ...bufInst('big', (sr) => drumData(sr, 'big'), 0.01), level: 0.65, rev: 0.3, chain: null },
  naker: { ...bufInst('naker', (sr) => drumData(sr, 'naker')), level: 0.9, rev: 0.2, chain: null },
  cymbal: { ...bufInst('cymbal', (sr) => drumData(sr, 'cymbal'), 0.01), level: 0.8, rev: 0.4, chain: null },
  anvil: { ...bufInst('anvil', (sr) => drumData(sr, 'anvil'), 0.01), level: 0.55, rev: 0.35, chain: null },
  tamb: { ...bufInst('tamb', (sr) => drumData(sr, 'tamb'), 0.04), level: 0.7, rev: 0.15, chain: null },
};

export { playBuffer, env, osc };
