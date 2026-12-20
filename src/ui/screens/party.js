// The muster: five places in the company, the first beneath the leader's banner.
import { h, button, bustImg, shieldImg, stars, icon, toast, elName, fmt } from '../kit.js';
import { ruleSVG } from '../art.js';
import { HERO_BY_ID, HEROES } from '../../data/heroes.js';
import { ELEMENTS, elementMult } from '../../data/elements.js';
import { DUNGEON_BY_ID, DUNGEONS } from '../../data/dungeons.js';
import { Battle } from '../../core/combat.js';
import { partyEntries, isUnlocked } from '../../core/progression.js';
import { suggestParty, enemyProfile } from '../../core/autoparty.js';
import { makeRng } from '../../core/rng.js';
import { nextDungeon, ROMAN } from './map.js';

function verdict(x) {
  if (x >= 1.45) return ['Greatly favoured', 'good'];
  if (x >= 1.12) return ['Favoured', 'good'];
  if (x >= 0.92) return ['Evenly matched', 'even'];
  if (x >= 0.72) return ['Ill-matched', 'bad'];
  return ['Gravely ill-matched', 'bad'];
}

export function analyse(save, ids, dungeon) {
  const party = partyEntries(save, ids);
  if (!party.length) return null;
  const b = new Battle({ party, dungeon, rng: makeRng(1) });
  const prof = enemyProfile(dungeon);
  const ctx = { combos: 4, colors: 3, byKind: [1, 1, 1, 1, 1, 1, 0], hpPct: 1 };
  const atkBy = [0, 0, 0, 0, 0];
  let tot = 0, eff = 0;
  for (const hr of b.heroes) {
    const a = hr.atk * b.leaderAtk(hr, ctx);
    atkBy[hr.element] += a;
    let m = 0; for (let d = 0; d < 5; d++) m += prof[d] * elementMult(hr.element, d);
    tot += a; eff += a * m;
  }
  return { hp: b.maxHp, rcv: b.totalRcv, atkBy, adv: tot ? eff / tot : 1, prof, leader: b.leader, battle: b };
}

