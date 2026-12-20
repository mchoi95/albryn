// Offline sample synthesis in plain JS: Karplus-Strong strings, bells, chimes, drums,
// glass cracks and a cathedral impulse response. Everything is generated once and cached.

export const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
const TAU = Math.PI * 2;
const rnd = () => Math.random() * 2 - 1;

function fadeEdges(out, sr, inMs = 0.5, outMs = 40) {
  const a = Math.max(1, Math.floor((sr * inMs) / 1000));
  for (let i = 0; i < a && i < out.length; i++) out[i] *= i / a;
  const b = Math.max(1, Math.floor((sr * outMs) / 1000));
  for (let i = 0; i < b && i < out.length; i++) out[out.length - 1 - i] *= i / b;
}

function normalize(out, peak = 0.9) {
  let m = 0;
  for (let i = 0; i < out.length; i++) m = Math.max(m, Math.abs(out[i]));
  if (m > 0) {
    const k = peak / m;
    for (let i = 0; i < out.length; i++) out[i] *= k;
  }
  return out;
}

// ── Karplus–Strong plucked string with allpass fine tuning and pluck-position comb ──
function ksString(sr, f, out, amp, t60, bright, pos) {
  const P = sr / f;
  let N = Math.floor(P - 0.6);
  if (N < 2) N = 2;
  const D = P - 0.5 - N;
  const C = (1 - D) / (1 + D);
  const g = Math.pow(10, (-3 * (P / sr)) / t60);
  const buf = new Float32Array(N);
  const tmp = new Float32Array(N);
  let lp = 0;
  for (let i = 0; i < N; i++) {
    lp += bright * (rnd() - lp);
    tmp[i] = lp;
  }
  const M = Math.max(1, Math.round(N * pos));
  let mean = 0;
  for (let i = 0; i < N; i++) {
    buf[i] = tmp[i] - (i >= M ? tmp[i - M] : 0) * 0.92;
    mean += buf[i];
  }
  mean /= N;
  let pk = 0;
  for (let i = 0; i < N; i++) {
    buf[i] -= mean;
    pk = Math.max(pk, Math.abs(buf[i]));
  }
  for (let i = 0; i < N; i++) buf[i] /= pk || 1;
  let p = 0, prev = 0, ax = 0, ay = 0;
  for (let n = 0; n < out.length; n++) {
    const cur = buf[p];
    const avg = 0.5 * (cur + prev);
    prev = cur;
    const ap = C * avg + ax - C * ay;
    ax = avg;
    ay = ap;
    buf[p] = ap * g;
    out[n] += cur * amp;
    if (++p === N) p = 0;
  }
}

export function pluckData(sr, midi, kind) {
  const f = mtof(midi);
  let dur, t60, bright, pos, courses;
  if (kind === 'harp') {
    t60 = Math.max(0.9, 4.2 - (midi - 40) * 0.07);
    dur = Math.min(4.5, t60 * 1.1 + 0.3);
    bright = 0.55; pos = 0.42; courses = [0];
  } else if (kind === 'dulcimer') {
    t60 = Math.max(0.8, 2.6 - (midi - 50) * 0.04);
    dur = t60 + 0.3; bright = 0.85; pos = 0.12; courses = [-2.25, 2.25];
  } else {
    // lute: paired courses, plucked near the bridge
    t60 = Math.max(0.6, 2.2 - (midi - 40) * 0.035);
    dur = Math.min(3, t60 + 0.4); bright = 0.62; pos = 0.16; courses = [-1.75, 1.75];
  }
  const out = new Float32Array(Math.floor(sr * dur));
  for (const c of courses) ksString(sr, f * Math.pow(2, c / 1200), out, 1 / courses.length, t60, bright, pos);
  fadeEdges(out, sr, 0.3, 60);
  return normalize(out, 0.8);
}

