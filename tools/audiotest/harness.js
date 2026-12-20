import { Audio } from '../../src/audio/audio.js';
import { TRACK_NAMES, getTrack } from '../../src/audio/tracks.js';

function toWavB64(buf) {
  const ch = buf.numberOfChannels, len = buf.length, sr = buf.sampleRate;
  const data = new DataView(new ArrayBuffer(44 + len * ch * 2));
  const w = (o, s) => { for (let i = 0; i < s.length; i++) data.setUint8(o + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); data.setUint32(4, 36 + len * ch * 2, true); w(8, 'WAVE'); w(12, 'fmt ');
  data.setUint32(16, 16, true); data.setUint16(20, 1, true); data.setUint16(22, ch, true);
  data.setUint32(24, sr, true); data.setUint32(28, sr * ch * 2, true); data.setUint16(32, ch * 2, true); data.setUint16(34, 16, true);
  w(36, 'data'); data.setUint32(40, len * ch * 2, true);
  const chans = [...Array(ch)].map((_, c) => buf.getChannelData(c));
  let o = 44, nan = 0, peak = 0;
  for (let i = 0; i < len; i++) for (let c = 0; c < ch; c++) {
    let v = chans[c][i];
    if (!Number.isFinite(v)) { nan++; v = 0; }
    peak = Math.max(peak, Math.abs(v));
    data.setInt16(o, Math.max(-1, Math.min(1, v)) * 32767, true); o += 2;
  }
  const bytes = new Uint8Array(data.buffer);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return { b64: btoa(bin), nan, peak };
}

window.trackInfo = () => TRACK_NAMES.map((n) => { const d = getTrack(n); return { n, secs: d.len * 60 / d.bpm, loop: d.loop, parts: d.parts.length }; });

// Emulates the realtime scheduler: suspend every 100ms and schedule 200ms ahead.
async function renderIncremental(ctx, secs) {
  for (let t = 0.1; t < secs - 0.05; t += 0.1) {
    const tt = +t.toFixed(3);
    ctx.suspend(tt).then(() => { Audio._test.scheduleUntil(tt + 0.2); ctx.resume(); });
  }
  return ctx.startRendering();
}

window.renderTrack = async (name, secs, intensity = 0) => {
  const ctx = new OfflineAudioContext(2, Math.floor(44100 * secs), 44100);
  const t0 = performance.now();
  Audio._test.init(ctx);
  Audio.setIntensity(intensity);
  Audio._test.playTrack(name, 0.2);
  const t1 = performance.now();
  const buf = await renderIncremental(ctx, secs);
  return { ...toWavB64(buf), schedMs: t1 - t0, renderMs: performance.now() - t1 };
};

window.renderSfx = async (name, opts, secs) => {
  const ctx = new OfflineAudioContext(2, Math.floor(44100 * secs), 44100);
  Audio._test.init(ctx);
  Audio._test.sfxAt(name, 0.05, opts);
  const buf = await ctx.startRendering();
  return toWavB64(buf);
};

window.renderParts = async (name, secs) => {
  const d = getTrack(name);
  const res = [];
  for (let i = 0; i < d.parts.length; i++) {
    const ctx = new OfflineAudioContext(2, Math.floor(44100 * secs), 44100);
    Audio._test.init(ctx);
    Audio.setIntensity(1);
    Audio._test.playTrack(name, 0.2, i);
    const t0 = performance.now();
    const buf = await renderIncremental(ctx, secs);
    const ms = performance.now() - t0;
    const a = buf.getChannelData(0), b = buf.getChannelData(1);
    // "active level": mean energy of 100ms blocks that are actually sounding
    const B = 4410; let s = 0, n = 0, act = 0, blocks = 0;
    for (let k = 0; k + B <= a.length; k += B) {
      let e = 0;
      for (let j = k; j < k + B; j += 2) e += a[j] * a[j] + b[j] * b[j];
      e /= B;
      blocks++;
      if (e > 1e-6) { s += e; n++; }
    }
    res.push({ i, inst: d.parts[i].inst, layer: d.parts[i].layer || '', db: +(10 * Math.log10(s / Math.max(1, n) + 1e-12)).toFixed(1), active: Math.round(100 * n / blocks), ms: Math.round(ms) });
  }
  {
    const ctx = new OfflineAudioContext(2, Math.floor(44100 * secs), 44100);
    Audio._test.init(ctx);
    Audio._test.playTrack(name, 0.2, -1);
    const t0 = performance.now();
    await renderIncremental(ctx, secs);
    res.push({ i: -1, inst: 'BASELINE', layer: '', db: 0, active: 0, ms: Math.round(performance.now() - t0) });
  }
  return res;
};

window.timeUnlock = () => {
  Audio._test.reset();
  const t0 = performance.now();
  Audio.unlock();
  return performance.now() - t0;
};

// A busy battle moment: music + a 20-swap drag + a 10-combo cascade + eruption + hits + kill.
window.renderScene = async () => {
  const secs = 12;
  const ctx = new OfflineAudioContext(2, 44100 * secs, 44100);
  Audio._test.init(ctx);
  Audio.setIntensity(1);
  Audio._test.playTrack('boss', 0.2);
  const ev = [];
  ev.push([0.5, 'pick', {}]);
  for (let i = 0; i < 20; i++) ev.push([0.6 + i * 0.12, 'swap', { n: i, row: i % 5 }]);
  ev.push([3.1, 'drop', {}]);
  for (let c = 1; c <= 10; c++) ev.push([3.3 + c * 0.22, 'match', { combo: c, kind: c % 6 }]);
  ev.push([5.7, 'erupt', { n: 10 }]);
  for (let i = 0; i < 10; i++) { ev.push([6.6 + i * 0.12, 'attack', { kind: i % 5 }]); ev.push([6.85 + i * 0.12, 'hit', { kind: i % 5, big: i === 9, crit: i % 4 === 0 }]); }
  ev.push([8.4, 'monsterDie', {}]);
  ev.push([9.2, 'roar', { size: 1 }]);
  ev.push([9.6, 'enemyAttack', { heavy: true }]);
  for (const [t, n, o] of ev) Audio._test.sfxAt(n, t, o);
  const buf = await renderIncremental(ctx, secs);
  return toWavB64(buf);
};

window.renderNote = async (inst, midi, secs = 1.5) => {
  const { INSTRUMENTS } = await import('../../src/audio/instruments.js');
  const ctx = new OfflineAudioContext(1, Math.floor(44100 * secs), 44100);
  const E = Audio._test.init(ctx);
  const I = INSTRUMENTS[inst];
  I.play(E, { input: ctx.destination, reg() {} }, 0.0, midi, secs * 0.8, 0.8);
  const buf = await ctx.startRendering();
  return Array.from(buf.getChannelData(0));
};
