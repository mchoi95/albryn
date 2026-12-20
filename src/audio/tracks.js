// The music of Albryn. Every piece is composed here in score notation.
// Parts: { inst, ev, gain, pan, rev, layer: 'base' | 'intense' }
import { seq, chords, pattern, pad, grid, shift, transpose, loopTo, cat, rest, vol } from './notation.js';

const P = (inst, ev, gain = 1, o = {}) => ({ inst, ev, gain, ...o });
const evs = (s) => (Array.isArray(s) ? s : s.events);

// Loudness trims (dB) measured with tools/audiotest so every track lands near -18 LUFS.
export const TRIMS = { battle_ember: -4.6, battle_gloam: -5.7, battle_radiance: -4.4, battle_thorn: -6.4, battle_tide: -6.3, battle_undercroft: -5.0, boss: -3.6, chapel: -2.6, defeat: -4.5, final_boss: -4.3, map: -5.9, title: -6.0, victory: -5.5 };

function track(def) {
  // fill every part to the full length so the whole track loops as one
  def.parts = def.parts.map((p) => {
    let ev = evs(p.ev);
    if (p.cycle) ev = loopTo(ev, p.cycle, def.len);
    return { ...p, ev: ev.filter((e) => e.t < def.len - 1e-6) };
  });
  return def;
}

// common arpeggio / accompaniment figures
const ARP8 = [[0, 1, 0], [0.5, 1, 2], [1, 1, 3], [1.5, 1, 4], [2, 1, 5], [2.5, 1, 4], [3, 1, 3], [3.5, 1, 2]];
const WAVE6 = [[0, 2, 0], [1, 2, 2], [2, 2, 3], [3, 2, 4], [4, 2, 3], [5, 2, 2]];

// ───────────────────────── TITLE — "The Chronicle of Albryn" (D Dorian) ─────────────────────────
function title() {
  const cA = 'Dm:4 C:4 F:4 Am:4 Dm:4 G:4 C:4 Dm:4';
  const cB = 'F:4 C:4 Dm:4 Am:4 F:4 G:4 C:4 Dm:4';
  const ch = chords(`${cA} ${cB} ${cA}`);
  const mA = 'D5:1.5 E5:.5 F5:1 E5:1 | D5:1 C5:1 G4:2 | A4:1 C5:1 F5:1.5 E5:.5 | D5:1 C5:.5 B4:.5 A4:2 | D5:1.5 E5:.5 F5:1 G5:1 | A5:1.5 G5:.5 F5:1 D5:1 | E5:1 C5:1 D5:1 E5:1 | D5:3 r:1';
  const mB = 'A5:1.5 G5:.5 F5:1 A5:1 | G5:1.5 F5:.5 E5:1 C5:1 | F5:1 E5:.5 D5:.5 E5:1 F5:1 | E5:3 r:1 | C6:1.5^ A5:.5 F5:1 A5:1 | B5:1 A5:.5 G5:.5 D5:2 | E5:1 G5:1 F5:1 E5:1 | D5:4';
  const rec = cat(seq(mA), seq(mB), rest(32));
  const dul = cat(rest(64), seq(mA, { vel: 0.7 }));
  // counter-line in the B section: slow descending thirds on the harp, high
  const counter = cat(rest(32), seq('F5:4 E5:4 D5:4 C5:4 A4:4 B4:4 C5:4 D5:4', { vel: 0.4 }), rest(32));
  return track({
    bpm: 76, len: 96, loop: true,
    parts: [
      P('recorder', rec, 0.9, { pan: 0.1 }),
      P('dulcimer', dul, 2.8, { pan: 0.15 }),
      P('choirO', counter, 0.5, { pan: -0.1 }),
      P('harp', pattern(ch, ARP8, { oct: 3, vel: 0.5 }), 0.8, { pan: -0.2 }),
      P('harp', pattern(ch, [[0, 4, 0]], { oct: 2, vel: 0.6 }), 0.8, { pan: -0.1 }),
      P('choirO', pad(ch, { oct: 3, vel: 0.33 }), 0.6),
      P('bell', seq('D5:32 r:32 D5:32', { vel: 0.5 }), 1.2, { pan: 0.3 }),
      P('frame', grid('x...o...', 0.5), 0.5, { cycle: 4, layer: 'intense' }),
    ],
  });
}

