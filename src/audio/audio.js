// Albryn audio engine. Public API:
//   Audio.unlock()                      call on first user gesture
//   Audio.music(name|null, {fade})      crossfade to a track ('victory'/'defeat' are one-shots)
//   Audio.setIntensity(0..1)            adds percussion layers, brightens the mix
//   Audio.sfx(name, opts)               see sfx.js for names
//   Audio.setVolumes({music, sfx})      0..1
//   Audio.duck(amount, seconds)         dip the music under a cutscene
import { impulseData, noiseData, drumData, glassData, chimeData } from './dsp.js';
import { INSTRUMENTS, makeWave } from './instruments.js';
import { getTrack, TRIMS } from './tracks.js';
import { SFX, comboMidi } from './sfx.js';

const LOOKAHEAD = 0.2;
// Per-effect loudness trims (dB), measured with tools/audiotest against -18 LUFS music.
const SFX_TRIM = {
  swap: 8, pick: 3, drop: 5, click: 5, timerTick: 9, timerEnd: 3, error: 8, match: 2, hit: 3, blight: 5,
  heal: -5, skill: -2, bossDie: -2, evolve: -2, reveal: -2, summon: -1, erupt: -1, hurt: 2,
};
const ATTACK_TRIM = [4, 5, 4, -1, -4];
const TICK_MS = 25;
const MAX_SFX_VOICES = 90;

function makeEngine(ctx) {
  const E = { sfxTrim: 1, ctx, sr: ctx.sampleRate, cache: new Map(), waves: new Map(), intensity: 0, sfxVoices: 0 };

  E.buffer = (key, gen) => {
    let b = E.cache.get(key);
    if (!b) {
      const data = gen(E.sr);
      b = ctx.createBuffer(1, data.length, E.sr);
      b.getChannelData(0).set(data);
      E.cache.set(key, b);
    }
    return b;
  };
  // Formant-shaped waves depend on pitch, so cache by key + pitch band (whole tones are plenty).
  E.wave = (key, midi = 60) => {
    const pitched = key.startsWith('choir') || key === 'shawm' || key === 'gurdy';
    const band = pitched ? Math.round(midi / 2) * 2 : 0;
    const k = key + ':' + band;
    let w = E.waves.get(k);
    if (!w) {
      w = makeWave(ctx, key, band || 60);
      E.waves.set(k, w);
    }
    return w;
  };

  const nd = noiseData(E.sr, 2.5);
  E.noise = ctx.createBuffer(1, nd.length, E.sr);
  E.noise.getChannelData(0).set(nd);

  // ── Mix bus ──
  //  music parts ─► musicIn ─► brightness LP ─► duck ─► musicVol ─┐
  //  sfx ─────────────────────────────────────────► sfxVol ───────┼─► glue comp ─► limiter ─► trim ─► out
  //  sends ─► musicRev / sfxRev ─► convolver (cathedral) ─► return ┘
  const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
  E.out = g(0.8);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.006; comp.release.value = 0.25;
  const lim = ctx.createDynamicsCompressor();
  lim.threshold.value = -4; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.001; lim.release.value = 0.12;
  E.premaster = g(0.85);
  // subsonic cleanup: phone speakers cannot reproduce it and it only eats headroom
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = 38;
  hp.Q.value = 0.7;
  E.premaster.connect(hp).connect(comp).connect(lim).connect(E.out).connect(ctx.destination);

  E.musicVol = g(0.62);
  E.musicDuck = g(1);
  E.musicBright = ctx.createBiquadFilter();
  E.musicBright.type = 'lowpass';
  E.musicBright.frequency.value = 12000;
  E.musicBright.Q.value = 0.5;
  E.musicIn = g(1);
  // gentle tone shaping: less boom, a little more air on the glass and strings
  const lowShelf = ctx.createBiquadFilter();
  lowShelf.type = 'lowshelf';
  lowShelf.frequency.value = 120;
  lowShelf.gain.value = -2.5;
  const air = ctx.createBiquadFilter();
  air.type = 'highshelf';
  air.frequency.value = 5500;
  air.gain.value = 2.5;
  E.musicIn.connect(lowShelf).connect(air).connect(E.musicBright).connect(E.musicDuck).connect(E.musicVol).connect(E.premaster);

  E.sfxVol = g(0.95);
  E.sfxIn = g(1);
  E.sfxIn.connect(E.sfxVol).connect(E.premaster);

  E.conv = ctx.createConvolver();
  // The cathedral impulse is generated just after the unlocking gesture returns (keeps it snappy).
  E.buildReverb = () => {
    const ir = impulseData(E.sr);
    const irb = ctx.createBuffer(2, ir[0].length, E.sr);
    irb.getChannelData(0).set(ir[0]);
    irb.getChannelData(1).set(ir[1]);
    E.conv.buffer = irb;
  };
  E.revReturn = g(0.55);
  const revHP = ctx.createBiquadFilter();
  revHP.type = 'highpass';
  revHP.frequency.value = 180;
  E.musicRev = g(1); // mirrors music volume + duck
  E.sfxRev = g(1);
  E.musicRevVol = g(0.62);
  E.musicRevDuck = g(1);
  E.musicRev.connect(E.musicRevDuck).connect(E.musicRevVol).connect(revHP);
  E.sfxRevVol = g(0.95);
  E.sfxRev.connect(E.sfxRevVol).connect(revHP);
  revHP.connect(E.conv).connect(E.revReturn).connect(E.premaster);

  // sfx channel with voice accounting
  E.sfxCh = {
    input: E.sfxIn,
    reg(src, nodes) {
      E.sfxVoices++;
      src.onended = () => {
        E.sfxVoices--;
        try { src.disconnect(); for (const n of nodes) n.disconnect(); } catch (e) { /* already gone */ }
      };
    },
  };
  // per-instrument channels on the sfx bus (choir/bells inside effects keep their tone shaping)
  const sfxInst = {};
  E.sfxInstCh = (name, rev) => {
    const key = name + ':' + rev;
    if (!sfxInst[key]) {
      const I = INSTRUMENTS[name];
      const inp = g(1);
      let tail = inp;
      if (I.chain) {
        const c = I.chain(E);
        inp.connect(c.input);
        tail = c.output;
      }
      tail.connect(E.sfxIn);
      const s = g(rev);
      tail.connect(s).connect(E.sfxRev);
      sfxInst[key] = { input: inp, reg: E.sfxCh.reg };
    }
    return sfxInst[key];
  };
  return E;
}