// ── Additive partial synthesis (bells, chimes, metal) using rotating phasors ──
function addPartials(out, sr, f0, partials, startSample = 0) {
  for (const p of partials) {
    const f = f0 * p.r;
    if (f >= sr * 0.45) continue;
    const w = (TAU * f) / sr;
    const cw = Math.cos(w), sw = Math.sin(w);
    let re = 1, im = 0;
    const dec = Math.pow(10, -3 / (p.t60 * sr));
    let a = p.a;
    const att = Math.max(1, Math.floor((p.att || 0.002) * sr));
    for (let n = startSample; n < out.length; n++) {
      const k = n - startSample;
      const e = k < att ? k / att : 1;
      out[n] += im * a * e;
      const nr = re * cw - im * sw;
      im = re * sw + im * cw;
      re = nr;
      a *= dec;
      if (a < 1e-5) break;
    }
  }
}

export function bellData(sr, midi, big = false) {
  const f = mtof(midi);
  const L = big ? 7 : 4.2;
  const out = new Float32Array(Math.floor(sr * L));
  const s = big ? 1.4 : 1;
  const P = [
    { r: 0.5, a: 0.55, t60: 7 * s, att: 0.02 },
    { r: 0.5013, a: 0.25, t60: 6.5 * s, att: 0.02 },
    { r: 1, a: 0.7, t60: 5 * s },
    { r: 1.0021, a: 0.3, t60: 4.6 * s },
    { r: 1.19, a: 0.55, t60: 3.8 * s },
    { r: 1.5, a: 0.25, t60: 2.6 * s },
    { r: 2, a: 0.8, t60: 2.8 * s },
    { r: 2.0032, a: 0.25, t60: 2.4 * s },
    { r: 2.52, a: 0.28, t60: 1.6 * s },
    { r: 2.66, a: 0.22, t60: 1.4 * s },
    { r: 3.01, a: 0.3, t60: 1.1 * s },
    { r: 4.1, a: 0.16, t60: 0.7 * s },
    { r: 5.42, a: 0.09, t60: 0.4 * s },
  ];
  addPartials(out, sr, f, P);
  // strike transient
  let lp = 0;
  const sl = Math.floor(sr * 0.012);
  for (let i = 0; i < sl; i++) {
    lp += 0.5 * (rnd() - lp);
    out[i] += lp * 0.5 * (1 - i / sl);
  }
  fadeEdges(out, sr, 0.5, 200);
  return normalize(out, 0.85);
}

export function chimeData(sr, midi) {
  const f = mtof(midi);
  const out = new Float32Array(Math.floor(sr * 1.6));
  addPartials(out, sr, f, [
    { r: 1, a: 1, t60: 1.4 },
    { r: 1.003, a: 0.35, t60: 1.2 },
    { r: 2.0, a: 0.28, t60: 0.7 },
    { r: 2.76, a: 0.2, t60: 0.45 },
    { r: 4.07, a: 0.1, t60: 0.22 },
    { r: 5.4, a: 0.06, t60: 0.12 },
  ]);
  const cl = Math.floor(sr * 0.004);
  for (let i = 0; i < cl; i++) out[i] += rnd() * 0.25 * (1 - i / cl);
  fadeEdges(out, sr, 0.2, 80);
  return normalize(out, 0.85);
}