// ───────────────────────── MAP — "The Pilgrim's Estampie" (G Mixolydian, 3/4) ─────────────────────────
function map() {
  const cA = 'G:3 G:3 F:3 G:3 G:3 C:3 F:3 G:3';
  const cA2 = 'G:3 G:3 F:3 G:3 C:3 Dm:3 F:3 G:3';
  const cB = 'F:3 C:3 F:3 G:3 F:3 C:3 Dm:3 G:3';
  const cB2 = 'F:3 C:3 F:3 G:3 C:3 F:3 F:3 G:3';
  const ch = chords(`${cA} ${cA2} ${cB} ${cB2}`);
  const A = 'D5:.5 G5:.5 G5:1 A5:1 | B5:1 A5:.5 G5:.5 A5:1 | C6:1 B5:.5 A5:.5 F5:1 | G5:2 D5:1 | G5:.5 A5:.5 B5:1 G5:1 | E5:1 G5:1 C6:1 | A5:.5 G5:.5 F5:1 D5:1 | G5:3';
  const A2 = 'D5:.5 G5:.5 G5:1 A5:1 | B5:1 C6:.5 D6:.5 B5:1 | C6:1 A5:1 F5:1 | D5:1 E5:.5 F5:.5 G5:1 | E5:1 C5:1 E5:1 | F5:1 A5:1 D6:1 | C6:.5 B5:.5 A5:1 F5:1 | G5:3';
  const B = 'F5:1 A5:1 C6:1 | C6:1 B5:.5 A5:.5 G5:1 | A5:1 F5:1 A5:1 | B5:2 G5:1 | C6:.5 D6:.5 C6:1 A5:1 | G5:1 E5:1 C5:1 | D5:1 F5:1 A5:.5 F5:.5 | G5:3';
  const B2 = 'A5:1 C6:1 A5:1 | G5:.5 F5:.5 E5:1 C5:1 | F5:1 A5:.5 G5:.5 F5:1 | D5:3 | E5:1 G5:1 C6:1 | A5:.5 G5:.5 F5:1 A5:1 | C6:.5 B5:.5 A5:.5 F5:.5 A5:1 | G5:3';
  const mel = cat(seq(A), seq(A2), seq(B), seq(B2));
  const low = cat(rest(48), { events: transpose(seq(`${B} ${B2}`, { vel: 0.5 }).events, -12), len: 48 });
  const strum = [[0, 1, 0, 1], [1, 0.9, [2, 3], 0.55], [2, 0.9, [2, 3], 0.5]];
  return track({
    bpm: 126, len: 96, loop: true,
    parts: [
      P('recorder', mel, 0.85, { pan: 0.12 }),
      P('harp', low, 0.6, { pan: -0.25 }),
      P('lute', pattern(ch, strum, { oct: 2, patLen: 3, vel: 0.75, strum: 0.025 }), 0.9, { pan: -0.15 }),
      P('gurdy', seq('G2+D3:48 G2+D3:48', { vel: 0.5 }), 0.45),
      P('tabor', grid('X.x.x. X.x.x. X.x.x. X.x.xx', 0.5), 0.7, { cycle: 12, pan: 0.2 }),
      P('frame', grid('X..... ......', 0.5), 0.6, { cycle: 6 }),
      P('cymbal', seq('C5:24', { vel: 0.5 }), 0.6, { cycle: 24, pan: 0.3 }),
      P('tamb', grid('x.o.o.', 0.5), 0.5, { cycle: 3, layer: 'intense', pan: -0.3 }),
    ],
  });
}

// ───────────────────────── THORN — "Saltarello of the Greenmarch" (E Dorian, 6/8) ─────────────────────────
function battleThorn() {
  const cA = 'Em:6 Em:6 D:6 Em:6 Em:6 D:6 A:6 Em:6';
  const cB = 'G:6 D:6 G:6 A:6 Em:6 D:6 A:6 Em:6';
  const ch16 = `${cA} ${cB}`;
  const ch = chords(`${ch16} ${ch16} ${ch16} ${ch16}`);
  const A = 'E5:2^ F#5:1 G5:2 A5:1 | B5:3 A5:1 G5:1 F#5:1 | A5:2 F#5:1 D5:2 F#5:1 | E5:3 B4:3 | E5:1 F#5:1 G5:1 A5:1 B5:1 C#6:1 | D6:2 C#6:1 B5:2 A5:1 | C#6:1 B5:1 A5:1 G5:1 F#5:1 A5:1 | B5:2 G5:1 E5:3';
  const B = 'D6:2^ B5:1 G5:2 B5:1 | A5:2 F#5:1 D5:3 | G5:1 A5:1 B5:1 D6:2 B5:1 | C#6:3 A5:3 | B5:2 A5:1 G5:2 F#5:1 | A5:2 G5:1 F#5:2 D5:1 | E5:1 F#5:1 G5:1 A5:2 C#6:1 | B5:1 A5:1 F#5:1 E5:3';
  const tune = seq(`${A} ${B}`);
  const L = tune.len; // 96 eighths
  const rec = cat(tune, rest(L * 2), tune);
  const sh = cat(rest(L), { events: transpose(tune.events, -12), len: L }, rest(L), { events: transpose(tune.events, -12), len: L });
  const dul = cat(rest(L * 2), seq(`${A} ${B}`, { vel: 0.7 }), rest(L));
  // recorder harmony in pass 2: long chord thirds
  const harm = cat(rest(L), { events: pad(chords(ch16), { oct: 4, vel: 0.45, tones: [1] }), len: L }, rest(L * 2));
  const lute = [[0, 1.5, 0, 1], [2, 1, [2, 3], 0.5], [3, 1.5, 0, 0.8], [5, 1, [2, 3], 0.5]];
  return track({
    bpm: 408, len: L * 4, loop: true,
    parts: [
      P('recorder', rec, 0.85, { pan: 0.15 }),
      P('shawm', sh, 1.15, { pan: -0.1 }),
      P('dulcimer', dul, 2.0, { pan: 0.2 }),
      P('recorder', harm, 0.5, { pan: -0.25 }),
      P('lute', pattern(ch, lute, { oct: 2, patLen: 6, vel: 0.8, strum: 0.02 }), 0.7, { pan: -0.15 }),
      P('gurdy', seq('E3+B3:96', { vel: 0.5 }), 0.4, { cycle: 96 }),
      P('tabor', grid('X.xx.x X.x-.x X.xx.x X.xxxx', 1), 0.65, { cycle: 24, pan: 0.15 }),
      P('frame', grid('X..x..', 1), 0.7, { cycle: 6 }),
      P('tamb', grid('x.xx.x', 1), 0.7, { cycle: 6, layer: 'intense', pan: -0.3 }),
      P('big', grid('X..... ......', 1), 0.6, { cycle: 12, layer: 'intense' }),
      P('naker', grid('...... ...xxx', 1), 0.55, { cycle: 12, layer: 'intense', pan: 0.25 }),
    ],
  });
}

