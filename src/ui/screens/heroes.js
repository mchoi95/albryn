// The roll of heroes, each hero's leaf, Tomes of Deeds and the rite of Exaltation.
import { h, button, portraitImg, shieldImg, stars, illum, itemImg, toast, elName, fmt, idle } from '../kit.js';
import { DPR, ruleSVG } from '../art.js';
import { HEROES, HERO_BY_ID, heroStats, xpToNext, evoCost, BASE_MAX_LV, EVO_MAX_LV, ITEMS } from '../../data/heroes.js';
import { ELEMENTS } from '../../data/elements.js';
import { canEvolve, evolve, readTome, tomeXp, maxLevel } from '../../core/progression.js';
import { portrait } from '../../render/portraits.js';
import { shatterReveal } from '../fx.js';

export function shortName(hd) { return hd.name.replace(/^(Sir|Brother|Sister|Dame|Mother|Father|Old|Lady|Lord|Saint) /, '').split(/[ ,]/)[0]; }
const ROLE = { balanced: 'Knight', striker: 'Striker', guardian: 'Guardian', healer: 'Healer', mystic: 'Mystic' };

export function heroesScreen(meta, params = {}) {
  if (params.id) return heroDetail(meta, params);
  const app = meta.app, save = app.save;
  const { page, body } = meta.page({ kicker: 'The Roll of Heroes', title: 'Heroes of the Concord', nav: true, right: meta.purse(), cls: 'heroespage' });
  const owned = Object.keys(save.heroes).length;
  body.append(h('div.small.center.subtle', {}, `${owned} of ${HEROES.length} have answered the call`));
  for (const E of ELEMENTS) {
    const list = HEROES.filter((x) => x.element === E.id);
    body.append(h('h3.section.el-head', {}, shieldImg(E.id, 18, 'shield tiny'), `Of the ${E.name}`));
    const grid = h('div.hgrid');
    for (const hd of list) {
      const e = save.heroes[hd.id];
      const t = h('button.htile' + (e ? '' : '.unmet') + '.el-' + E.key, { type: 'button' },
        portraitImg(hd.id, e?.evolved, 100, 'portrait'),
        h('span.hname', {}, e ? shortName(hd) : 'Unmet'),
        e ? h('span.hlv', {}, (e.evolved ? '✦ ' : '') + 'Lv ' + e.lv) : h('span.hlv', {}, hd.summon ? 'Answers the Chapel' : 'Met on the road'),
        e ? stars(hd.rarity) : null,
      );
      t.addEventListener('click', () => {
        if (!e) { app.audio.sfx('error'); toast(page, hd.summon ? 'This hero may answer a summons at the Chapel.' : 'You will meet this hero on your journey.'); return; }
        meta.show('heroes', { id: hd.id });
      });
      grid.append(t);
    }
    body.append(grid);
  }
  return { el: page };
}

function skillBox(kind, sk, extra) {
  return h('div.skill.' + kind, {},
    h('div.skhead', {}, h('span.skkind', {}, kind === 'leader' ? 'Leader’s Banner' : 'Power'), h('span.skname', {}, sk.name), extra ? h('span.skcd', {}, extra) : null),
    h('div.skdesc', {}, sk.desc));
}