// ── Percussion ──
export function drumData(sr, kind) {
  let L = 1;
  const spec = {
    frame: 0.9, tabor: 0.45, big: 2.2, naker: 0.6, cymbal: 2.2, anvil: 1.8, tamb: 0.5, tick: 0.06, knock: 0.12, clank: 0.5,
  };
  L = spec[kind] || 1;
  const out = new Float32Array(Math.floor(sr * L));
  const len = out.length;
  const tone = (f0, f1, glide, t60, amp, start = 0) => {
    let ph = 0;
    const dec = Math.pow(10, -3 / (t60 * sr));
    let a = amp;
    for (let n = start; n < len; n++) {
      const t = (n - start) / sr;
      const f = f1 + (f0 - f1) * Math.exp(-t / glide);
      ph += (TAU * f) / sr;
      out[n] += Math.sin(ph) * a;
      a *= dec;
      if (a < 1e-5) break;
    }
  };
  const noise = (dur, amp, lpA, hp = false, t60 = dur, start = 0) => {
    let lp = 0, prev = 0;
    const n1 = Math.min(len, start + Math.floor(dur * sr));
    const dec = Math.pow(10, -3 / (t60 * sr));
    let a = amp;
    for (let n = start; n < n1; n++) {
      lp += lpA * (rnd() - lp);
      let v = lp;
      if (hp) { v = lp - prev; prev = lp; }
      out[n] += v * a;
      a *= dec;
    }
  };
  switch (kind) {
    case 'frame':
      tone(118, 64, 0.05, 0.55, 1);
      tone(176, 150, 0.03, 0.18, 0.25);
      noise(0.05, 0.5, 0.25, false, 0.03);
      noise(0.2, 0.12, 0.6, true, 0.08);
      break;
    case 'tabor':
      tone(245, 190, 0.02, 0.13, 0.7);
      noise(0.35, 0.65, 0.9, true, 0.16);
      break;
    case 'big':
      tone(62, 38, 0.09, 1.7, 1);
      tone(98, 80, 0.06, 0.6, 0.35);
      noise(0.07, 0.6, 0.08, false, 0.05);
      noise(0.03, 0.25, 0.5, true, 0.02);
      break;
    case 'naker':
      tone(170, 140, 0.03, 0.35, 0.9);
      tone(290, 260, 0.02, 0.12, 0.2);
      noise(0.03, 0.35, 0.5, true, 0.02);
      break;
    case 'cymbal':
      addPartials(out, sr, 1, [
        { r: 3210, a: 0.5, t60: 2.0 }, { r: 3233, a: 0.3, t60: 1.8 },
        { r: 4870, a: 0.35, t60: 1.4 }, { r: 6420, a: 0.25, t60: 1.0 },
        { r: 8090, a: 0.18, t60: 0.7 }, { r: 9650, a: 0.12, t60: 0.5 },
      ]);
      noise(0.01, 0.2, 0.9, true, 0.008);
      break;
    case 'anvil':
      addPartials(out, sr, 1, [
        { r: 1180, a: 0.6, t60: 1.6 }, { r: 1185, a: 0.3, t60: 1.5 },
        { r: 2710, a: 0.45, t60: 1.0 }, { r: 4630, a: 0.3, t60: 0.6 },
        { r: 6110, a: 0.2, t60: 0.4 }, { r: 380, a: 0.25, t60: 0.25 },
      ]);
      noise(0.015, 0.6, 0.7, true, 0.01);
      break;
    case 'clank':
      addPartials(out, sr, 1, [
        { r: 1650, a: 0.5, t60: 0.35 }, { r: 2480, a: 0.4, t60: 0.28 },
        { r: 3920, a: 0.3, t60: 0.2 }, { r: 5300, a: 0.2, t60: 0.15 },
      ]);
      noise(0.02, 0.5, 0.8, true, 0.015);
      break;
    case 'tamb': {
      for (let j = 0; j < 7; j++) {
        const st = Math.floor(sr * (j * 0.004 + Math.random() * 0.006));
        const tmp = [];
        addPartials(out, sr, 1, [
          { r: 5200 + Math.random() * 2600, a: 0.12, t60: 0.15 },
          { r: 7600 + Math.random() * 2400, a: 0.08, t60: 0.1 },
        ], st);
        void tmp;
      }
      noise(0.08, 0.35, 0.95, true, 0.06);
      tone(300, 260, 0.01, 0.05, 0.12);
      break;
    }
    case 'tick':
      noise(0.004, 0.8, 0.9, true, 0.003);
      addPartials(out, sr, 1, [{ r: 2380, a: 0.5, t60: 0.035 }, { r: 4150, a: 0.25, t60: 0.02 }, { r: 1210, a: 0.3, t60: 0.03 }]);
      break;
    case 'knock':
      tone(420, 300, 0.01, 0.06, 0.8);
      tone(900, 820, 0.005, 0.03, 0.3);
      noise(0.006, 0.4, 0.5, true, 0.004);
      break;
  }
  fadeEdges(out, sr, 0.15, 20);
  return normalize(out, 0.85);
}

