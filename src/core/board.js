// Pure board logic: 6x5 rune grid, matching, gravity and skyfall.
// Shared by the game and the headless balance simulator.

export const COLS = 6;
export const ROWS = 5;
export const N = COLS * ROWS;

// Rune kinds. 0-4 are the five elements, 5 is Grace (healing), 6 is Blight (jammer).
export const EMBER = 0, TIDE = 1, THORN = 2, RADIANCE = 3, GLOAM = 4, GRACE = 5, BLIGHT = 6;
export const EMPTY = -1;
export const RUNE_KINDS = 7;

export const idx = (r, c) => r * COLS + c;
export const rowOf = (i) => (i / COLS) | 0;
export const colOf = (i) => i % COLS;

export const DEFAULT_WEIGHTS = [1, 1, 1, 1, 1, 1, 0];

function weightedPick(rng, weights) {
  let total = 0;
  for (let k = 0; k < weights.length; k++) total += weights[k];
  let x = rng() * total;
  for (let k = 0; k < weights.length; k++) {
    x -= weights[k];
    if (x < 0) return k;
  }
  return 0;
}

// Generate a board with no pre-existing matches.
export function createBoard(rng, weights = DEFAULT_WEIGHTS) {
  const b = new Int8Array(N);
  for (let i = 0; i < N; i++) {
    const r = rowOf(i), c = colOf(i);
    let k, tries = 0;
    do {
      k = weightedPick(rng, weights);
      tries++;
    } while (
      tries < 40 &&
      ((c >= 2 && b[i - 1] === k && b[i - 2] === k) ||
        (r >= 2 && b[i - COLS] === k && b[i - 2 * COLS] === k))
    );
    b[i] = k;
  }
  return b;
}

// Find all matched groups. A cell is "matched" if it lies in a horizontal or vertical
// run of 3+ identical runes. Matched cells of the same kind that touch orthogonally
// merge into a single group (one combo), like a real match-3 "connected clear".
const _mark = new Uint8Array(N);
const _seen = new Uint8Array(N);
const _stack = new Int16Array(N);
export function findMatches(b) {
  _mark.fill(0);
  let any = false;
  for (let r = 0; r < ROWS; r++) {
    let c = 0;
    while (c < COLS) {
      const k = b[idx(r, c)];
      let e = c + 1;
      while (e < COLS && b[idx(r, e)] === k) e++;
      if (k !== EMPTY && e - c >= 3) {
        for (let x = c; x < e; x++) _mark[idx(r, x)] |= 1;
        any = true;
      }
      c = e;
    }
  }
  for (let c = 0; c < COLS; c++) {
    let r = 0;
    while (r < ROWS) {
      const k = b[idx(r, c)];
      let e = r + 1;
      while (e < ROWS && b[idx(e, c)] === k) e++;
      if (k !== EMPTY && e - r >= 3) {
        for (let y = r; y < e; y++) _mark[idx(y, c)] |= 2;
        any = true;
      }
      r = e;
    }
  }
  if (!any) return [];
  _seen.fill(0);
  const groups = [];
  for (let i = 0; i < N; i++) {
    if (!_mark[i] || _seen[i]) continue;
    const k = b[i];
    const cells = [];
    let sp = 0;
    _stack[sp++] = i;
    _seen[i] = 1;
    while (sp) {
      const j = _stack[--sp];
      cells.push(j);
      const r = rowOf(j), c = colOf(j);
      const nb = [r > 0 ? j - COLS : -1, r < ROWS - 1 ? j + COLS : -1, c > 0 ? j - 1 : -1, c < COLS - 1 ? j + 1 : -1];
      for (const n of nb) {
        if (n >= 0 && !_seen[n] && _mark[n] && b[n] === k) {
          _seen[n] = 1;
          _stack[sp++] = n;
        }
      }
    }
    // shape info: a full row of 6 and "cross"/line-of-5 flags
    let rowFull = false;
    if (cells.length >= COLS) {
      const byRow = new Map();
      for (const j of cells) byRow.set(rowOf(j), (byRow.get(rowOf(j)) || 0) + 1);
      for (const [rr, n] of byRow) if (n === COLS) {
        let ok = true;
        for (let x = 0; x < COLS; x++) if (!(_mark[idx(rr, x)] & 1) || b[idx(rr, x)] !== k) ok = false;
        if (ok) rowFull = true;
      }
    }
    cells.sort((a, z) => a - z);
    groups.push({ kind: k, cells, count: cells.length, row: rowFull });
  }
  // Clear order: bottom-most groups first, left to right — reads naturally as a cascade.
  groups.sort((a, z) => {
    const ar = Math.max(...a.cells.map(rowOf)), zr = Math.max(...z.cells.map(rowOf));
    if (ar !== zr) return zr - ar;
    return Math.min(...a.cells.map(colOf)) - Math.min(...z.cells.map(colOf));
  });
  return groups;
}

