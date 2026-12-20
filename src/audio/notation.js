// A tiny score notation so the music can be written as music.
//   melody:  "D5:1.5 E5:.5 F5+A5:1 r:1 G5^:2 B4_:1"   (beats; ^ accent, _ soft; + chord; r rest)
//   chords:  "Dm:4 C:2 G:2 Bb:4"
//   drums:   grid("X..x..x.", 0.5)   X=accent x=normal o=soft -=ghost .=rest

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

export function noteToMidi(s) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(s);
  if (!m) throw new Error('bad note ' + s);
  let pc = PC[m[1]];
  if (m[2] === '#') pc++;
  if (m[2] === 'b') pc--;
  return 12 * (parseInt(m[3], 10) + 1) + pc;
}

function parseDur(s) {
  if (s.includes('/')) {
    const [a, b] = s.split('/');
    return parseFloat(a) / parseFloat(b);
  }
  return parseFloat(s);
}

export function seq(str, { vel = 0.8, start = 0 } = {}) {
  const events = [];
  let t = start, last = 1;
  for (let tok of str.trim().split(/\s+/)) {
    if (!tok || tok === '|') continue;
    let v = vel;
    let [n, d] = tok.split(':');
    if (d !== undefined) {
      if (d.endsWith('^')) { v = Math.min(1, vel * 1.25); d = d.slice(0, -1); }
      else if (d.endsWith('_')) { v = vel * 0.6; d = d.slice(0, -1); }
      last = parseDur(d);
    }
    if (n.endsWith('^')) { v = Math.min(1, vel * 1.25); n = n.slice(0, -1); }
    if (n.endsWith('_')) { v = vel * 0.6; n = n.slice(0, -1); }
    if (n !== 'r') events.push({ t, d: last, m: n.split('+').map(noteToMidi), v });
    t += last;
  }
  return { events, len: t - start };
}

// ── Chords ──
const QUAL = { '': [0, 4, 7], m: [0, 3, 7], dim: [0, 3, 6], 5: [0, 7], sus4: [0, 5, 7], sus2: [0, 2, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10] };
export function chordTones(name) {
  const m = /^([A-G])(#|b)?(.*)$/.exec(name);
  let pc = PC[m[1]];
  if (m[2] === '#') pc++;
  if (m[2] === 'b') pc--;
  return { root: (pc + 12) % 12, iv: QUAL[m[3]] || QUAL[''] };
}

export function chords(str) {
  const out = [];
  let t = 0, last = 4;
  for (const tok of str.trim().split(/\s+/)) {
    if (!tok || tok === '|') continue;
    const [n, d] = tok.split(':');
    if (d) last = parseDur(d);
    out.push({ t, d: last, ...chordTones(n), name: n });
    t += last;
  }
  out.len = t;
  return out;
}

// Chord tone ladder upward from the root in a given octave: R 3 5 R' 3' 5' R''...
function ladder(c, oct) {
  const base = 12 * (oct + 1) + c.root;
  const tones = [];
  for (let o = 0; o < 4; o++) for (const i of c.iv) tones.push(base + 12 * o + i);
  return tones;
}

// Repeat a rhythmic tone pattern over each chord. pattern: [[beatOffset, dur, ladderIdx|array, vel]]
export function pattern(chs, pat, { oct = 3, patLen = 4, vel = 0.7, strum = 0 } = {}) {
  const ev = [];
  for (const c of chs) {
    const L = ladder(c, oct);
    for (let off = 0; off < c.d - 1e-6; off += patLen) {
      for (const [o, d, idx, v = 1] of pat) {
        if (off + o >= c.d - 1e-6) continue;
        const ids = Array.isArray(idx) ? idx : [idx];
        ids.forEach((k, j) => {
          ev.push({ t: c.t + off + o + j * strum, d: Math.min(d, c.d - off - o), m: [L[k]], v: vel * v * (j ? 0.85 : 1) });
        });
      }
    }
  }
  return ev;
}

// Sustained chord pad, voiced close above `oct`, one event per chord.
export function pad(chs, { oct = 4, vel = 0.6, tones = [0, 1, 2], bass = false } = {}) {
  return chs.map((c) => {
    const L = ladder(c, oct);
    const m = tones.map((i) => L[i]);
    if (bass) m.unshift(L[0] - 12);
    return { t: c.t, d: c.d, m, v: vel };
  });
}

export function bassline(chs, rhythm, { oct = 2, vel = 0.8 } = {}) {
  return pattern(chs, rhythm, { oct, vel, patLen: rhythm.patLen || 4 });
}

export function grid(str, step, { vel = 0.8, start = 0 } = {}) {
  const map = { X: 1, x: 0.72, o: 0.45, '-': 0.22 };
  const ev = [];
  let t = start;
  for (const ch of str.replace(/[\s|]/g, '')) {
    if (map[ch]) ev.push({ t, d: step, m: [60], v: vel * map[ch] });
    t += step;
  }
  ev.len = t - start;
  return ev;
}

// Utilities to arrange parts in time
export function shift(ev, dt) {
  return ev.map((e) => ({ ...e, t: e.t + dt }));
}
export function transpose(ev, n) {
  return ev.map((e) => ({ ...e, m: e.m.map((x) => x + n) }));
}
export function loopTo(ev, partLen, total) {
  const out = [];
  for (let o = 0; o < total - 1e-6; o += partLen) for (const e of ev) if (e.t + o < total - 1e-6) out.push({ ...e, t: e.t + o });
  return out;
}
export function cat(...parts) {
  // parts: [{events,len}] -> concatenated
  const out = [];
  let t = 0;
  for (const p of parts) {
    for (const e of p.events) out.push({ ...e, t: e.t + t });
    t += p.len;
  }
  return { events: out, len: t };
}
export function rest(len) {
  return { events: [], len };
}
export function vol(ev, k) {
  return ev.map((e) => ({ ...e, v: e.v * k }));
}
