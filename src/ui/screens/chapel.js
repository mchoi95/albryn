// The Chapel of Saints: offer sigils at the Window of Answering, and a hero steps out of the glass.
import { h, button, lazyImg, bustImg, stars, itemImg, toast, portraitImg } from '../kit.js';
import { DPR, ruleSVG } from '../art.js';
import { HERO_BY_ID } from '../../data/heroes.js';
import { ELEMENTS } from '../../data/elements.js';
import { summon, summonPool, SUMMON_COST } from '../../core/progression.js';
import { makeCanvas, makeRng } from '../../render/util.js';
import { glass, shapePoly, shapeEllipse, shapeSmooth, LEAD } from '../../render/glass.js';
import { portrait } from '../../render/portraits.js';
import { shatterReveal, motes } from '../fx.js';
import { goldGrad } from '../art.js';

function archPts(x0, y0, w, h, n = 14) {
  const pts = [[x0, y0 + h], [x0, y0 + w * 0.55]];
  const cxL = x0 + w, cxR = x0; // equilateral pointed arch: arcs centred on the opposite jamb
  const r = w;
  const yS = y0 + w * 0.55;
  for (let i = 1; i <= n; i++) { const a = Math.PI + (i / n) * (Math.PI / 3); pts.push([cxL + Math.cos(a) * r, yS + Math.sin(a) * r * 0.62]); }
  for (let i = n - 1; i >= 0; i--) { const a = -(i / n) * (Math.PI / 3); pts.push([cxR + Math.cos(a) * r, yS + Math.sin(a) * r * 0.62]); }
  pts.push([x0 + w, y0 + h]);
  return pts;
}

export function windowCanvas(px, seed = 5) {
  const W = px, H = px * 1.5;
  const c = makeCanvas(W, H), x = c.getContext('2d');
  const s = W / 100; x.scale(s, s);
  const rng = makeRng(seed);
  // stone surround
  const outer = shapePoly(archPts(2, 2, 96, 146));
  x.fillStyle = '#3a3128'; x.fill(outer.path);
  x.strokeStyle = '#1a140e'; x.lineWidth = 1.5; x.stroke(outer.path);
  const inner = shapePoly(archPts(9, 9, 82, 134));
  const pal = ELEMENTS.map((e) => e.glass.base).concat(['#c92f70', '#2a3a8a']);
  glass(x, inner, { color: '#1a4fc4', pieces: 46, lead: 1.8, seed, palette: pal, paletteChance: 0.75, lightAmt: 0.42, hueVary: 6 });
  // the mandorla with a sun and five sparks
  const m = [];
  for (let i = 0; i < 30; i++) { const a = (i / 30) * Math.PI * 2; m.push([50 + Math.cos(a) * 20, 80 + Math.sin(a) * 38 * (1 - 0.12 * Math.cos(a * 2))]); }
  glass(x, shapeSmooth(m, 0.5), { color: '#ffe070', pieces: 6, lead: 2.4, seed: seed + 2, lightAmt: 0.65 });
  glass(x, shapeEllipse(50, 80, 10, 10), { color: '#fff4c2', pieces: 1, lead: 2, lightAmt: 0.8 });
  ELEMENTS.forEach((e, i) => {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    glass(x, shapeEllipse(50 + Math.cos(a) * 13, 80 + Math.sin(a) * 24, 4, 4), { color: e.glass.light, pieces: 1, lead: 1.4, lightAmt: 0.6 });
  });
  // mullions and a quatrefoil in the head
  x.fillStyle = '#3a3128';
  glass(x, shapeEllipse(50, 34, 9, 9), { color: '#c0181f', pieces: 4, lead: 2, lightAmt: 0.5 });
  x.strokeStyle = LEAD; x.lineWidth = 2.4;
  x.beginPath(); x.moveTo(9, 125); x.lineTo(91, 125); x.stroke();
  x.beginPath(); x.moveTo(9, 46); x.lineTo(91, 46); x.stroke();
  return c;
}