// ───────────────────────── TIDE — "The Ninth Wave" (D Aeolian, 6/8) ─────────────────────────
function battleTide() {
  const c16 = 'Dm:6 Dm:6 C:6 Dm:6 Bb:6 F:6 C:6 Dm:6 F:6 C:6 Bb:6 C:6 Dm:6 Bb:6 Am:6 Dm:6';
  const ch = chords(`${c16} ${c16} ${c16}`);
  const M = 'A4:3 D5:2^ E5:1 | F5:3 E5:2 D5:1 | E5:2 G5:1 E5:2 C5:1 | D5:4 A4:2 | F5:2 G5:1 F5:2 D5:1 | C5:2 F5:1 A5:3 | G5:2 F5:1 E5:2 C5:1 | D5:6 | A5:3^ C6:2 A5:1 | G5:3 E5:3 | F5:2 G5:1 A5:2 F5:1 | E5:2 F5:1 G5:3 | A5:2 G5:1 F5:2 E5:1 | D5:2 F5:1 Bb5:3 | A5:2 G5:1 E5:2 C5:1 | D5:6';
  const tune = seq(M);
  const L = tune.len; // 96
  const rec = cat(tune, rest(L * 2));
  const sh = cat(rest(L), { events: transpose(tune.events, -12), len: L }, rest(L));
  const harpMel = cat(rest(L * 2), { events: transpose(seq(M, { vel: 0.85 }).events, 12), len: L });
  const counter = cat(rest(L), { events: pad(chords(c16), { oct: 4, vel: 0.4, tones: [1] }), len: L }, rest(L));
  return track({
    bpm: 300, len: L * 3, loop: true,
    parts: [
      P('recorder', rec, 0.85, { pan: 0.1 }),
      P('shawm', sh, 1.3, { pan: -0.05 }),
      P('harp', harpMel, 1.4, { pan: 0.2 }),
      P('recorder', counter, 0.45, { pan: -0.3 }),
      P('harp', pattern(ch, WAVE6, { oct: 3, patLen: 6, vel: 0.55 }), 0.6, { pan: -0.2 }),
      P('harp', pattern(ch, [[0, 6, 0]], { oct: 2, patLen: 6, vel: 0.7 }), 0.6),
      P('choirO', pad(ch, { oct: 3, vel: 0.3 }), 0.55),
      P('gurdy', seq('D3+A3:96', { vel: 0.5 }), 0.32, { cycle: 96 }),
      P('frame', grid('X....x X..x.x', 1), 0.7, { cycle: 12 }),
      P('cymbal', seq('C5:48', { vel: 0.4 }), 0.5, { cycle: 48, pan: 0.3 }),
      P('big', grid('X..... ...x..', 1), 0.6, { cycle: 12, layer: 'intense' }),
      P('tabor', grid('..x..x ..x.xx', 1), 0.5, { cycle: 12, layer: 'intense', pan: 0.2 }),
    ],
  });
}

// ───────────────────────── EMBER — "The Anvil-Choir" (D Phrygian, 4/4) ─────────────────────────
function battleEmber() {
  const c16 = 'Dm:4 Dm:4 C:4 Dm:4 Bb:4 C:4 Eb:4 Dm:4 Gm:4 F:4 Eb:4 Dm:4 Gm:4 Eb:4 C:2 Eb:2 Dm:4';
  const ch = chords(`Dm:16 ${c16} ${c16}`);
  const M = 'D5:.5^ D5:.5 Eb5:.5 D5:.5 C5:1 D5:1 | F5:.5 Eb5:.5 D5:.5 C5:.5 D5:2 | C5:.5 D5:.5 Eb5:1 F5:1 G5:1 | A5:1.5^ G5:.5 F5:1 Eb5:1 | F5:.5 F5:.5 G5:.5 F5:.5 Eb5:1 D5:1 | Eb5:.5 D5:.5 C5:.5 Bb4:.5 C5:2 | Bb4:1 C5:.5 D5:.5 Eb5:1 G5:1 | D5:3 r:1 | G5:1^ Bb5:1 A5:.5 G5:.5 F5:1 | A5:1.5 G5:.5 F5:1 C5:1 | Eb5:.5 F5:.5 G5:1 Bb5:1 G5:1 | A5:2 F5:1 D5:1 | D6:1^ C6:.5 Bb5:.5 A5:1 G5:1 | G5:1 F5:.5 Eb5:.5 F5:1 G5:1 | Eb5:1 D5:.5 C5:.5 Bb4:.5 C5:.5 D5:1 | D5:4';
  const tune = seq(M);
  const L = tune.len; // 64
  const sh = cat(rest(16), tune, tune);
  const hornMel = cat(rest(16 + L), { events: transpose(tune.events, -12), len: L });
  const hornRoots = cat(rest(16), { events: pad(chords(c16), { oct: 3, vel: 0.5, tones: [0, 2] }), len: L }, rest(L));
  const riff = [[0, 0.5, 0, 1], [0.5, 0.5, 0, 0.55], [1, 0.5, 0, 0.8], [1.5, 0.5, 0, 0.55], [2, 0.5, 0, 1], [2.5, 0.5, 0, 0.55], [3, 0.5, 2, 0.85], [3.5, 0.5, 3, 0.6]];
  return track({
    bpm: 132, len: 16 + L * 2, loop: true,
    parts: [
      P('shawm', sh, 0.8, { pan: 0.1 }),
      P('horn', hornMel, 1.0, { pan: -0.15 }),
      P('horn', hornRoots, 0.45, { pan: -0.2 }),
      P('lute', pattern(ch, riff, { oct: 2, vel: 0.85 }), 0.7, { pan: -0.1 }),
      P('gurdy', seq('D2+A2:16', { vel: 0.5 }), 0.4, { cycle: 16 }),
      P('big', grid('X...x.x. X...x.xx', 0.5), 0.85, { cycle: 8 }),
      P('anvil', grid('..X...X. ..X...Xx', 0.5), 1.0, { cycle: 8, pan: 0.3 }),
      P('tabor', grid('xoxoxoxx', 0.5), 0.5, { cycle: 4, pan: -0.2 }),
      P('cymbal', seq('C5:16', { vel: 0.5 }), 0.5, { cycle: 16, pan: 0.35 }),
      P('tamb', grid('x-x-x-x-x-x-x-x-', 0.25), 0.4, { cycle: 4, layer: 'intense', pan: -0.3 }),
      P('naker', grid('....x.x. ..x.xxxx', 0.5), 0.6, { cycle: 8, layer: 'intense', pan: 0.2 }),
    ],
  });
}

