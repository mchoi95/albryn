// The world map (a mappa mundi on vellum) and dungeon scouting.
import { h, button, icon, illum, lazyImg, monsterImg, shieldImg, roundelImg, itemImg, sheet, elName, fmt } from '../kit.js';
import { DPR, ruleSVG } from '../art.js';
import { mapCanvas } from '../mapart.js';
import { REGIONS, DUNGEONS, DUNGEON_BY_ID, REGION_BY_ID } from '../../data/dungeons.js';
import { MONSTERS } from '../../data/monsters.js';
import { ITEMS } from '../../data/heroes.js';
import { ELEMENTS, strongAgainst } from '../../data/elements.js';
import { isUnlocked } from '../../core/progression.js';
import { sceneCanvas } from '../../render/scenes.js';

const MW = 360, MH = 470;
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

function regionState(save, r) {
  const ds = DUNGEONS.filter((d) => d.region === r.id);
  const open = ds.some((d) => isUnlocked(save, d));
  const done = ds.every((d) => save.cleared[d.id]);
  const current = open && !done;
  return { ds, open, done, current };
}

export function mapScreen(meta) {
  const app = meta.app, save = app.save;
  const { page, body, foot } = meta.page({ kicker: 'Mappa Albrynis', title: 'The Realm of Albryn', nav: true, right: meta.purse(), cls: 'mappage' });
  const wrap = h('div.mapwrap');
  wrap.append(lazyImg('map' + DPR, () => mapCanvas(MW, MH, DPR), 'mapimg'));
  for (const r of REGIONS) {
    const st = regionState(save, r);
    const b = h('button.region' + (st.open ? '' : '.locked') + (st.done ? '.done' : '') + (st.current ? '.current' : ''), {
      type: 'button', style: { left: (r.map.x * 100) + '%', top: (r.map.y * 100) + '%' },
      'aria-label': r.name,
    }, roundelImg(r.element, 44, 'roundel', !st.open), h('span.rlabel', {}, r.name.replace(/^The /, '').replace(/ of .*/, '')));
    if (st.done) b.append(h('span.rcheck', {}, icon('check', '#fff6d0')));
    if (!st.open) b.append(h('span.rlock', {}, icon('lock')));
    b.addEventListener('click', () => {
      if (!st.open) { app.audio.sfx('error'); app.haptic(20); return; }
      app.audio.sfx('click');
      openRegion(meta, r);
    });
    wrap.append(b);
  }
  body.append(wrap);
  const nd = nextDungeon(save);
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
  body.append(purseRow(save));
  return { el: page };
}

function openRegion(meta, r) {
  const app = meta.app, save = app.save;
  const list = h('div.dlist');
  const content = h('div.region-sheet', {},
    h('div.sheet-head', {}, roundelImg(r.element, 54), h('div', {}, h('div.kicker', {}, r.element == null ? 'The Deep' : `The ${elName(r.element)} Wellspring`), h('h2.rubric', {}, r.name))),
    h('p.blurb', {}, r.blurb),
    h('div.headrule', { html: ruleSVG() }),
    list,
  );
  let sh;
  for (const d of DUNGEONS.filter((x) => x.region === r.id)) {
    const open = isUnlocked(save, d), done = save.cleared[d.id];
    const row = h('button.drow' + (open ? '' : '.locked') + (done ? '.done' : ''), { type: 'button' },
      h('span.tierseal', {}, ROMAN[d.tier - 1]),
      h('span.dname', {}, d.name, d.boss ? h('span.bosstag', {}, d.final ? 'Final' : 'Boss') : null),
      h('span.dstate', {}, done ? icon('check', '#2f6a2a') : open ? icon('back', '#a8231a') : icon('lock')),
    );
    row.addEventListener('click', () => {
      if (!open) { app.audio.sfx('error'); return; }
      app.audio.sfx('click');
      sh.close();
      meta.show('dungeon', { id: d.id });
    });
    list.append(row);
  }
  sh = sheet(meta.current.el, content);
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
