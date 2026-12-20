// The Codex (Wellsprings, Places, Bestiary) and the Settings leaf.
import { h, button, lazyImg, monsterImg, shieldImg, roundelImg, illum, sheet, icon, elName, toast } from '../kit.js';
import { DPR, ruleSVG, roundelCanvas, INK, VERMILION } from '../art.js';
import { ELEMENTS } from '../../data/elements.js';
import { REGIONS, DUNGEONS } from '../../data/dungeons.js';
import { MONSTERS } from '../../data/monsters.js';
import { isUnlocked } from '../../core/progression.js';
import { ELEMENT_LORE, WHEEL_TEXT, CREDITS } from '../lore.js';
import { monsterSheet, ROMAN } from './map.js';
import { makeCanvas } from '../../render/util.js';

function wheelCanvas(px) {
  const W = px, H = px * 0.7;
  const c = makeCanvas(W, H), x = c.getContext('2d');
  const s = W / 300; x.scale(s, s);
  const R = 34;
  const pos = { 0: [95, 44], 2: [160, 160], 1: [30, 160], 3: [250, 44], 4: [250, 160] };
  const arrow = (a, b, bend = 0) => {
    const [x0, y0] = pos[a], [x1, y1] = pos[b];
    const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
    const ux = dx / d, uy = dy / d;
    const sx = x0 + ux * (R + 4), sy = y0 + uy * (R + 4), ex = x1 - ux * (R + 8), ey = y1 - uy * (R + 8);
    const mx = (sx + ex) / 2 - uy * bend, my = (sy + ey) / 2 + ux * bend;
    x.strokeStyle = VERMILION; x.lineWidth = 3; x.lineCap = 'round';
    x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(mx, my, ex, ey); x.stroke();
    const ang = Math.atan2(ey - my, ex - mx);
    x.fillStyle = VERMILION;
    x.beginPath(); x.moveTo(ex + Math.cos(ang) * 8, ey + Math.sin(ang) * 8); x.lineTo(ex + Math.cos(ang + 2.4) * 9, ey + Math.sin(ang + 2.4) * 9); x.lineTo(ex + Math.cos(ang - 2.4) * 9, ey + Math.sin(ang - 2.4) * 9); x.closePath(); x.fill();
  };
  arrow(0, 2, -14); arrow(2, 1, -14); arrow(1, 0, -14);
  arrow(3, 4, 14); arrow(4, 3, 14);
  for (const [e, [px0, py0]] of Object.entries(pos)) {
    const rc = roundelCanvas(+e, Math.round(R * 2 * s));
    x.drawImage(rc, px0 - R, py0 - R, R * 2, R * 2);
    x.fillStyle = INK; x.font = '700 13px Cinzel, serif'; x.textAlign = 'center';
    x.fillText(ELEMENTS[e].name, px0, py0 + R + 14);
  }
  return c;
}