export function chapelScreen(meta) {
  const app = meta.app, save = app.save;
  const { page, body, foot } = meta.page({ kicker: 'The Window of Answering', title: 'Chapel of Saints', nav: true, right: meta.purse(), cls: 'chapelpage' });
  const stage = h('div.chapel-stage');
  const wpx = Math.round(200 * DPR);
  const win = lazyImg('window' + wpx, () => windowCanvas(wpx), 'window');
  stage.append(h('div.chapel-rays'), win);
  body.append(stage);
  const sig = save.items.sigil || 0;
  body.append(h('div.offer', {}, itemImg('sigil', 30), h('div', {}, h('b', {}, `${sig} Chapel Sigil${sig === 1 ? '' : 's'}`), h('div.small.subtle', {}, `Offer ${SUMMON_COST} and a hero of the Concord may answer.`))));
  // who may answer
  const pool = summonPool(save);
  const pr = h('div.poolrow');
  for (const hd of pool) {
    const own = !!save.heroes[hd.id];
    pr.append(h('div.pooltile' + (own ? '' : '.unmet'), {}, bustImg(hd.id, false, 40), h('span.small', {}, '★' + hd.rarity)));
  }
  body.append(h('div.headrule', { html: ruleSVG() }), h('h3.section', {}, 'Those Who May Answer'), pr);
  const bosses = ['briar_cathedral', 'drowned_abbey', 'great_forge', 'ashen_barrow', 'belfry'].filter((d) => save.cleared[d]).length;
  if (bosses < 2) body.append(h('p.small.subtle.center', {}, 'The windows of the five-starred saints stay dark until two Wellsprings are restored.'));
  body.append(h('p.small.subtle.center', {}, 'A hero who answers twice grows in power: their Power comes a turn sooner, up to three times.'));
  const offer = button(`Offer ${SUMMON_COST} Sigils`, () => doSummon(meta, page, win), 'seal', app, null);
  if (sig < SUMMON_COST) offer.disabled = true;
  foot.append(offer);
  let m;
  return { el: page, enter() { m = motes(stage, { n: 26, rise: -10 }); }, leave() { m && m.stop(); } };
}

async function doSummon(meta, page, winImg) {
  const app = meta.app, save = app.save;
  const res = summon(save, makeRng());
  if (!res) { app.audio.sfx('error'); return; }
  app.persist();
  const hd = HERO_BY_ID[res.id];
  const E = ELEMENTS[hd.element];
  const over = h('div.ceremony.chapel-cer');
  page.append(over);
  const W = over.clientWidth || 360, H = over.clientHeight || 600;
  const px = Math.round(Math.min(W * 0.78, 300) * DPR);
  const from = windowCanvas(px, 5);
  const to = portrait(hd, false, px);
  app.audio.duck(0.35, 3.5);
  app.audio.sfx('summon');
  const cap = h('div.cer-text', {},
    h('div.kicker.fraktur', {}, res.isNew ? 'A new hero answers' : res.skillUp ? 'An old friend returns' : 'A familiar face'),
    h('div.cer-name', {}, hd.name),
    h('div.cer-title', {}, hd.title),
    stars(hd.rarity),
    h('div.cer-note', {}, res.isNew ? `${E.name} · joins the roll at level ${save.heroes[hd.id].lv}` : res.skillUp ? `Power +${res.skillUp}: “${hd.active.name}” comes a turn sooner.` : 'Their power is full. The Chapel gives two Tomes of Deeds.'),
  );
  await shatterReveal(over, {
    from, to, w: W, h: H, color: E.glass.glow, seed: (save.summons * 13) % 97, crackTime: hd.rarity >= 5 ? 1.8 : 1.3,
    onCrack: () => app.haptic(20),
    onShatter: () => { app.audio.sfx('reveal', { rarity: hd.rarity }); app.haptic(50); },
    onReveal: () => { over.append(cap); requestAnimationFrame(() => cap.classList.add('on')); },
  });
  over.append(h('div.cer-tap.small', {}, 'Tap to continue'));
  over.addEventListener('click', () => meta.show('chapel', {}, { instant: true }), { once: true });
}