// ───────────────────────── RADIANCE — "Processional of the Sunspire" (F Lydian) ─────────────────────────
function battleRadiance() {
  const c16 = 'F:4 G:4 F:4 C:4 Dm:4 G:4 C:4 F:4 Am:4 G:4 F:4 C:4 Dm:4 G:4 C:4 F:4';
  const ch = chords(`${c16} ${c16}`);
  const M = 'C5:1 F5:1 A5:1.5 G5:.5 | B5:1^ A5:.5 G5:.5 D5:2 | A5:1 C6:1 B5:.5 A5:.5 G5:1 | G5:3 E5:1 | F5:1 A5:1 D6:1.5 C6:.5 | B5:1 D6:1 G5:2 | A5:1 G5:.5 F5:.5 E5:1 G5:1 | F5:4 | E5:1 A5:1 C6:1.5 B5:.5 | D6:2^ B5:1 G5:1 | A5:1 C6:1 A5:1 F5:1 | E5:1 G5:1 C6:2 | D6:1 C6:.5 B5:.5 A5:1 F5:1 | G5:1 B5:1 D6:1 B5:1 | C6:1.5 B5:.5 A5:1 G5:1 | F5:4';
  const tune = seq(M);
  const L = tune.len; // 64
  const hornMel = cat({ events: transpose(tune.events, -12), len: L }, rest(L));
  const rec = cat(rest(L), tune);
  const hornCounter = cat(rest(L), { events: pad(chords(c16), { oct: 3, vel: 0.45, tones: [0] }), len: L });
  const dul = cat(rest(L), { events: pattern(chords(c16), ARP8, { oct: 4, vel: 0.4 }), len: L });
  return track({
    bpm: 112, len: L * 2, loop: true,
    parts: [
      P('horn', hornMel, 1.1, { pan: 0.05 }),
      P('recorder', rec, 0.85, { pan: 0.12 }),
      P('horn', hornCounter, 0.5, { pan: -0.2 }),
      P('dulcimer', dul, 1.4, { pan: 0.25 }),
      P('organ', pattern(ch, [[0, 2, [0, 1, 2]], [2, 2, [0, 1, 2], 0.85]], { oct: 4, vel: 0.5 }), 0.7, { pan: -0.1 }),
      P('pedal', pattern(ch, [[0, 4, 0]], { oct: 2, vel: 0.6 }), 0.45),
      P('choir', cat(rest(L), { events: pad(chords(c16), { oct: 4, vel: 0.35 }), len: L }), 0.55),
      P('bell', pattern(ch, [[0, 4, 3]], { oct: 4, vel: 0.45, patLen: 8 }), 0.55, { pan: 0.3 }),
      P('tabor', grid('X.x.X.xx X.x.X.x.', 0.5), 0.6, { cycle: 8, pan: -0.15 }),
      P('frame', grid('X...X...', 0.5), 0.6, { cycle: 4 }),
      P('big', grid('X....... ........', 0.5), 0.7, { cycle: 8, layer: 'intense' }),
      P('cymbal', seq('C5:16', { vel: 0.55 }), 0.5, { cycle: 16, layer: 'intense', pan: 0.3 }),
      P('naker', grid('xoxoxoxo', 0.5), 0.45, { cycle: 4, layer: 'intense', pan: 0.2 }),
    ],
  });
}