export function codexScreen(meta, params = {}) {
  const app = meta.app, save = app.save;
  const tab = params.tab || 'springs';
  const { page, body } = meta.page({ kicker: 'The Codex of Albryn', title: tab === 'springs' ? 'The Five Wellsprings' : tab === 'places' ? 'Places of the Realm' : 'The Bestiary', nav: true, right: meta.purse(), cls: 'codexpage' });
  const tabs = h('div.tabs', {}, ...[['springs', 'Wellsprings'], ['places', 'Places'], ['beasts', 'Bestiary']].map(([k, n]) =>
    h('button.pill' + (k === tab ? '.on' : ''), { type: 'button', onclick: () => { if (k !== tab) { app.audio.sfx('click'); meta.show('codex', { tab: k }, { instant: false }); } } }, n)));
  body.append(tabs);
  if (tab === 'springs') {
    body.append(h('div.wheel', {}, lazyImg('wheel' + DPR, () => wheelCanvas(Math.round(300 * DPR)), 'wheelimg')), h('p.wheeltext', {}, WHEEL_TEXT));
    ELEMENTS.forEach((E, i) => {
      const L = ELEMENT_LORE[i];
      body.append(h('div.headrule', { html: ruleSVG() }));
      body.append(h('div.el-entry.el-' + E.key, {},
        h('div.el-top', {}, shieldImg(E.id, 64, 'shield big'), h('div', {}, h('h2.rubric', {}, E.name), h('div.tincture', {}, `${E.tincture} · ${E.virtue} and ${E.vice}`), h('div.motto', {}, '“' + E.motto + '”'))),
        h('table.facts', {}, h('tr', {}, h('td', {}, 'Saint'), h('td', {}, E.saint)), h('tr', {}, h('td', {}, 'Seat'), h('td', {}, E.seat)),
          h('tr', {}, h('td', {}, 'Strikes'), h('td', {}, i < 3 ? `${L.strong} for double; ${L.weak} for half` : `${L.strong} for double, and is struck double in turn`))),
        illum(L.history, i),
        h('p.creatures', {}, h('b', {}, 'Creatures: '), L.creatures),
      ));
    });
  } else if (tab === 'places') {
    for (const r of REGIONS) {
      const open = DUNGEONS.some((d) => d.region === r.id && isUnlocked(save, d));
      const entry = h('div.place' + (open ? '' : '.locked'), {},
        h('div.el-top', {}, roundelImg(r.element, 52, 'roundel', !open), h('div', {}, h('h2.rubric', {}, open ? r.name : 'Unwritten'), h('div.tincture', {}, r.element == null ? 'Beneath all five' : `${elName(r.element)} Wellspring`))),
        open ? h('p', {}, r.blurb) : h('p.subtle', {}, 'The scribe has not yet travelled here.'),
      );
      const ul = h('ul.places');
      for (const d of DUNGEONS.filter((x) => x.region === r.id)) {
        const un = isUnlocked(save, d);
        ul.append(h('li' + (save.cleared[d.id] ? '.done' : ''), {}, h('span.tierseal.small', {}, ROMAN[d.tier - 1]), un ? d.name : '· · ·', save.cleared[d.id] ? icon('check', '#2f6a2a') : null));
      }
      if (open) entry.append(ul);
      body.append(entry, h('div.headrule', { html: ruleSVG() }));
    }
  } else {
    const ids = Object.keys(MONSTERS);
    const seen = ids.filter((id) => save.seen[id]).length;
    body.append(h('div.small.center.subtle', {}, `${seen} of ${ids.length} creatures recorded`));
    const grid = h('div.bgrid');
    for (const id of ids) {
      const m = MONSTERS[id];
      const s = !!save.seen[id];
      const t = h('button.btile' + (s ? '' : '.unseen') + (m.boss ? '.boss' : ''), { type: 'button' },
        s ? monsterImg(id, 64, 'mon') : h('span.q', {}, '?'), h('span.monname', {}, s ? m.name : 'Unrecorded'));
      t.addEventListener('click', () => { if (!s) { app.audio.sfx('error'); return; } app.audio.sfx('page'); monsterSheet(meta, id); });
      grid.append(t);
    }
    body.append(grid);
  }
  return { el: page };
}

export function settingsScreen(meta, params = {}) {
  const app = meta.app, save = app.save;
  const from = params.from && params.from !== 'settings' ? params.from : 'map';
  const { page, body } = meta.page({ kicker: 'Of the Scriptorium', title: 'Settings', back: () => meta.show(from === 'title' ? 'title' : from, {}, { back: true }), cls: 'settingspage' });
  const slider = (label, key) => {
    const inp = h('input.range', { type: 'range', min: 0, max: 100, value: Math.round(save.settings[key] * 100) });
    const val = h('span.val', {}, inp.value);
    inp.addEventListener('input', () => { save.settings[key] = inp.value / 100; val.textContent = inp.value; app.applyVolumes(); });
    inp.addEventListener('change', () => { app.persist(); if (key === 'sfx') app.audio.sfx('match', { combo: 3, kind: 0 }); });
    return h('label.setting', {}, h('span.slabel', {}, label), inp, val);
  };
  const hap = h('button.toggle' + (save.settings.haptics ? '.on' : ''), { type: 'button' }, h('i'));
  hap.addEventListener('click', () => { save.settings.haptics = !save.settings.haptics; hap.classList.toggle('on', save.settings.haptics); app.persist(); app.audio.sfx('click'); app.haptic(20); });
  body.append(
    h('h3.section', {}, 'Sound'), slider('Music', 'music'), slider('Effects', 'sfx'),
    h('div.setting', {}, h('span.slabel', {}, 'Vibration'), hap),
    h('div.headrule', { html: ruleSVG() }),
    h('h3.section', {}, 'The Chronicle'),
    h('div.small.subtle', {}, `Battles fought: ${save.stats.battles} · Won: ${save.stats.wins} · Greatest combo: ${save.stats.bestCombo}`),
    h('div.btnstack', {},
      button('Read the Prologue Again', () => meta.show('prologue', { i: 0 }), 'gilt small', app),
      button('Begin a New Chronicle', () => confirmReset(meta), 'gilt small danger', app),
    ),
    h('div.headrule', { html: ruleSVG() }),
    h('div.credits', {}, ...CREDITS.map(([a, b]) => h('div', {}, h('b', {}, a), h('span', {}, b)))),
  );
  return { el: page };
}

function confirmReset(meta) {
  const app = meta.app;
  let sh;
  sh = sheet(meta.current.el, h('div.confirm', {},
    h('h2.rubric', {}, 'Scrape the Vellum?'),
    h('p', {}, 'Every hero, every chapter and every sigil will be forgotten, and the Chronicle will begin again from the first word. This cannot be undone.'),
    h('div.btnrow', {},
      button('Keep It', () => sh.close(), 'gilt small', app),
      button('Begin Anew', () => { sh.close(); app.resetSave(); meta.show('title'); }, 'seal small', app),
    ),
  ));
}
