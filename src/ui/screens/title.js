// Title frontispiece and the prologue leaves.
import { h, button, illum, portraitImg, roundelImg, shieldImg, lazyImg } from '../kit.js';
import { DPR, ruleSVG } from '../art.js';
import { roseWindow } from '../../render/scenes.js';
import { makeCanvas } from '../../render/util.js';
import { motes } from '../fx.js';
import { PROLOGUE } from '../lore.js';
import { monsterImg } from '../kit.js';

const ROSE_COLS = ['#1a4fc4', '#c0181f', '#d9a21c', '#1f8a3b', '#5d2aa3', '#ff5a2a', '#4fa8ff'];
function roseURL(px) {
  return lazyImg('rose' + px, () => {
    const c = makeCanvas(px, px);
    const x = c.getContext('2d');
    roseWindow(x, px / 2, px / 2, px * 0.46, ROSE_COLS, { stone: '#1c140e', seed: 31, petals: 16, center: '#ffe070' });
    return c;
  }, 'rose');
}

export function titleScreen(meta) {
  const app = meta.app;
  const el = h('section.page.title-page');
  const glow = h('div.rays');
  const rose = h('div.rosewrap', {}, glow, roseURL(Math.round(300 * DPR)));
  const title = h('div.title-block', {},
    h('div.kicker.fraktur', {}, 'Here beginneth'),
    h('h1.game-title.goldtext', {}, 'Albryn'),
    h('div.subtitle', {}, 'The Chronicle of the Five Wellsprings'),
    h('div.headrule', { html: ruleSVG() }),
  );
  const row = h('div.el-row', {}, [0, 1, 2, 3, 4].map((e) => roundelImg(e, 40, 'roundel')));
  const begun = app.save.flags.prologue;
  const cta = button(begun ? 'Open the Chronicle' : 'Begin the Chronicle', () => {
    app.audio.unlock();
    meta.show(begun ? 'map' : 'prologue', { i: 0 });
  }, 'seal big', app, 'bell');
  const foot = h('div.title-foot', {}, cta, h('div.hint', {}, begun ? `${Object.keys(app.save.cleared).length} of 18 chapters written` : 'Best with sound · hold your phone upright'));
  el.append(rose, title, row, foot);
  let m;
  return {
    el,
    enter() { m = motes(el, { n: 46 }); meta.warm(); },
    leave() { m && m.stop(); },
  };
}

const VIGNETTE = [
  () => h('div.vignette', {}, roseURL(Math.round(150 * DPR))),
  () => h('div.vignette.shields', {}, [0, 1, 2, 3, 4].map((e) => shieldImg(e, 46))),
  () => h('div.vignette.dark', {}, monsterImg('eclipse_wyrmling', 120, 'mon')),
  () => h('div.vignette', {}, portraitImg('anselm', false, 110, 'portrait small')),
];

export function prologueScreen(meta, { i = 0 }) {
  const app = meta.app;
  const leaf = PROLOGUE[i];
  const finish = () => {
    app.save.flags.prologue = true;
    app.persist();
    meta.show('map');
  };
  const { page, body, foot } = meta.page({
    kicker: leaf.kicker, title: leaf.title, cls: 'prologue',
    back: i > 0 ? () => meta.show('prologue', { i: i - 1 }, { back: true }) : () => meta.show('title', {}, { back: true }),
    right: h('button.textbtn', { type: 'button', onclick: () => { app.audio.sfx('click'); finish(); } }, 'Skip'),
  });
  body.append(h('div.centerwrap', {}, VIGNETTE[i](), illum(leaf.text, i), h('div.folio', {}, `fol. ${['i', 'ii', 'iii', 'iv'][i]}`)));
  const last = i === PROLOGUE.length - 1;
  foot.append(button(last ? 'Take up the Quest' : 'Turn the Leaf', () => (last ? finish() : meta.show('prologue', { i: i + 1 })), last ? 'seal' : 'gilt', app));
  return { el: page };
}