// ── Music track player ──
class TrackPlayer {
  constructor(E, name, def, start, fade) {
    this.E = E;
    this.name = name;
    this.def = def;
    this.start = start;
    this.spb = 60 / def.bpm;
    this.voices = new Set();
    const lvl = Math.pow(10, (TRIMS[name] || 0) / 20);
    this.lvl = lvl;
    this.fade = Math.max(0.02, fade);
    this.out = E.ctx.createGain();
    this.out.gain.setValueAtTime(0.0001, start - 0.01);
    this.out.gain.linearRampToValueAtTime(lvl, start + Math.max(0.02, fade));
    this.out.connect(E.musicIn);
    this.rev = E.ctx.createGain();
    this.rev.gain.setValueAtTime(0.0001, start - 0.01);
    this.rev.gain.linearRampToValueAtTime(lvl, start + Math.max(0.02, fade));
    this.rev.connect(E.musicRev);
    this.base = E.ctx.createGain();
    this.intense = E.ctx.createGain();
    this.intense.gain.value = E.intensity;
    this.base.connect(this.out);
    this.intense.connect(this.out);
    this.baseRev = E.ctx.createGain();
    this.intRev = E.ctx.createGain();
    this.intRev.gain.value = E.intensity;
    this.baseRev.connect(this.rev);
    this.intRev.connect(this.rev);
    this.channels = def.parts.map((p) => this.makeChannel(p));
    const list = [];
    def.parts.forEach((p, pi) => p.ev.forEach((e) => list.push({ t: e.t, pi, e })));
    list.sort((a, b) => a.t - b.t);
    this.list = list;
    this.i = 0;
    this.loopN = 0;
    this.done = false;
    this.endTime = def.loop ? Infinity : start + def.len * this.spb + (def.tail || 3);
  }
  makeChannel(p) {
    const E = this.E, ctx = E.ctx;
    const I = INSTRUMENTS[p.inst];
    if (!I) throw new Error('no instrument ' + p.inst);
    const inp = ctx.createGain();
    inp.gain.value = 1;
    let tail = inp;
    if (I.chain) {
      const c = I.chain(E);
      inp.connect(c.input);
      tail = c.output;
    }
    if (p.pan && ctx.createStereoPanner) {
      const pn = ctx.createStereoPanner();
      pn.pan.value = p.pan;
      tail.connect(pn);
      tail = pn;
    }
    const intense = p.layer === 'intense';
    tail.connect(intense ? this.intense : this.base);
    const send = ctx.createGain();
    send.gain.value = p.rev ?? I.rev ?? 0.3;
    tail.connect(send).connect(intense ? this.intRev : this.baseRev);
    const voices = this.voices;
    return {
      inst: I,
      level: I.level * p.gain,
      human: /frame|tabor|naker|tamb|lute|harp|dulcimer/.test(p.inst),
      input: inp,
      reg(src, nodes) {
        const v = { src, nodes };
        voices.add(v);
        src.onended = () => {
          voices.delete(v);
          try { src.disconnect(); for (const n of nodes) n.disconnect(); } catch (e) { /* noop */ }
        };
      },
    };
  }
  schedule(until) {
    if (this.done || this.stopping) return;
    const L = this.def.len;
    const now = this.E.ctx.currentTime;
    const list = this.list;
    if (!list.length) { this.done = true; return; }
    for (;;) {
      const it = list[this.i];
      const at = this.start + (this.loopN * L + it.t) * this.spb;
      if (at >= until) break;
      if (at >= now - 0.02 && (state.solo == null || state.solo === it.pi)) {
        const ch = this.channels[it.pi];
        const e = it.e;
        const human = ch.human ? (Math.random() - 0.5) * 0.008 : 0;
        const vel = e.v * ch.level * (0.94 + Math.random() * 0.08);
        for (const m of e.m) ch.inst.play(this.E, ch, Math.max(now, at + human), m, e.d * this.spb, vel);
      }
      this.i++;
      if (this.i >= list.length) {
        if (!this.def.loop) { this.done = true; break; }
        this.i = 0;
        this.loopN++;
      }
    }
  }
  setIntensity(x, t) {
    this.intense.gain.setTargetAtTime(x, t, 0.5);
    this.intRev.gain.setTargetAtTime(x, t, 0.5);
  }
  stop(t, fade) {
    this.stopping = true;
    const end = t + Math.max(0.03, fade);
    // hold the level we are at right now (Safari has no cancelAndHoldAtTime), then fade
    const k = Math.max(0.0001, Math.min(1, (t - this.start) / this.fade));
    for (const n of [this.out, this.rev]) {
      n.gain.cancelScheduledValues(t);
      n.gain.setValueAtTime(this.lvl * k, t);
      n.gain.setTargetAtTime(0, t, Math.max(0.01, fade) / 3);
    }
    for (const v of this.voices) {
      try { v.src.stop(end + 0.1); } catch (e) { /* not started */ }
    }
    this.killAt = end + 4; // let the reverb tail finish, then tear down
  }
  dispose() {
    try { this.out.disconnect(); this.rev.disconnect(); } catch (e) { /* noop */ }
  }
}

