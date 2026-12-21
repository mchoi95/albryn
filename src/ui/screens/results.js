// After the battle: the illuminated Explicit of a won chapter, or the somber leaf of a defeat.
import { h, button, bustImg, portraitImg, itemImg, illum, stars, shieldImg, elName, fmt } from '../kit.js';
import { ruleSVG } from '../art.js';
import { HERO_BY_ID, ITEMS } from '../../data/heroes.js';
import { MONSTERS } from '../../data/monsters.js';
import { strongAgainst } from '../../data/elements.js';
import { EPILOGUE, CREDITS } from '../lore.js';
import { shortName } from './heroes.js';
import { motes } from '../fx.js';
import { monsterImg } from '../kit.js';
import { STORY } from '../../data/story.js';

const TIPS = [
  'Every match adds to the combo, and every combo multiplies all your blows. Six small matches beat one great one.',
  'Five or more runes in one match strike every foe at once.',
  'A whole row of one element strengthens that element for the turn.',
  'Watch the foe’s countdown: Grace runes saved for the turn before a heavy blow can turn a defeat.',
  'Powers bypass wards. Save one for the turn a foe raises its shield.',
  'A Tome of Deeds read before a hard chapter is worth three battles of grinding.',
];

export function resultsScreen(meta, { dungeon, result, rewards, told }) {
  const app = meta.app, save = app.save;
  const win = !!result?.win;
  if (win) app.audio.music('victory', { fade: 0.3 }); else app.audio.music('defeat', { fade: 0.6 });
  const final = win && dungeon.final;
  const { page, body, foot } = meta.page({ kicker: win ? 'Explicit capitulum' : result?.retreat ? 'The company withdraws' : 'The chronicle falters', title: win ? 'Victoria' : result?.retreat ? 'Retreat' : 'Fallen', cls: 'results ' + (win ? 'won' : 'lost') });
  const st = result?.stats || {};
  for (const [fi, f] of dungeon.floors.entries()) if (win || fi <= (st.floor ?? 0)) for (const id of f) save.seen[id] = true;
  app.persist();
  body.append(h('div.res-dname', {}, dungeon.name));
  body.append(h('div.res-stats', {},
    h('div', {}, h('span.label', {}, 'Turns'), h('b', {}, st.turns ?? '—')),
    h('div', {}, h('span.label', {}, 'Greatest combo'), h('b', {}, st.maxCombo ?? '—')),
    h('div', {}, h('span.label', {}, 'Damage dealt'), h('b', {}, st.dmgDealt ? fmt(st.dmgDealt) : '—')),
  ));
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  if (win && rewards) {
    body.append(h('div.headrule', { html: ruleSVG() }));
    body.append(h('div.res-xp', {}, h('b.xp', {}, `+${fmt(rewards.xp)} XP`), h('span', {}, rewards.first ? ' to each companion' : ' to each companion · a retelling')));
    if (rewards.levelUps.length) {
      const lu = h('div.levelups');
      rewards.levelUps.forEach((l, i) => {
        const e = save.heroes[l.id];
        const row = h('div.lu.pop', { style: { animationDelay: 0.4 + i * 0.25 + 's' } }, bustImg(l.id, e?.evolved, 46), h('span', {}, shortName(HERO_BY_ID[l.id])), h('b', {}, `Lv ${l.from} → ${l.to}`));
        lu.append(row);
        later(400 + i * 250, () => app.audio.sfx('levelup'));
      });
      body.append(lu);
    }
    const it = Object.entries(rewards.items || {});
    if (it.length) {
      const g = h('div.gains');
      it.forEach(([k, n], i) => {
        g.append(h('div.gain.pop', { style: { animationDelay: 0.6 + i * 0.15 + 's' } }, itemImg(k, 34), h('span', {}, ITEMS[k].name), h('b', {}, '×' + n)));
        later(600 + i * 150, () => app.audio.sfx('coin'));
      });
      body.append(h('h3.section', {}, 'Spoils'), g);
    }
    if (rewards.recruit) {
      const hd = HERO_BY_ID[rewards.recruit];
      body.append(h('div.recruit.pop', { style: { animationDelay: '1.2s' } },
        h('div.kicker.fraktur', {}, 'A companion joins'),
        portraitImg(hd.id, false, 140, 'portrait'),
        h('div.cer-name.dark', {}, hd.name), h('div.subtle', {}, hd.title), stars(hd.rarity),
        h('div.motto', {}, '“' + hd.motto + '”'),
      ));
      later(1200, () => app.audio.sfx('reveal', { rarity: hd.rarity }));
    }
    if (dungeon.outro && !told) body.append(h('div.headrule', { html: ruleSVG() }), illum(dungeon.outro, dungeon.tier + 1));
  } else {
    // counsel for the next attempt
    const els = dungeon.floors.flat().map((m) => MONSTERS[m].element);
    const cnt = [0, 0, 0, 0, 0]; els.forEach((e) => cnt[e]++);
    const dom = cnt.indexOf(Math.max(...cnt));
    body.append(h('div.headrule', { html: ruleSVG() }));
    // the foe's last word over a fallen company
    const taunt = !result?.retreat && STORY[dungeon.id]?.defeat;
    if (taunt) {
      const m = MONSTERS[taunt.who];
      body.append(h('div.taunt', {}, monsterImg(taunt.who, 64, 'mon'), h('div', {}, h('q', {}, taunt.text), h('span.tname', {}, '— ' + m.name))));
    }
    body.append(illum(result?.retreat ? 'The company falls back to the road to bind its wounds. No shame is written of it: the wise captain chooses the hour of battle.' : 'The company is driven from the field, but Brother Anselm does not write the word “ended.” He dips his quill, and waits for you to try again.', 2));
    body.append(h('div.counsel', {}, h('span.label', {}, 'Counsel:'), h('span', {}, `These foes are mostly ${elName(dom)}. Bring`), ...strongAgainst(dom).map((e) => shieldImg(e, 20)), h('span', {}, strongAgainst(dom).map(elName).join(' or ') + '.')));
    body.append(h('p.tip', {}, h('b', {}, 'From the margins: '), TIPS[(save.stats.battles || 0) % TIPS.length]));
  }
  if (win) {
    foot.append(button(final && rewards?.first ? 'Read the Last Leaf' : 'Onward', () => meta.show(final && rewards?.first ? 'epilogue' : 'map'), 'seal', app));
    foot.append(button('Again', () => app.startBattle(dungeon.id, save.party.slice()), 'gilt small', app));
  } else {
    foot.append(button('Try Again', () => app.startBattle(dungeon.id, save.party.slice()), 'seal', app, 'bell'));
    foot.append(button('Change Company', () => { meta.lastPartyDungeon = dungeon.id; meta.show('party', { dungeon: dungeon.id }); }, 'gilt small', app));
    foot.append(button('Map', () => meta.show('map'), 'gilt small', app));
  }
  let m;
  return { el: page, enter() { if (win) m = motes(page, { n: 34, rise: -18 }); }, leave() { m && m.stop(); timers.forEach(clearTimeout); } };
}

export function epilogueScreen(meta) {
  const app = meta.app;
  const { page, body, foot } = meta.page({ kicker: 'Explicit liber', title: EPILOGUE.title, cls: 'epilogue' });
  body.append(illum(EPILOGUE.text, 0), h('p.signoff', {}, EPILOGUE.signoff), h('div.headrule', { html: ruleSVG() }), h('div.credits', {}, ...CREDITS.map(([a, b]) => h('div', {}, h('b', {}, a), h('span', {}, b)))));
  foot.append(button('Return to the Realm', () => meta.show('map'), 'seal', app));
  let m;
  return { el: page, enter() { m = motes(page, { n: 50 }); }, leave() { m && m.stop(); } };
}
