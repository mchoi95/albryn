// The journey map (the Mappa Albrynis, an illuminated leaf you scroll down) and dungeon scouting.
import { h, button, icon, illum, lazyImg, monsterImg, shieldImg, roundelImg, itemImg, sheet, elName, fmt, toast } from '../kit.js';
import { DPR, ruleSVG } from '../art.js';
import { journeyState, journeyGold, pilgrimSprite } from '../mapart.js';
import { MAP_W, MAP_H, PLACES, road } from '../mapdata.js';
import { REGIONS, DUNGEONS, DUNGEON_BY_ID, REGION_BY_ID } from '../../data/dungeons.js';
import { MONSTERS } from '../../data/monsters.js';
import { ITEMS } from '../../data/heroes.js';
import { ELEMENTS, strongAgainst } from '../../data/elements.js';
import { isUnlocked } from '../../core/progression.js';
import { sceneCanvas } from '../../render/scenes.js';
import { STORY, taleSeen } from '../../data/story.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII'];
export { ROMAN };

export function nextDungeon(save) {
  return DUNGEONS.find((d) => isUnlocked(save, d) && !save.cleared[d.id]) || null;
}

export function purseRow(save) {
  const row = h('div.purse-row');
  for (const k of ['sigil', 'tome', 'heart', 'shard_ember', 'shard_tide', 'shard_thorn', 'shard_radiance', 'shard_gloam']) {
    row.append(h('span.coin', { title: ITEMS[k].name }, itemImg(k, 20), h('b', {}, save.items[k] || 0)));
  }
  return row;
}

// ── the journey map ──
const MAP_DPR = Math.min(DPR, 2);
const STATE = new Map();
function stateCanvas(n) {
  const k = n + '@' + MAP_DPR;
  if (!STATE.has(k)) { if (STATE.size > 3) STATE.delete(STATE.keys().next().value); STATE.set(k, journeyState(n, MAP_DPR)); }
  // each page gets its own copy, so the page turning away keeps its picture
  const src = STATE.get(k), c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  c.getContext('2d').drawImage(src, 0, 0);
  return c;
}
// the gilded parts of the leaf, as a mask for the light that travels over the gold
const GOLDURL = new Map();
function goldSheen(n, el) {
  const apply = (u) => { el.style.webkitMaskImage = el.style.maskImage = `url(${u})`; el.classList.add('on'); };
  if (GOLDURL.has(n)) { apply(GOLDURL.get(n)); return; }
  setTimeout(() => journeyGold(n, MAP_DPR).toBlob((b) => { if (!b) return; const u = URL.createObjectURL(b); GOLDURL.set(n, u); apply(u); }), 400);
}
let PILGRIM = null;
function pilgrimURL() { return PILGRIM || (PILGRIM = pilgrimSprite(Math.round(30 * MAP_DPR * 1.5)).toDataURL()); }
const pct = (x, y) => ({ left: (x / MAP_W) * 100 + '%', top: (y / MAP_H) * 100 + '%' });
// the pilgrim stands a little to the west of the place, so the picture stays clear
const PIL_DX = -27, PIL_DY = 12;