// Apply gravity in place. Returns movement list [{from, to}] and spawn list [{to, kind, drop}]
// (drop = how many cells above the board the new rune starts).
export function applyGravity(b, rng, weights = DEFAULT_WEIGHTS, skyfall = true) {
  const moves = [];
  const spawns = [];
  for (let c = 0; c < COLS; c++) {
    let write = ROWS - 1;
    for (let r = ROWS - 1; r >= 0; r--) {
      const i = idx(r, c);
      if (b[i] !== EMPTY) {
        if (write !== r) {
          b[idx(write, c)] = b[i];
          b[i] = EMPTY;
          moves.push({ from: i, to: idx(write, c) });
        }
        write--;
      }
    }
    const empties = write + 1;
    if (skyfall) {
      for (let r = write; r >= 0; r--) {
        const k = weightedPick(rng, weights);
        b[idx(r, c)] = k;
        spawns.push({ to: idx(r, c), kind: k, drop: empties });
      }
    }
  }
  return { moves, spawns };
}

// Fully resolve a board: repeat match -> clear -> gravity until stable.
// Returns {waves:[{groups, moves, spawns}], groups:[all groups]}.
// weights may be a function of the board (fair skyfall), evaluated before each wave falls.
export function resolveBoard(b, rng, weights = DEFAULT_WEIGHTS, skyfall = true, maxWaves = 30) {
  const waves = [];
  const all = [];
  for (let w = 0; w < maxWaves; w++) {
    const groups = findMatches(b);
    if (!groups.length) break;
    for (const g of groups) for (const i of g.cells) b[i] = EMPTY;
    const grav = applyGravity(b, rng, typeof weights === 'function' ? weights(b) : weights, skyfall);
    waves.push({ groups, moves: grav.moves, spawns: grav.spawns });
    all.push(...groups);
    if (!skyfall) {
      // without skyfall, empties remain; keep going in case gravity made new matches
    }
  }
  return { waves, groups: all };
}

// Neighbors for dragging: 8-connected (diagonals allowed).
export function dragNeighbors(i) {
  const r = rowOf(i), c = colOf(i);
  const out = [];
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS) out.push(idx(rr, cc));
    }
  return out;
}

export function swap(b, a, z) {
  const t = b[a];
  b[a] = b[z];
  b[z] = t;
}

export function countKinds(b) {
  const n = new Array(RUNE_KINDS).fill(0);
  for (let i = 0; i < N; i++) if (b[i] >= 0) n[b[i]]++;
  return n;
}

// ───────── fairness ─────────
// Skyfall that quietly evens out the board: colours that are running short fall a little more
// often and colours that have piled up a little less, and the company's own colours are never
// starved. The board still feels random; it just stops dealing hands that cannot be played.
export function fairWeights(b, base = DEFAULT_WEIGHTS, favour = []) {
  const n = new Array(RUNE_KINDS).fill(0);
  for (let i = 0; i < N; i++) if (b[i] >= 0) n[b[i]]++;
  const w = base.slice();
  for (let k = 0; k < GRACE + 1; k++) {
    if (!w[k]) continue;
    const want = favour.includes(k) ? 5 : 4;
    if (n[k] < want) w[k] *= 1 + 0.55 * (want - n[k]);
    else if (n[k] >= 8) w[k] *= Math.max(0.35, 1 - 0.18 * (n[k] - 7));
  }
  return w;
}

// How many separate matches the runes on the board could make at most (ignoring geometry).
export function boardPotential(b, kinds = [EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE]) {
  const n = countKinds(b);
  let p = 0;
  for (const k of kinds) p += Math.floor(n[k] / 3);
  return p;
}

function makesRun(b, i, k) {
  const r = rowOf(i), c = colOf(i);
  const at = (rr, cc) => (rr >= 0 && rr < ROWS && cc >= 0 && cc < COLS ? b[idx(rr, cc)] : -9);
  for (const [dr, dc] of [[0, 1], [1, 0]]) {
    let len = 1;
    for (let s = 1; at(r + dr * s, c + dc * s) === k; s++) len++;
    for (let s = 1; at(r - dr * s, c - dc * s) === k; s++) len++;
    if (len >= 3) return true;
  }
  return false;
}

// Guarantee a playable hand: at least `minPotential` possible matches, and at least `minFavour`
// runes of each favoured colour (the heroes' elements). Recolours a few runes from the most
// plentiful colours, never creating a ready-made match and never touching Blight.
// Returns the cells it changed (usually none).
export function ensurePlayable(b, rng, favour = [], { minPotential = 6, minFavour = 3, kinds = [EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE] } = {}) {
  const changed = [];
  for (let guard = 0; guard < 24; guard++) {
    const n = countKinds(b);
    let need = -1;
    for (const k of favour) if (kinds.includes(k) && n[k] < minFavour) { need = k; break; }
    if (need < 0 && boardPotential(b, kinds) < minPotential) {
      // the colour closest to completing another triple
      let bestK = -1, bestR = -1;
      for (const k of kinds) { const r = n[k] % 3; if (r > bestR || (r === bestR && favour.includes(k))) { bestR = r; bestK = k; } }
      need = bestK;
    }
    if (need < 0) break;
    // take from the colour with the most spare runes beyond a multiple of three
    let from = -1, spare = -1;
    for (const k of kinds) { if (k === need) continue; const sp = n[k] % 3 + (n[k] > 6 ? 3 : 0); if (n[k] > (favour.includes(k) ? minFavour : 0) && sp > spare) { spare = sp; from = k; } }
    if (from < 0) break;
    const cells = [];
    for (let i = 0; i < N; i++) if (b[i] === from && !makesRun(b, i, need)) cells.push(i);
    if (!cells.length) break;
    const i = cells[Math.floor(rng() * cells.length)];
    b[i] = need;
    if (!changed.includes(i)) changed.push(i);
  }
  return changed;
}