// ── Public API ──
const state = { solo: null, E: null, current: null, players: [], timer: null, volumes: { music: 1, sfx: 1 }, lastSfx: {}, offline: false };

function tick() {
  const E = state.E;
  if (!E) return;
  const now = E.ctx.currentTime;
  for (const p of state.players) p.schedule(now + LOOKAHEAD);
  state.players = state.players.filter((p) => {
    if ((p.killAt && now > p.killAt) || (!p.def.loop && now > p.endTime)) {
      p.dispose();
      if (state.current === p) state.current = null;
      return false;
    }
    return true;
  });
}

function setup(ctx, offline) {
  state.E = makeEngine(ctx);
  state.offline = offline;
  if (offline) state.E.buildReverb();
  else setTimeout(() => state.E && state.E.ctx === ctx && state.E.buildReverb(), 0);
  applyVolumes();
  if (!offline) {
    state.timer = setInterval(tick, TICK_MS);
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        if (!state.E) return;
        if (document.hidden) ctx.suspend && ctx.suspend();
        else ctx.resume && ctx.resume();
      });
    }
    prewarm();
  }
}

// Generate common sample buffers in small slices after unlock so the first battle never stalls.
function prewarm() {
  const E = state.E;
  const jobs = [
    () => E.buffer('tick', (sr) => drumData(sr, 'tick')),
    () => E.buffer('knock', (sr) => drumData(sr, 'knock')),
  ];
  for (let v = 0; v < 6; v++) jobs.push(() => E.buffer('crack' + v, (sr) => glassData(sr, 'crack', v)));
  for (let n = 1; n <= 14; n++) {
    const m = comboMidi(n);
    jobs.push(() => E.buffer('chime:' + m, (sr) => chimeData(sr, m)));
    jobs.push(() => E.buffer('chime:' + (m + 7), (sr) => chimeData(sr, m + 7)));
  }
  jobs.push(() => E.buffer('shatter0', (sr) => glassData(sr, 'shatter', 0)));
  jobs.push(() => E.buffer('shatter1', (sr) => glassData(sr, 'shatter', 1)));
  for (const k of ['frame', 'tabor', 'big', 'naker', 'cymbal', 'clank']) jobs.push(() => E.buffer(k, (sr) => drumData(sr, k)));
  let i = 0;
  const step = () => {
    if (i >= jobs.length || state.E !== E) return;
    try { jobs[i++](); } catch (e) { /* ignore */ }
    setTimeout(step, 12);
  };
  setTimeout(step, 40);
}