// ── Glass: cracks, tinkles and shatters ──
export function glassData(sr, kind, seed = 0) {
  const big = kind === 'shatter' || kind === 'bigshatter';
  const L = kind === 'bigshatter' ? 3 : big ? 1.9 : 0.6;
  const out = new Float32Array(Math.floor(sr * L));
  // initial crack: sharp high noise burst
  const crackLen = Math.floor(sr * (big ? 0.05 : 0.012));
  let lp = 0, prev = 0;
  for (let i = 0; i < crackLen; i++) {
    lp += 0.85 * (rnd() - lp);
    const hp = lp - prev;
    prev = lp;
    const e = Math.pow(1 - i / crackLen, 2);
    out[i] += hp * e * (big ? 1.2 : 1);
  }
  if (big) {
    // low thud under the shatter
    let ph = 0;
    for (let i = 0; i < Math.floor(sr * 0.4); i++) {
      const t = i / sr;
      ph += (TAU * (40 + 70 * Math.exp(-t / 0.04))) / sr;
      out[i] += Math.sin(ph) * 0.5 * Math.exp(-t / 0.12);
    }
  }
  const count = kind === 'bigshatter' ? 110 : big ? 60 : 9 + (seed % 4);
  const spread = kind === 'bigshatter' ? 2.0 : big ? 1.2 : 0.22;
  for (let j = 0; j < count; j++) {
    const u = Math.random();
    const t0 = spread * Math.pow(u, big ? 1.7 : 1.4);
    const st = Math.floor(sr * t0);
    const f = 2200 + Math.random() * (big ? 8500 : 9000);
    const a = (0.12 + Math.random() * 0.3) * (big ? Math.pow(1 - u, 0.6) : 1 - 0.6 * u);
    const t60 = 0.04 + Math.random() * (big ? 0.35 : 0.22);
    addPartials(out, sr, f, [{ r: 1, a, t60 }, { r: 2.32 + Math.random() * 0.4, a: a * 0.4, t60: t60 * 0.6 }], st);
    // tiny click for each fragment
    for (let i = 0; i < 40 && st + i < out.length; i++) out[st + i] += rnd() * a * 0.5 * (1 - i / 40);
  }
  fadeEdges(out, sr, 0.1, 60);
  return normalize(out, 0.85);
}

// Fire crackle: sparse lowpassed impulses
export function crackleData(sr, secs = 1.2) {
  const out = new Float32Array(Math.floor(sr * secs));
  for (let j = 0; j < 70; j++) {
    const st = Math.floor(Math.random() * (out.length - 400));
    const a = Math.random() * 0.8 + 0.2;
    let lp = 0;
    const L = 30 + Math.floor(Math.random() * 200);
    for (let i = 0; i < L; i++) {
      lp += 0.6 * (rnd() - lp);
      out[st + i] += lp * a * (1 - i / L);
    }
  }
  fadeEdges(out, sr, 1, 40);
  return normalize(out, 0.8);
}

export function noiseData(sr, secs = 2.5) {
  const out = new Float32Array(Math.floor(sr * secs));
  for (let i = 0; i < out.length; i++) out[i] = rnd();
  return out;
}

// ── Cathedral impulse response: early reflections + darkening exponential tail ──
export function impulseData(sr, secs = 3.6, t60 = 3.1) {
  const L = Math.floor(sr * secs);
  const chans = [new Float32Array(L), new Float32Array(L)];
  const pre = Math.floor(sr * 0.022);
  const taps = [];
  for (let k = 0; k < 14; k++) taps.push({ t: 0.008 + Math.random() * 0.09, a: 0.5 * Math.pow(Math.random(), 1.5) + 0.05, ch: k % 2 });
  for (let c = 0; c < 2; c++) {
    const out = chans[c];
    let lp = 0;
    for (let i = pre; i < L; i++) {
      const t = (i - pre) / sr;
      const env = Math.pow(10, (-3 * t) / t60);
      const coef = 0.72 - 0.6 * Math.min(1, t / secs); // gets darker as it decays
      lp += coef * (rnd() - lp);
      const fin = Math.min(1, t / 0.03);
      out[i] = lp * env * fin * 0.6;
    }
    for (const tp of taps) {
      const i = pre + Math.floor(tp.t * sr);
      if (i < L) out[i] += (tp.ch === c ? tp.a : tp.a * 0.4) * (Math.random() < 0.5 ? -1 : 1);
    }
    fadeEdges(out, sr, 0, 300);
  }
  return chans;
}
