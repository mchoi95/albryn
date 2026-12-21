// Where each chapter lies on the Mappa Albrynis, and the road that winds between them.
// Map units: a tall leaf 360 wide × 1320 high; the road runs from the north coast down through the
// five Wellsprings to the pit of the Undercroft at the bottom of the world.
import { DUNGEONS } from '../data/dungeons.js';

export const MAP_W = 360, MAP_H = 1320;

// kind selects the vignette painted at the place
export const PLACES = {
  mossgate: { x: 262, y: 146, kind: 'road' },
  wodewose: { x: 124, y: 214, kind: 'hollow' },
  briar_cathedral: { x: 228, y: 302, kind: 'cathedral' },
  gullwrack: { x: 92, y: 392, kind: 'strand' },
  sunken_cloister: { x: 176, y: 462, kind: 'cloister' },
  drowned_abbey: { x: 70, y: 548, kind: 'abbey' },
  ashfall: { x: 178, y: 618, kind: 'pass' },
  bellows: { x: 284, y: 674, kind: 'bellows' },
  great_forge: { x: 232, y: 770, kind: 'forge' },
  pilgrim_stair: { x: 138, y: 826, kind: 'stair' },
  gilded_saints: { x: 82, y: 906, kind: 'hall' },
  belfry: { x: 190, y: 924, kind: 'spire' },
  wightmere: { x: 292, y: 990, kind: 'lake' },
  mothwood: { x: 224, y: 1066, kind: 'deadwood' },
  ashen_barrow: { x: 300, y: 1134, kind: 'barrow' },
  chainway: { x: 172, y: 1132, kind: 'chains' },
  five_saints: { x: 88, y: 1198, kind: 'tombs' },
  eclipse_throne: { x: 196, y: 1258, kind: 'abyss' },
};

// The road comes ashore at the north
export const START = { x: 306, y: 70 };

export const REGION_LABELS = [
  { id: 'greenmarch', text: 'HOLLIN', sub: 'the Greenmarch', x: 168, y: 120 },
  { id: 'saltglass', text: 'THE SALTGLASS', sub: 'coast of the drowned', x: 250, y: 420 },
  { id: 'cinder', text: 'CINDER MARCHES', sub: 'Kharnhold', x: 300, y: 590, anchor: 'right' },
  { id: 'aurel', text: 'AUREL', sub: 'the holy city', x: 250, y: 860 },
  { id: 'fens', text: 'BARROW-FENS', sub: 'where the dead sleep', x: 44, y: 1004, anchor: 'left' },
  { id: 'undercroft', text: 'THE UNDERCROFT', sub: 'beneath the world', x: 340, y: 1208, anchor: 'right' },
];

// Catmull-Rom through the places, with a meander between each pair so the road winds
function catmull(pts, per) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

let ROAD = null;
// { pts: [[x,y]...], at: index in pts of each chapter (by DUNGEONS order), startAt: 0 }
export function road() {
  if (ROAD) return ROAD;
  const ctrl = [[START.x, START.y]];
  const mark = [];
  let prev = START;
  DUNGEONS.forEach((d, i) => {
    const p = PLACES[d.id];
    // a meander: the midpoint pushed sideways, alternating
    const mx = (prev.x + p.x) / 2, my = (prev.y + p.y) / 2;
    const dx = p.x - prev.x, dy = p.y - prev.y, L = Math.hypot(dx, dy) || 1;
    const side = i % 2 ? 1 : -1, amt = Math.min(22, L * 0.16);
    ctrl.push([mx - (dy / L) * amt * side, my + (dx / L) * amt * side]);
    mark.push(ctrl.length);
    ctrl.push([p.x, p.y]);
    prev = p;
  });
  const per = 14;
  const pts = catmull(ctrl, per);
  ROAD = { pts, at: mark.map((ci) => ci * per), startAt: 0 };
  return ROAD;
}