function heroDetail(meta, { id, preview }) {
  const app = meta.app, save = app.save;
  const hd = HERO_BY_ID[id];
  const e = save.heroes[id];
  const E = ELEMENTS[hd.element];
  const showEvo = preview === undefined ? e.evolved : preview;
  const { page, body, foot } = meta.page({ kicker: hd.title, title: showEvo ? hd.evoName : hd.name, back: () => meta.show('heroes', {}, { back: true }), cls: 'herodetail el-' + E.key });
  const niche = h('div.niche', {}, portraitImg(id, showEvo, 190, 'portrait big'));
  const toggle = h('div.formtoggle', {},
    h('button.pill' + (!showEvo ? '.on' : ''), { type: 'button', onclick: () => { if (showEvo) { app.audio.sfx('click'); meta.show('heroes', { id, preview: false }, { instant: true }); } } }, 'Base'),
    h('button.pill' + (showEvo ? '.on' : ''), { type: 'button', onclick: () => { if (!showEvo) { app.audio.sfx('click'); meta.show('heroes', { id, preview: true }, { instant: true }); } } }, 'Exalted'),
  );
  body.append(niche, toggle);
  if (showEvo && !e.evolved) body.append(h('div.small.center.subtle', {}, 'A vision of what may be — not yet Exalted.'));
  body.append(h('div.idline', {}, shieldImg(hd.element, 22), h('span', {}, `${E.name} · ${ROLE[hd.role]}`), stars(hd.rarity)));
  body.append(h('div.motto', {}, '“' + hd.motto + '”'));
  // level & stats
  const max = maxLevel(e);
  const need = xpToNext(e.lv);
  const st = heroStats(hd, showEvo === e.evolved ? e.lv : 1, showEvo);
  const stMax = heroStats(hd, showEvo ? EVO_MAX_LV : BASE_MAX_LV, showEvo);
  body.append(h('div.levelbox', {},
    h('div.lvline', {}, h('b', {}, `Level ${showEvo === e.evolved ? e.lv : 1}`), h('span.subtle', {}, ` of ${showEvo ? EVO_MAX_LV : BASE_MAX_LV}`), e.skillLv ? h('span.skilllv', {}, `Power +${e.skillLv}`) : null),
    showEvo === e.evolved ? h('div.xpbar', {}, h('i', { style: { width: (e.lv >= max ? 100 : (e.xp / need) * 100) + '%' } })) : null,
    showEvo === e.evolved ? h('div.small.subtle', {}, e.lv >= max ? (e.evolved ? 'At the height of glory.' : 'Ready to be Exalted.') : `${fmt(e.xp)} / ${fmt(need)} toward the next level`) : null,
  ));
  const tbl = h('table.stats', {}, h('tr', {}, h('th', {}, ''), h('th', {}, 'Now'), h('th', {}, 'At height')));
  for (const [k, n] of [['hp', 'Health'], ['atk', 'Attack'], ['rcv', 'Recovery']]) tbl.append(h('tr', {}, h('td', {}, n), h('td', {}, fmt(st[k])), h('td.subtle', {}, fmt(stMax[k]))));
  body.append(tbl);
  const A = showEvo ? hd.evoActive : hd.active;
  const cd = Math.max(2, A.cd - (e.skillLv || 0));
  body.append(skillBox('leader', showEvo ? hd.evoLeader : hd.leader), skillBox('active', A, `${cd} turns`));
  body.append(h('div.headrule', { html: ruleSVG() }), illum(hd.lore, hd.rarity));
  if (showEvo) body.append(h('p.evolore', {}, hd.evoLore));
  // actions
  const tomes = save.items.tome || 0;
  const tomeBtn = button(h('span', {}, itemImg('tome', 22), h('span', {}, ` Tome (${tomes})`)), () => {
    const r = readTome(save, id);
    if (!r) return;
    app.persist();
    if (r.levels > 0) { app.audio.sfx('levelup'); toast(page, `${shortName(hd)} rises to level ${r.to}!`); }
    else app.audio.sfx('coin');
    setTimeout(() => meta.show('heroes', { id }, { instant: true }), r.levels > 0 ? 700 : 150);
  }, 'gilt small', app, null);
  if (!tomes || e.lv >= max) tomeBtn.disabled = true;
  const cost = evoCost(hd);
  const costEl = h('span.cost', {}, ...Object.entries(cost).map(([k, n]) => h('span.c' + ((save.items[k] || 0) >= n ? '.ok' : '.no'), {}, itemImg(k, 18), `${save.items[k] || 0}/${n}`)));
  const evoBtn = button(h('span', {}, h('span', {}, 'Exalt '), costEl), () => ceremony(meta, id), 'seal small', app, null);
  if (e.evolved) evoBtn.disabled = true;
  else if (!canEvolve(save, id)) { evoBtn.disabled = true; }
  if (!e.evolved && e.lv < BASE_MAX_LV) body.append(h('p.small.subtle.center', {}, `Exaltation needs level ${BASE_MAX_LV}, ${cost[Object.keys(cost)[0]]} ${ITEMS[Object.keys(cost)[0]].name}s and a Wellspring Heart.`));
  foot.append(tomeBtn);
  if (!e.evolved) foot.append(evoBtn);
  return { el: page };
}

async function ceremony(meta, id) {
  const app = meta.app, save = app.save;
  const hd = HERO_BY_ID[id];
  const E = ELEMENTS[hd.element];
  if (!evolve(save, id)) { app.audio.sfx('error'); return; }
  app.persist();
  const over = h('div.ceremony');
  meta.current.el.append(over);
  const W = over.clientWidth || 360, H = over.clientHeight || 600;
  const px = Math.round(Math.min(W * 0.8, 300) * DPR);
  const from = portrait(hd, false, px), to = portrait(hd, true, px);
  app.audio.duck(0.4, 3);
  await idle();
  const cap = h('div.cer-text', {}, h('div.kicker.fraktur', {}, 'Exaltation'), h('div.cer-name', {}, hd.evoName));
  await shatterReveal(over, {
    from, to, w: W, h: H, color: E.glass.glow, seed: id.length,
    crackTime: 1.4,
    onCrack: () => { app.audio.sfx('evolve'); app.haptic(30); },
    onShatter: () => { app.haptic(60); },
    onReveal: () => { over.append(cap); requestAnimationFrame(() => cap.classList.add('on')); },
  });
  over.append(h('div.cer-tap.small', {}, 'Tap to continue'));
  over.addEventListener('click', () => meta.show('heroes', { id }, { instant: true }), { once: true });
}