export function mapScreen(meta) {
  const app = meta.app, save = app.save;
  const last = DUNGEONS.length - 1;
  const nd = nextDungeon(save);
  const n = nd ? DUNGEONS.indexOf(nd) : DUNGEONS.length;
  const here = Math.min(n, last);
  save.flags = save.flags || {};
  // first sight of the map on a fresh chronicle: the road ink itself onto the page
  let seen = save.flags.mapSeen;
  if (seen == null) seen = n === 0 ? -1 : n;
  const reveal = seen < n;
  const { page, body } = meta.page({ kicker: 'Mappa Albrynis', title: 'The Pilgrim Road', nav: true, right: meta.purse(), cls: 'mappage' });

  // ── the progress strip: how far you have come, and the black sun at the end
  const pips = h('div.jpips');
  DUNGEONS.forEach((d, i) => {
    const st = i < n ? 'done' : i === n ? 'now' : 'ahead';
    pips.append(h('span.jpip.' + st + (d.boss ? '.boss' : '') + (d.final ? '.final' : ''), { title: d.name }));
  });
  const strip = h('div.jstrip', {},
    h('div.jchap', {}, n <= last ? h('span', {}, 'Chapter ', h('b', {}, ROMAN[n]), ' of XVIII') : h('span', {}, 'All ', h('b', {}, 'XVIII'), ' chapters written')),
    pips);

  // ── the leaf
  const journey = h('div.journey');
  const base = stateCanvas(reveal ? seen : n);
  base.className = 'jcanvas';
  journey.append(base);
  let top = null;
  if (reveal) { top = stateCanvas(n); top.className = 'jcanvas jtop'; top.style.webkitMaskImage = top.style.maskImage = 'radial-gradient(circle at 50% 50%, #000 0px, transparent 0px)'; journey.append(top); }
  const sheen = h('div.jsheen');
  journey.append(sheen);
  goldSheen(n, sheen);
  // the dark place smoulders, always
  const dark = PLACES.eclipse_throne;
  const smoke = h('div.jsmoke', { style: pct(dark.x, dark.y - 30) });
  for (let i = 0; i < 6; i++) smoke.append(h('span', { style: { animationDelay: (i * 0.9) + 's', left: (i % 3 - 1) * 9 + 'px' } }));
  journey.append(h('div.jeclipse', { style: pct(dark.x, dark.y - 30) }), smoke);
  // a halo of gold about the place now before you
  let halo = null;
  if (n <= last) { const p = PLACES[DUNGEONS[n].id]; halo = h('div.jhalo' + (reveal ? '.wait' : ''), { style: pct(p.x, p.y - 4) }); journey.append(halo); }
  // places to tap
  DUNGEONS.forEach((d, i) => {
    const p = PLACES[d.id], open = isUnlocked(save, d), known = i <= n || d.final;
    const b = h('button.jplace' + (open ? '' : '.locked'), { type: 'button', style: pct(p.x, p.y - 4), 'aria-label': known ? d.name : 'An unwritten chapter' });
    b.addEventListener('click', () => {
      if (!open) {
        app.audio.sfx('error'); app.haptic(20);
        toast(page, d.final ? 'Here lieth the Dark. Its hour is not yet come.' : 'This page of the chronicle is not yet written.');
        return;
      }
      app.audio.sfx('click');
      meta.show('dungeon', { id: d.id });
    });
    journey.append(b);
  });
  // the pilgrim
  const R = road();
  const atPt = (k) => R.pts[Math.max(0, Math.min(R.pts.length - 1, k))];
  const from = seen < 0 ? 12 : R.at[Math.min(seen, last)], to = R.at[here];
  const pil = h('img.jpilgrim', { src: pilgrimURL(), alt: '' });
  const pilAt = (k, bob = 0) => { const [x, y] = atPt(k); const s = pct(x + PIL_DX, y + PIL_DY + bob); pil.style.left = s.left; pil.style.top = s.top; };
  pilAt(reveal ? from : to);
  journey.append(pil);

  const view = h('div.jview.scroll', {}, journey, h('div.jfoot', {}, purseRow(save)));
  // a glimpse of what waits at the bottom of the world, until you scroll down to it
  const glimpse = h('button.jglimpse', { type: 'button' }, h('span.jsun'), h('span', {}, n <= last ? `The Eclipse Throne · ${last - n === 0 ? 'the last chapter' : (last - n) + ' chapters ahead'}` : 'The Eclipse Throne · the sun restored'));
  glimpse.addEventListener('click', () => { app.audio.sfx('page'); view.scrollTo({ top: view.scrollHeight, behavior: 'smooth' }); });
  view.addEventListener('scroll', () => { glimpse.classList.toggle('gone', view.scrollTop + view.clientHeight > journey.offsetHeight * ((dark.y - 70) / MAP_H)); }, { passive: true });
  body.append(strip, h('div.jframe', {}, view, glimpse));

  if (nd) {
    const reg = REGION_BY_ID[nd.region];
    body.append(h('div.nextcard', {},
      roundelImg(reg.element, 40),
      h('div.nextinfo', {}, h('div.small.rubric-text', {}, `Chapter ${ROMAN[nd.tier - 1]} · ${reg.name}`), h('div.nextname', {}, nd.name)),
      button('Scout', () => meta.show('dungeon', { id: nd.id }), 'seal small', app),
    ));
  } else {
    body.append(h('div.nextcard.done', {}, h('div.nextinfo', {}, h('div.nextname', {}, 'All eighteen chapters are written.'), h('div.small', {}, 'Return to any place to train and gather reagents.'))));
  }

  const centreOn = (y, smooth) => {
    const t = (y / MAP_H) * journey.offsetHeight - view.clientHeight * 0.45;
    if (smooth) view.scrollTo({ top: t, behavior: 'smooth' }); else view.scrollTop = t;
  };
  let raf = 0, timers = [], alive = true;
  const enter = () => {
    if (!reveal) { centreOn(here <= last ? PLACES[DUNGEONS[here].id].y : dark.y); return; }
    // ── the reveal: the pilgrim walks on, the fog parts, the ink spreads and the gold catches the light
    const tgt = PLACES[DUNGEONS[here].id];
    centreOn(atPt(from)[1]);
    const t0 = performance.now() + 500, walk = Math.max(1200, Math.min(2600, (to - from) * 40)), spread = 1700;
    const W = journey.offsetWidth, sc = W / MAP_W;
    const cx = (tgt.x / MAP_W) * 100, cy = ((tgt.y - 4) / MAP_H) * 100;
    let rang = false, inked = false;
    const tick = (now) => {
      if (!alive) return;
      const t = now - t0;
      if (t < 0) { raf = requestAnimationFrame(tick); return; }
      // walking
      const wt = Math.min(1, t / walk), e = wt < 0.5 ? 2 * wt * wt : 1 - Math.pow(-2 * wt + 2, 2) / 2;
      const k = from + (to - from) * e;
      pilAt(Math.round(k), wt < 1 ? -Math.abs(Math.sin(t / 110)) * 2.2 : 0);
      pil.classList.toggle('walking', wt < 1);
      if (wt < 1) { const y = atPt(Math.round(k))[1]; view.scrollTop += (((y / MAP_H) * journey.offsetHeight - view.clientHeight * 0.45) - view.scrollTop) * 0.08; }
      // the new place inks itself in as the pilgrim nears it
      const st = t - walk * 0.55;
      if (st > 0) {
        if (!inked) {
          inked = true;
          app.audio.sfx('reveal', { rarity: DUNGEONS[here].boss ? 4 : 3 });
          app.haptic(15);
          journey.append(h('div.jink', { style: pct(tgt.x, tgt.y - 4) }));
          for (let i = 0; i < 9; i++) {
            const a = (i / 9) * Math.PI * 2 + Math.random() * 0.5, r = 18 + Math.random() * 26;
            journey.append(h('span.jglint', { style: { ...pct(tgt.x + Math.cos(a) * r, tgt.y - 4 + Math.sin(a) * r * 0.8), animationDelay: (0.25 + i * 0.09).toFixed(2) + 's' } }));
          }
        }
        const s = Math.min(1, st / spread), r = (1 - Math.pow(1 - s, 3)) * 260 * sc, f = 30 + 50 * s;
        top.style.webkitMaskImage = top.style.maskImage = s >= 1 ? 'none' : `radial-gradient(circle at ${cx}% ${cy}%, #000 ${r.toFixed(1)}px, transparent ${(r + f).toFixed(1)}px)`;
        if (s >= 1 && wt >= 1) {
          if (!rang) { rang = true; app.audio.sfx('bell'); halo?.classList.remove('wait'); save.flags.mapSeen = n; app.persist(); base.remove(); }
          return;
        }
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
  };
  const leave = () => {
    alive = false; cancelAnimationFrame(raf); timers.forEach(clearTimeout);
    if (reveal && save.flags.mapSeen !== n) { save.flags.mapSeen = n; app.persist(); }
  };
  return { el: page, enter, leave };
}

function dominantElement(d) {
  const w = [0, 0, 0, 0, 0];
  for (const f of d.floors) for (const id of f) { const m = MONSTERS[id]; w[m.element] += m.hp * (m.boss ? 2 : 1); }
  return w.indexOf(Math.max(...w));
}

export function monsterSheet(meta, id) {
  const m = MONSTERS[id];
  sheet(meta.current.el, h('div.mon-sheet', {},
    h('div.mon-big', {}, monsterImg(id, 170, 'mon')),
    h('div.kicker', {}, `${elName(m.element)}${m.boss ? ' · Boss' : ''}`),
    h('h2.rubric', {}, m.name),
    m.title ? h('div.subtle', {}, m.title) : null,
    illum(m.lore, id.length % 2),
  ));
}

export function dungeonScreen(meta, { id }) {
  const app = meta.app, save = app.save;
  const d = DUNGEON_BY_ID[id];
  const reg = REGION_BY_ID[d.region];
  const { page, body, foot } = meta.page({ kicker: `Chapter ${ROMAN[d.tier - 1]} · ${reg.name}`, title: d.name, back: () => meta.show('map', {}, { back: true }), cls: 'dungeonpage' });
  // the miniature: the region's glass backdrop with the chapter's greatest foe
  const all = d.floors.flat();
  const star = all.find((m) => MONSTERS[m].final) || all.find((m) => MONSTERS[m].boss) || d.floors[d.floors.length - 1][0];
  const mini = h('div.miniature', {},
    lazyImg('scene' + reg.id + DPR, () => sceneCanvas(reg.id, Math.round(330 * DPR), Math.round(170 * DPR)), 'scene'),
    h('div.mini-mon', {}, monsterImg(star, 150, 'mon')),
  );
  body.append(mini);
  body.append(illum(d.intro, d.tier));
  // a tale already told can be heard again
  if (STORY[d.id] && taleSeen(save, d.id, 'before')) {
    const back = () => meta.show('dungeon', { id: d.id }, { back: true });
    const hear = () => meta.show('scene', { id: d.id, part: 'before', replay: true, onDone: save.cleared[d.id] && STORY[d.id].after ? () => meta.show('scene', { id: d.id, part: 'after', replay: true, onDone: back }) : back });
    body.append(button('Hear the Tale Again', hear, 'gilt small tale-again', app, 'page'));
  }
  // counsel
  const dom = dominantElement(d);
  const good = strongAgainst(dom);
  body.append(h('div.counsel', {},
    h('span.label', {}, 'Foes of'), shieldImg(dom, 22), h('b', {}, elName(dom)),
    h('span.label', {}, '· Bring'), ...good.map((e) => shieldImg(e, 22)), h('b', {}, good.map(elName).join(' or ')),
  ));
  // floors
  const fl = h('div.floors');
  d.floors.forEach((f, i) => {
    const row = h('div.floor', {}, h('div.floorno', {}, i === d.floors.length - 1 && f.some((m) => MONSTERS[m].boss) ? 'Lair' : `Floor ${ROMAN[i]}`));
    const mons = h('div.floormons');
    for (const mid of f) {
      save.seen[mid] = true;
      const m = MONSTERS[mid];
      const b = h('button.montile' + (m.boss ? '.boss' : ''), { type: 'button' }, monsterImg(mid, m.boss ? 76 : 58, 'mon'), h('span.monname', {}, shieldImg(m.element, 13, 'shield tiny'), m.name));
      b.addEventListener('click', () => { app.audio.sfx('page'); monsterSheet(meta, mid); });
      mons.append(b);
    }
    row.append(mons);
    fl.append(row);
  });
  app.persist();
  body.append(h('h3.section', {}, 'The Way Within'), fl);
  // rewards
  const first = !save.cleared[d.id];
  const R = d.rewards;
  const rw = h('div.rewards');
  rw.append(h('span.rew', {}, h('b.xp', {}, 'XP'), fmt(R.xp * (first ? 1 : 0.8))));
  const counts = {};
  if (first) { for (const s of R.shards || []) counts[s] = (counts[s] || 0) + 1; if (R.hearts) counts.heart = R.hearts; if (R.tomes) counts.tome = R.tomes; counts.sigil = R.sigils || 0; }
  else { for (const s of new Set(R.shards || [])) counts[s] = '?'; counts.sigil = 1; if (R.hearts) counts.heart = '?'; }
  for (const [k, n] of Object.entries(counts)) if (n) rw.append(h('span.rew', {}, itemImg(k, 22), n === '?' ? 'chance' : '×' + n));
  if (first && R.recruit) rw.append(h('span.rew.recruit', {}, 'A companion awaits'));
  body.append(h('h3.section', {}, first ? 'Rewards of the First Telling' : 'Rewards of Retelling'), rw);
  if (save.cleared[d.id]) body.append(h('div.small.center.subtle', {}, `Cleared ${save.cleared[d.id]}×`));
  foot.append(button('March', () => { meta.lastPartyDungeon = d.id; meta.show('party', { dungeon: d.id }); }, 'seal', app, 'bell'));
  return { el: page };
}