function applyVolumes() {
  const E = state.E;
  if (!E) return;
  const t = E.ctx.currentTime;
  const m = 0.62 * state.volumes.music, s = 0.95 * state.volumes.sfx;
  E.musicVol.gain.setTargetAtTime(m, t, 0.05);
  E.musicRevVol.gain.setTargetAtTime(m, t, 0.05);
  E.sfxVol.gain.setTargetAtTime(s, t, 0.05);
  E.sfxRevVol.gain.setTargetAtTime(s, t, 0.05);
}

function playTrimmed(E, name, t, opts) {
  let db = SFX_TRIM[name] || 0;
  if (name === 'attack') db += ATTACK_TRIM[opts.kind ?? 0] || 0;
  const k = Math.pow(10, db / 20);
  let node = null;
  if (db) {
    node = E.ctx.createGain();
    node.gain.value = k;
    node.connect(E.sfxIn);
    E.sfxCh.input = node;
  }
  E.sfxTrim = k;
  try { SFX[name](E, t, opts); } catch (e) { if (typeof console !== 'undefined') console.warn('sfx', name, e); }
  E.sfxCh.input = E.sfxIn;
  E.sfxTrim = 1;
  if (node && !state.offline) setTimeout(() => { try { node.disconnect(); } catch (e) { /* noop */ } }, 9000);
}