// ───────────────────────── GLOAM — "Lament of the Barrow-Fens" (E Phrygian) ─────────────────────────
function battleGloam() {
  const c16 = 'Em:4 F:4 Em:4 Dm:4 Am:4 G:4 F:4 Em:4 Am:4 F:4 G:4 Em:4 Dm:4 F:4 Dm:2 F:2 Em:4';
  const ch = chords(`${c16} ${c16}`);
  const M = 'E5:1.5 F5:.5 G5:1 F5:1 | E5:1 D5:1 C5:1 D5:1 | E5:2 B4:2 | D5:1 F5:1 E5:1 D5:1 | C5:1.5 D5:.5 E5:1 A5:1 | G5:1.5 F5:.5 E5:1 D5:1 | F5:2 E5:1 D5:1 | E5:4 | A5:1.5^ B5:.5 C6:1 B5:1 | A5:2 F5:2 | G5:1 A5:.5 G5:.5 F5:1 E5:1 | E5:3 r:1 | F5:1.5 G5:.5 A5:1 F5:1 | C6:2 A5:1 F5:1 | G5:1 F5:1 E5:1 D5:1 | E5:4';
  const tune = seq(M);
  const L = tune.len;
  const rec = cat({ events: transpose(tune.events, -12), len: L }, rest(L));
  const choirMel = cat(rest(L), { events: transpose(seq(M, { vel: 0.75 }).events, -12), len: L });
  const recHigh = cat(rest(L), { events: pad(chords(c16), { oct: 5, vel: 0.32, tones: [2] }), len: L });
  return track({
    bpm: 92, len: L * 2, loop: true,
    parts: [
      P('recorder', rec, 0.95, { pan: 0.1 }),
      P('choir', choirMel, 1.2, { pan: -0.05 }),
      P('recorder', recHigh, 0.45, { pan: 0.3 }),
      P('choirO', pad(ch, { oct: 3, vel: 0.32, tones: [1, 2, 3] }), 0.45, { pan: -0.1 }),
      P('harp', pattern(ch, [[0, 2, 0], [1.5, 1, 0, 0.6], [2, 2, 2, 0.7], [3, 1, 3, 0.5]], { oct: 2, vel: 0.7 }), 0.6, { pan: -0.2 }),
      P('pedal', seq('E2:32', { vel: 0.4 }), 0.5, { cycle: 32 }),
      P('big', grid('X..x.... X..x....', 0.5), 0.65, { cycle: 8 }),
      P('frame', grid('....x... ....x..o', 0.5), 0.5, { cycle: 8 }),
      P('bell', seq('r:28 Bb4:4 r:28 Bb4:4', { vel: 0.4 }), 0.5, { pan: -0.35 }),
      P('cymbal', seq('C5:32', { vel: 0.35 }), 0.4, { cycle: 32, pan: 0.3 }),
      P('tabor', grid('-x-x-x-x', 0.5), 0.45, { cycle: 4, layer: 'intense', pan: 0.2 }),
      P('naker', grid('.... ..xx', 0.5), 0.5, { cycle: 4, layer: 'intense', pan: -0.2 }),
    ],
  });
}

// ───────────────────────── UNDERCROFT — "The Chainway" (D Phrygian, tritones) ─────────────────────────
function battleUndercroft() {
  const c16 = 'Dm:4 Dm:4 Eb:4 Dm:4 Bb:4 Ab:4 Eb:4 Dm:4 Gm:4 Ab:4 Eb:4 Dm:4 Bb:4 Ab:4 Eb:2 A:2 Dm:4';
  const ch = chords(`${c16} ${c16}`);
  const M = 'D5:1^ F5:1 Ab5:2 | G5:1 F5:1 Eb5:1 D5:1 | Eb5:1.5 G5:.5 Bb5:1 Ab5:1 | A5:3 r:1 | F5:1 Bb5:1 A5:1 G5:1 | Ab5:2 G5:1 Eb5:1 | G5:1 F5:1 Eb5:1 D5:1 | D5:4 | Bb5:1^ A5:1 G5:1 D6:1 | C6:2 Ab5:2 | Bb5:1 G5:1 Eb5:1 G5:1 | A5:2 F5:2 | D6:1 C6:1 Bb5:1 A5:1 | Ab5:1 G5:1 F5:1 Eb5:1 | G5:1 F5:1 E5:1 C#5:1 | D5:4';
  const tune = seq(M);
  const L = tune.len;
  const sh = cat(tune, { events: transpose(tune.events, 0), len: L });
  const hornMel = cat(rest(L), { events: transpose(tune.events, -12), len: L });
  return track({
    bpm: 104, len: L * 2, loop: true,
    parts: [
      P('shawm', sh, 0.72, { pan: 0.1 }),
      P('horn', hornMel, 0.75, { pan: -0.15 }),
      P('organ', pad(ch, { oct: 3, vel: 0.45 }), 0.6, { pan: -0.1 }),
      P('pedal', seq('D2+A2:16', { vel: 0.5 }), 0.4, { cycle: 16 }),
      P('choirO', pad(ch, { oct: 3, vel: 0.3, tones: [0, 2] }), 0.6),
      P('choirStab', cat(rest(L), { events: pattern(chords(c16), [[0, 1, [3, 4, 5]], [2.5, 1, [3, 4, 5], 0.8]], { oct: 3, vel: 0.5 }), len: L }), 0.55, { pan: 0.1 }),
      P('lute', pattern(ch, [[0, 0.5, 0], [0.5, 0.5, 0, 0.5], [1.5, 0.5, 0, 0.7], [2, 0.5, 0], [3, 0.5, 2, 0.7], [3.5, 0.5, 0, 0.5]], { oct: 2, vel: 0.75 }), 0.8, { pan: -0.2 }),
      P('big', grid('X..x..X. X..x..Xx', 0.5), 0.8, { cycle: 8 }),
      P('tabor', grid('..x...x.', 0.5), 0.5, { cycle: 4, pan: 0.2 }),
      P('bell', seq('Ab4:16 D4:16', { vel: 0.35 }), 0.5, { cycle: 32, pan: -0.3 }),
      P('naker', grid('xoxoxoxo xoxoxxxx', 0.5), 0.5, { cycle: 8, layer: 'intense', pan: 0.25 }),
      P('anvil', grid('......X. ......XX', 0.5), 0.4, { cycle: 8, layer: 'intense', pan: -0.3 }),
    ],
  });
}