export function partyScreen(meta, params = {}) {
  const app = meta.app, save = app.save;
  const did = params.dungeon || meta.lastPartyDungeon || nextDungeon(save)?.id || DUNGEONS[0].id;
  const dungeon = DUNGEON_BY_ID[did];
  const fromDungeon = !!params.dungeon;
  let ids = save.party.filter((id) => save.heroes[id]).slice(0, 5);
  let sel = ids.length < 5 ? ids.length : 0;

  const { page, body, foot } = meta.page({
    kicker: fromDungeon ? `Chapter ${ROMAN[dungeon.tier - 1]} · ${dungeon.name}` : 'The Muster',
    title: 'The Company', nav: !fromDungeon, cls: 'partypage',
    back: fromDungeon ? () => meta.show('dungeon', { id: dungeon.id }, { back: true }) : null,
    right: fromDungeon ? null : meta.purse(),
  });

  const banner = h('div.leader-banner');
  const slots = h('div.slots');
  const summary = h('div.summary');
  const roster = h('div.roster');
  const counselBtn = button('Counsel of the Abbey', () => {
    ids = suggestParty(save, dungeon).slice(0, 5);
    sel = ids.length < 5 ? ids.length : 0;
    app.audio.sfx('coin');
    toast(page, 'Brother Anselm has chosen a company.');
    commit();
  }, 'gilt small', app, null);

  const commit = () => { save.party = ids.slice(); app.persist(); render(); };

  function render() {
    // leader banner
    const lead = ids[0] ? HERO_BY_ID[ids[0]] : null;
    banner.innerHTML = '';
    if (lead) {
      const ev = save.heroes[lead.id].evolved;
      const L = ev ? lead.evoLeader : lead.leader;
      banner.className = 'leader-banner el-' + ELEMENTS[lead.element].key;
      banner.append(h('div.lb-kicker', {}, 'Leader’s Banner'), h('div.lb-name', {}, L.name), h('div.lb-desc', {}, L.desc));
    }
    // slots
    slots.innerHTML = '';
    for (let i = 0; i < 5; i++) {
      const id = ids[i];
      const s = h('button.slot' + (i === 0 ? '.lead' : '') + (i === sel ? '.sel' : '') + (id ? '.el-' + ELEMENTS[HERO_BY_ID[id].element].key : '.empty'), { type: 'button' });
      if (id) {
        const e = save.heroes[id];
        s.append(bustImg(id, e.evolved, i === 0 ? 74 : 58), h('span.lv', {}, 'Lv ' + e.lv));
      } else s.append(h('span.plus', {}, '+'));
      if (i === 0) s.append(h('span.leadtag', {}, 'Leader'));
      s.addEventListener('click', () => {
        app.audio.sfx('click');
        if (sel === i && id) {
          // tap a chosen place twice to dismiss that hero
          if (ids.length > 1) { ids.splice(i, 1); sel = Math.min(ids.length, 4); app.audio.sfx('page'); commit(); return; }
        }
        sel = Math.min(i, ids.length);
        render();
      });
      slots.append(s);
    }
    // summary
    summary.innerHTML = '';
    const A = analyse(save, ids, dungeon);
    if (A) {
      const maxA = Math.max(1, ...A.atkBy);
      const bars = h('div.atkbars');
      A.atkBy.forEach((v, e) => {
        bars.append(h('div.atkbar.el-' + ELEMENTS[e].key, {}, shieldImg(e, 16, 'shield tiny'), h('div.bar', {}, h('i', { style: { width: (v / maxA) * 100 + '%' } })), h('span.val', {}, v ? fmt(v) : '—')));
      });
      const [vt, vc] = verdict(A.adv);
      const foes = h('div.foes', {}, h('span.label', {}, 'Foes:'), ...A.prof.map((p, e) => (p > 0.08 ? shieldImg(e, 16, 'shield tiny') : null)));
      summary.append(
        h('div.vitals', {}, h('div', {}, h('span.label', {}, 'Health'), h('b', {}, fmt(A.hp))), h('div', {}, h('span.label', {}, 'Recovery'), h('b', {}, fmt(A.rcv))), h('div.verdict.' + vc, {}, h('span.label', {}, 'Against these foes'), h('b', {}, `${vt} ×${A.adv.toFixed(2)}`))),
        h('div.small.subtle', {}, 'Strength per element on a fair turn of four combos, with the Leader’s Banner:'),
        bars, foes,
      );
    }
    // roster
    roster.innerHTML = '';
    const owned = HEROES.filter((x) => save.heroes[x.id]).sort((a, b) => a.element - b.element || b.rarity - a.rarity);
    for (const hd of owned) {
      const e = save.heroes[hd.id];
      const inParty = ids.indexOf(hd.id);
      const t = h('button.rtile.el-' + ELEMENTS[hd.element].key + (inParty >= 0 ? '.inparty' : ''), { type: 'button' },
        bustImg(hd.id, e.evolved, 56), h('span.lv', {}, e.lv), inParty >= 0 ? h('span.pos', {}, inParty === 0 ? '★' : String(inParty + 1)) : null);
      t.addEventListener('click', () => {
        app.audio.sfx('swap', { n: 1 });
        app.haptic(6);
        const at = ids.indexOf(hd.id);
        if (at >= 0) {
          if (sel < ids.length && sel !== at) { [ids[at], ids[sel]] = [ids[sel], ids[at]]; }
          else if (sel === at && ids.length > 1) { ids.splice(at, 1); }
          else if (sel >= ids.length) { ids.splice(at, 1); ids.push(hd.id); }
        } else if (sel < ids.length) ids[sel] = hd.id;
        else if (ids.length < 5) ids.push(hd.id);
        else ids[sel = 4] = hd.id;
        sel = ids.length < 5 ? ids.length : Math.min(sel + 1, 4);
        commit();
      });
      roster.append(t);
    }
  }
  render();
  body.append(banner, slots, h('div.slot-hint.small.subtle', {}, 'Tap a place, then a hero. Tap a chosen place twice to dismiss.'), summary,
    h('div.counsel-row', {}, counselBtn), h('div.headrule', { html: ruleSVG() }), h('h3.section', {}, 'Heroes at Your Call'), roster);
  const unlocked = isUnlocked(save, dungeon);
  foot.append(button(fromDungeon || unlocked ? `Enter ${dungeon.name.replace(/^The /, '')}` : 'Choose a Chapter', () => {
    if (!isUnlocked(save, dungeon)) { meta.show('map'); return; }
    if (!ids.length) { app.audio.sfx('error'); return; }
    save.party = ids.slice(); app.persist();
    app.audio.sfx('bell');
    app.startBattle(dungeon.id, ids.slice());
  }, 'seal', app, null));
  return { el: page };
}