export const Audio = {
  get ready() {
    return !!state.E;
  },
  get context() {
    return state.E ? state.E.ctx : null;
  },
  unlock() {
    if (state.E) {
      const c = state.E.ctx;
      if (c.state !== 'running' && c.resume) c.resume();
      return;
    }
    const AC = typeof window !== 'undefined' && (window.AudioContext || window.webkitAudioContext);
    if (!AC) return;
    try {
      if (typeof navigator !== 'undefined' && navigator.audioSession) navigator.audioSession.type = 'playback';
    } catch (e) { /* not supported */ }
    let ctx;
    try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); }
    // iOS: a silent buffer started inside the gesture fully unlocks output
    const sb = ctx.createBuffer(1, 1, ctx.sampleRate);
    const s = ctx.createBufferSource();
    s.buffer = sb;
    s.connect(ctx.destination);
    s.start(0);
    if (ctx.resume) ctx.resume();
    setup(ctx, false);
    if (state.pendingMusic !== undefined) {
      const [n, o] = state.pendingMusic;
      state.pendingMusic = undefined;
      Audio.music(n, o);
    }
  },
  music(name, { fade = 1.2 } = {}) {
    const E = state.E;
    if (!E) { state.pendingMusic = [name, { fade }]; return; }
    const cur = state.current;
    // same track: keep playing (a finished one-shot is cleared by tick(), so it can be replayed)
    if (cur && cur.name === name && !cur.stopping && (cur.def.loop || E.ctx.currentTime < cur.endTime)) return;
    const t = E.ctx.currentTime;
    if (cur && !cur.stopping) cur.stop(t, fade);
    state.current = null;
    if (!name) return;
    const def = getTrack(name);
    if (!def) return;
    const oneShot = !def.loop;
    const p = new TrackPlayer(E, name, def, t + 0.06, oneShot ? 0.02 : fade);
    state.players.push(p);
    state.current = p;
    p.schedule(t + LOOKAHEAD);
  },
  get currentTrack() {
    return state.current ? state.current.name : null;
  },
  setIntensity(x) {
    const E = state.E;
    x = Math.max(0, Math.min(1, x || 0));
    if (!E) return;
    E.intensity = x;
    const t = E.ctx.currentTime;
    for (const p of state.players) p.setIntensity(x, t);
    E.musicBright.frequency.setTargetAtTime(12000 + 8000 * x, t, 0.5);
  },
  sfx(name, opts = {}) {
    const E = state.E;
    if (!E || !SFX[name]) return;
    if (E.ctx.state !== 'running' && !state.offline) return;
    // the drag tick can fire very fast; keep it tactile, never a buzz
    const now = E.ctx.currentTime;
    const minGap = name === 'swap' ? 0.028 : name === 'match' ? 0.02 : name === 'hit' ? 0.03 : 0;
    if (minGap && state.lastSfx[name] && now - state.lastSfx[name] < minGap) return;
    if (E.sfxVoices > MAX_SFX_VOICES && (name === 'swap' || name === 'timerTick' || name === 'click')) return;
    state.lastSfx[name] = now;
    playTrimmed(E, name, (opts.at ?? now) + 0.005, opts);
  },
  setVolumes({ music, sfx } = {}) {
    if (music != null) state.volumes.music = Math.max(0, Math.min(1, music));
    if (sfx != null) state.volumes.sfx = Math.max(0, Math.min(1, sfx));
    applyVolumes();
  },
  get volumes() {
    return { ...state.volumes };
  },
  duck(amount = 0.5, seconds = 1) {
    const E = state.E;
    if (!E) return;
    const t = E.ctx.currentTime;
    const lv = Math.max(0.0001, 1 - amount);
    for (const n of [E.musicDuck.gain, E.musicRevDuck.gain]) {
      n.cancelScheduledValues(t);
      n.setTargetAtTime(lv, t, 0.08);
      n.setTargetAtTime(1, t + seconds, 0.4);
    }
  },
  // ── test hooks (used by tools/audiotest) ──
  _test: {
    init(ctx) {
      state.E = null;
      state.players = [];
      state.current = null;
      setup(ctx, true);
      return state.E;
    },
    reset() {
      state.E = null;
      state.players = [];
      state.current = null;
    },
    playTrack(name, until, solo = null) {
      state.solo = solo;
      Audio.music(name, { fade: 0.01 });
      state.current.schedule(until);
    },
    scheduleUntil(t) {
      for (const p of state.players) p.schedule(t);
    },
    sfxAt(name, t, opts = {}) {
      playTrimmed(state.E, name, t, opts);
    },
    engine: () => state.E,
  },
};

export default Audio;