// ───────────────────────── BOSS — "Warden Unbound" (E Phrygian) ─────────────────────────
function boss() {
  const c16 = 'Em:4 Em:4 F:4 Em:4 C:4 Dm:4 F:4 Em:4 Am:4 G:4 F:4 Em:4 Am:4 F:4 Dm:2 F:2 Em:4';
  const intro = 'Em:4 F:4 Em:4 F:4 Em:4 F:4 Em:4 F:4';
  const ch = chords(`${intro} ${c16} ${c16}`);
  const M = 'E5:2^ F5:1 G5:1 | B5:2 A5:1 G5:1 | A5:1.5 G5:.5 F5:1 E5:1 | E5:4 | G5:2^ C6:1 B5:1 | A5:2 F5:1 D5:1 | F5:1 G5:1 A5:1 C6:1 | B5:4 | C6:2^ B5:1 A5:1 | B5:1.5 A5:.5 G5:1 D5:1 | A5:1 G5:1 F5:1 E5:1 | E5:2 B4:2 | E6:2^ D6:1 C6:1 | C6:2 A5:1 F5:1 | D6:1 C6:1 B5:1 A5:1 | E5:4';
  const tune = seq(M);
  const L = tune.len; // 64
  const len = 32 + L * 2;
  const hornA = cat(rest(32), { events: transpose(tune.events, -12), len: L }, { events: transpose(tune.events, -12), len: L });
  const choirB = cat(rest(32 + L), seq(M, { vel: 0.85 }));
  const shawmB = cat(rest(32 + L), seq(M, { vel: 0.7 }));
  const ost = seq('E2:.5^ E2:.5 E2:.5 F2:.5 E2:.5 E2:.5 G2:.5 F2:.5');
  return track({
    bpm: 124, len, loop: true,
    parts: [
      P('horn', hornA, 0.85, { pan: -0.05 }),
      P('choir', choirB, 0.75, { pan: 0.05 }),
      P('shawm', shawmB, 0.5, { pan: 0.2 }),
      P('lute', ost, 0.6, { cycle: 4, pan: -0.15 }),
      P('pedal', seq('E2:32', { vel: 0.5 }), 0.65, { cycle: 32 }),
      P('organ', cat(rest(32 + L), { events: pad(chords(c16), { oct: 4, vel: 0.45 }), len: L }), 0.6, { pan: -0.2 }),
      P('choirStab', pattern(chords(intro), [[0, 1, [0, 1, 2]], [2.5, 1, [0, 1, 2], 0.8]], { oct: 3, vel: 0.6 }), 0.7),
      P('choirO', cat(rest(32), { events: pad(chords(c16), { oct: 3, vel: 0.3 }), len: L }, rest(L)), 0.55),
      P('big', grid('X..xX..x X..xX.xx', 0.5), 0.9, { cycle: 8 }),
      P('naker', grid('x.x.x.xx', 0.5), 0.55, { cycle: 4, pan: 0.2 }),
      P('cymbal', seq('C5:16', { vel: 0.6 }), 0.55, { cycle: 16, pan: 0.3 }),
      P('bigbell', seq('E3:32', { vel: 0.5 }), 0.45, { cycle: 32, pan: -0.25 }),
      P('tabor', grid('xoxoxoxoxoxoXoxo', 0.25), 0.45, { cycle: 4, layer: 'intense', pan: -0.2 }),
      P('anvil', grid('..X...X.', 0.5), 0.4, { cycle: 4, layer: 'intense', pan: 0.3 }),
    ],
  });
}

// ───────────────────────── FINAL BOSS — "Vharos, Eater of Wellsprings" (D minor/Phrygian) ─────────────────────────
function finalBoss() {
  // S1 chant (8 bars), S2 main theme (16), S3 hope (8), S4 frenzy (8)
  const chant = 'D4:2^ D4:1 C4:1 | D4:2 F4:2 | E4:1 D4:1 C4:1 A3:1 | D4:4 | F4:2^ G4:1 F4:1 | E4:2 D4:2 | C4:1 D4:1 E4:1 C4:1 | D4:4';
  const c2 = 'Dm:4 Gm:4 Eb:4 Dm:4 Bb:4 C:4 Eb:4 A:4 Dm:4 Gm:4 Eb:4 Dm:4 Bb:4 Gm:4 A:4 Dm:4';
  const c3 = 'Bb:4 C:4 Dm:4 Bb:4 Gm:4 A:4 D:4 D:4';
  const c4 = 'Dm:4 Eb:4 Dm:4 Eb:4 Gm:4 Eb:4 A:4 A:4';
  const all = chords(`Dm:32 ${c2} ${c3} ${c4}`);
  const theme = 'D5:1.5^ A5:.5 A5:1 G5:.5 F5:.5 | G5:1.5 Bb5:.5 A5:1 G5:1 | G5:1 F5:.5 Eb5:.5 D5:1 Eb5:1 | D5:3 A4:1 | F5:1.5^ Bb5:.5 Bb5:1 A5:.5 G5:.5 | G5:1 E5:1 C6:2 | Bb5:1 G5:1 Eb5:1 G5:1 | A5:2 C#6:2^ | D6:1.5^ C6:.5 Bb5:.5 A5:.5 A5:1 | Bb5:1.5 A5:.5 G5:1 D5:1 | Eb5:1 G5:1 Bb5:1 Eb6:1 | D6:2 A5:2 | F5:1 Bb5:1 D6:1 C6:1 | Bb5:1 A5:1 G5:1 F5:1 | E5:1 G5:1 C#6:1 E6:1^ | D6:4';
  const hope = 'F5:2 D5:2 | E5:2 G5:2 | A5:4 | F5:2 D5:2 | G5:2 Bb5:2 | A5:2 C#6:2 | D6:4^ | F#5:2 A5:2';
  const frenzy = 'D5:.5^ Eb5:.5 F5:.5 Eb5:.5 D5:.5 C5:.5 D5:.5 A4:.5 | Eb5:.5^ F5:.5 G5:.5 F5:.5 Eb5:.5 D5:.5 Eb5:.5 Bb4:.5 | D5:.5^ Eb5:.5 F5:.5 G5:.5 A5:.5 G5:.5 F5:.5 Eb5:.5 | G5:.5^ F5:.5 Eb5:.5 D5:.5 Eb5:.5 F5:.5 G5:.5 Bb5:.5 | Bb5:.5^ A5:.5 G5:.5 F5:.5 G5:.5 A5:.5 Bb5:.5 D6:.5 | C6:.5^ Bb5:.5 G5:.5 Eb5:.5 G5:.5 Bb5:.5 Eb6:.5 Bb5:.5 | A5:.5^ C#6:.5 E6:.5 C#6:.5 A5:.5 E5:.5 C#5:.5 E5:.5 | A4:1^ C#5:1 E5:1 A5:1';
  const S1 = 32, S2 = 64, S3 = 32, S4 = 32;
  const len = S1 + S2 + S3 + S4;
  const chantEv = seq(chant, { vel: 0.9 });
  const chantLow = { events: transpose(chantEv.events, -12), len: S1 };
  const hornTheme = cat(rest(S1), seq(theme), rest(S3 + S4));
  const hornLow = cat(rest(S1), { events: transpose(seq(theme, { vel: 0.7 }).events, -12), len: S2 }, rest(S3 + S4));
  const hornHope = cat(rest(S1 + S2), seq(hope, { vel: 0.85 }), { events: pad(chords(c4), { oct: 3, vel: 0.5, tones: [0, 2] }), len: S4 });
  const shawmF = cat(rest(S1 + S2 + S3), seq(frenzy));
  const ost = seq('D2:.5^ D2:.5 D2:.5 Eb2:.5 D2:.5 D2:.5 F2:.5 Eb2:.5');
  const ostEv = cat(rest(S1), { events: loopTo(ost.events, 4, S2), len: S2 }, rest(S3), { events: loopTo(ost.events, 4, S4), len: S4 });
  const sec = (s, e) => all.filter((c) => c.t >= s && c.t < e);
  return track({
    bpm: 136, len, loop: true,
    parts: [
      P('choir', chantEv, 0.9, { pan: 0.05 }),
      P('choirO', chantLow, 0.8, { pan: -0.05 }),
      P('horn', hornTheme, 0.85, { pan: 0.08 }),
      P('horn', hornLow, 0.7, { pan: -0.12 }),
      P('horn', hornHope, 0.7, { pan: 0 }),
      P('shawm', shawmF, 0.7, { pan: 0.15 }),
      P('lute', ostEv, 0.65, { pan: -0.2 }),
      P('pedal', pattern(all, [[0, 4, 0]], { oct: 1, vel: 0.6 }), 0.5),
      P('organ', pad(sec(S1, len), { oct: 4, vel: 0.45 }), 0.6, { pan: -0.15 }),
      P('choir', pad(sec(S1 + S2, S1 + S2 + S3), { oct: 4, vel: 0.5, tones: [0, 1, 2, 3] }), 0.65, { pan: 0.1 }),
      P('choirStab', pattern(sec(S1 + S2 + S3, len), [[0, 1, [3, 4, 5]], [1.5, 1, [3, 4, 5], 0.8]], { oct: 3, vel: 0.55 }), 0.6),
      P('bell', pattern(sec(S1 + S2, S1 + S2 + S3), [[0, 1, 3], [1, 1, 4], [2, 1, 5], [3, 1, 4]], { oct: 4, vel: 0.5 }), 0.55, { pan: 0.3 }),
      P('bigbell', seq('D3:8 r:24', { vel: 0.7 }), 0.6, { pan: -0.2 }),
      P('big', cat({ events: grid('X...X... X...X.x.', 0.5), len: 8 }, rest(0)), 0.9, { cycle: 8 }),
      P('big', cat(rest(S1), { events: loopTo(grid('..x...x. ..x..xxx', 0.5), 8, S2), len: S2 }, rest(S3), { events: loopTo(grid('X.x.X.x.', 0.5), 4, S4), len: S4 }), 0.6),
      P('naker', cat(rest(S1), { events: loopTo(grid('x.x.x.xx', 0.5), 4, S2), len: S2 }, rest(S3), { events: loopTo(grid('xxxxxxxx', 0.5), 4, S4), len: S4 }), 0.55, { pan: 0.2 }),
      P('cymbal', seq('C5:16', { vel: 0.6 }), 0.55, { cycle: 16, pan: 0.3 }),
      P('anvil', cat(rest(S1), { events: loopTo(grid('..X...X.', 0.5), 4, S2), len: S2 }), 0.35, { pan: -0.3 }),
      P('tabor', grid('xoxoxoxoxoxoXoXo', 0.25), 0.45, { cycle: 4, layer: 'intense', pan: -0.2 }),
      P('tamb', grid('x-x-x-x-', 0.25), 0.35, { cycle: 2, layer: 'intense', pan: 0.3 }),
    ],
  });
}

// ───────────────────────── CHAPEL — "Vespers in the Chapel of Saints" (C Ionian) ─────────────────────────
function chapel() {
  const c = chords('C:4 Am:4 F:4 G:4 C:4 Em:4 F:4 G:4 Am:4 F:4 C:4 G:4 F:4 Dm:4 Gsus4:2 G:2 C:4');
  const top = 'E5:4 | E5:2 C5:2 | F5:2 A5:2 | G5:4 | G5:2 E5:2 | B4:2 E5:2 | A5:2 F5:2 | D5:4 | E5:2 A5:2 | C6:2 A5:2 | G5:2 E5:2 | D5:4 | C5:2 F5:2 | A5:2 F5:2 | G5:4 | C5:4';
  return track({
    bpm: 60, len: 64, loop: true,
    parts: [
      P('organ', pad(c, { oct: 3, vel: 0.42, tones: [0, 1, 2, 3] }), 0.6, { pan: -0.1 }),
      P('pedal', pattern(c, [[0, 4, 0]], { oct: 2, vel: 0.5 }), 0.6),
      P('choir', seq(top, { vel: 0.5 }), 0.65, { pan: 0.1 }),
      P('choirO', pad(c, { oct: 3, vel: 0.28, tones: [1, 2] }), 0.5),
      P('harp', pattern(c, [[0, 1, 3], [0.5, 1, 4], [1, 1, 5], [1.5, 1, 6]], { oct: 3, vel: 0.35, patLen: 8 }), 1.2, { pan: 0.25 }),
      P('bell', seq('C5:32 G4:32', { vel: 0.45 }), 0.5, { pan: -0.3 }),
    ],
  });
}

// ───────────────────────── VICTORY & DEFEAT (one-shots) ─────────────────────────
function victory() {
  const h1 = seq('A4:1/3^ A4:1/3 A4:1/3 D5:1^ A4:.5 D5:.5 F#5:1 | E5:.5 F#5:.5 G5:.5 A5:.5 D6:3^', { vel: 0.95 });
  const h2 = seq('F#4:1/3 F#4:1/3 F#4:1/3 A4:1 F#4:.5 A4:.5 D5:1 | C#5:.5 D5:.5 E5:.5 F#5:.5 A5:3', { vel: 0.8 });
  const h3 = seq('D4:1/3 D4:1/3 D4:1/3 F#4:1 D4:.5 F#4:.5 A4:1 | A4:.5 A4:.5 C#5:.5 C#5:.5 F#5:3', { vel: 0.7 });
  return track({
    bpm: 112, len: 8, loop: false, tail: 4,
    parts: [
      P('horn', h1, 0.95, { pan: 0.15 }),
      P('horn', h2, 0.75, { pan: -0.15 }),
      P('horn', h3, 0.65, { pan: 0 }),
      P('organ', seq('r:5 D4+F#4+A4+D5:3'), 0.6),
      P('pedal', seq('r:5 D2:3'), 0.7),
      P('choir', seq('r:5 D4+A4+F#5:3', { vel: 0.6 }), 0.7),
      P('naker', grid('xxxxxxxxxxxx', 1 / 3), 0.6),
      P('big', seq('C4:1 r:4 C4:3^'), 0.9),
      P('cymbal', seq('r:5 C5:3^'), 0.7),
      P('bell', seq('r:5 D5:3', { vel: 0.7 }), 0.6, { pan: 0.3 }),
      P('harp', seq('r:5 D4:1/8 F#4:1/8 A4:1/8 D5:1/8 F#5:1/8 A5:1/8 D6:2.25', { vel: 0.6 }), 0.6, { pan: -0.3 }),
    ],
  });
}

function defeat() {
  return track({
    bpm: 66, len: 16, loop: false, tail: 5,
    parts: [
      P('recorder', seq('A4:2 G4:1 F4:1 | E4:2 D4:2 | F4:1 E4:1 D4:1 C#4:1 | D4:4', { vel: 0.7 }), 0.85, { pan: 0.1 }),
      P('choirO', seq('F3+A3+D4:4 E3+G3+C4:4 E3+A3+C#4:4 F3+A3+D4:4', { vel: 0.4 }), 0.55),
      P('bigbell', seq('D3:8 D3:8', { vel: 0.75 }), 0.6, { pan: -0.2 }),
      P('harp', seq('r:12 A4:.25 F4:.25 D4:.25 A3:.25 D3:3', { vel: 0.55 }), 0.6, { pan: 0.25 }),
      P('pedal', seq('D2:16', { vel: 0.4 }), 0.6),
    ],
  });
}

const BUILDERS = {
  title, map, chapel, boss, final_boss: finalBoss, victory, defeat,
  battle_thorn: battleThorn, battle_tide: battleTide, battle_ember: battleEmber,
  battle_radiance: battleRadiance, battle_gloam: battleGloam, battle_undercroft: battleUndercroft,
};
const cache = {};
export function getTrack(name) {
  if (!BUILDERS[name]) return null;
  return (cache[name] ||= BUILDERS[name]());
}
export const TRACK_NAMES = Object.keys(BUILDERS);
export { vol, shift };
