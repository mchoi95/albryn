// The manuscript: every screen outside battle is a page of the Chronicle.
// Meta owns the root element, page-turn transitions, music per screen and the nav bar.
import { h, icon, button, precachePortrait, precacheBust, defer } from './kit.js';
import { vellumURL, oakURL, frameURL, ruleSVG, itemURL, DPR } from './art.js';
import { titleScreen, prologueScreen } from './screens/title.js';
import { mapScreen, dungeonScreen } from './screens/map.js';
import { partyScreen } from './screens/party.js';
import { heroesScreen } from './screens/heroes.js';
import { chapelScreen } from './screens/chapel.js';
import { codexScreen, settingsScreen } from './screens/codex.js';
import { resultsScreen, epilogueScreen } from './screens/results.js';
import { sceneScreen } from './screens/scene.js';
import { journeyBase } from './mapart.js';

const SCREENS = {
  title: titleScreen, prologue: prologueScreen, map: mapScreen, dungeon: dungeonScreen, party: partyScreen,
  heroes: heroesScreen, chapel: chapelScreen, codex: codexScreen, settings: settingsScreen,
  results: resultsScreen, epilogue: epilogueScreen, scene: sceneScreen,
};
const MUSIC = { title: 'title', prologue: 'title', map: 'map', dungeon: 'map', party: 'map', heroes: 'map', codex: 'map', settings: 'map', chapel: 'chapel', epilogue: 'title' };
const NAV = [['map', 'map', 'Map'], ['party', 'party', 'Party'], ['heroes', 'heroes', 'Heroes'], ['chapel', 'chapel', 'Chapel'], ['codex', 'codex', 'Codex']];

let styled = false;
function installTextures() {
  if (styled) return;
  styled = true;
  const r = document.documentElement.style;
  r.setProperty('--vellum', `url(${vellumURL('warm')})`);
  r.setProperty('--vellum-cool', `url(${vellumURL('cool')})`);
  r.setProperty('--oak', `url(${oakURL()})`);
  r.setProperty('--frame', `url(${frameURL('illum')})`);
  r.setProperty('--frame-thin', `url(${frameURL('thin')})`);
}

export class Meta {
  constructor(root, app) {
    this.root = root;
    this.app = app;
    root.classList.add('meta');
    this.stage = h('div.stage');
    this.navEl = this.buildNav();
    root.append(this.stage, this.navEl);
    this.current = null;
    this.fontsReady = (document.fonts && document.fonts.load)
      ? Promise.all(['900 40px "Cinzel Decorative"', '700 20px "Cinzel"', '20px "IM Fell English"', 'italic 20px "IM Fell English"', '20px "UnifrakturMaguntia"'].map((f) => document.fonts.load(f).catch(() => null)))
      : Promise.resolve();
    this.fontsOk = false;
    this.fontsReady.then(() => { this.fontsOk = true; });
    this.lastPartyDungeon = null;
  }

  buildNav() {
    const nav = h('nav.navbar');
    this.navBtns = {};
    for (const [scr, ic, label] of NAV) {
      const b = h('button.navbtn', { type: 'button', 'data-screen': scr }, icon(ic), h('span.navlabel', {}, label));
      b.addEventListener('click', () => {
        if (this.current?.screen === scr) return;
        this.app.audio.sfx('click');
        this.app.haptic(6);
        if (scr === 'party') this.show('party', { dungeon: this.lastPartyDungeon });
        else this.show(scr);
      });
      this.navBtns[scr] = b;
      nav.append(b);
    }
    return nav;
  }

  // Page skeleton: illuminated frame on vellum, header with kicker + rubric title, scroll body, footer
  page({ title, kicker, back, nav = false, cls = '', right = null, frame = true }) {
    const page = h('section.page' + (cls ? '.' + cls.split(' ').join('.') : '') + (nav ? '.has-nav' : '') + (frame ? '.framed' : ''));
    const head = h('header.phead');
    if (back) {
      head.append(h('button.iconbtn.back', { type: 'button', 'aria-label': 'Back', onclick: () => { this.app.audio.sfx('click'); back(); } }, icon('back', '#3a1d04')));
    } else head.append(h('span.iconspace'));
    const t = h('div.ptitle');
    if (kicker) t.append(h('div.kicker', {}, kicker));
    if (title) t.append(h('h1.rubric', {}, title));
    head.append(t);
    head.append(right || h('span.iconspace'));
    const body = h('div.pbody.scroll');
    const foot = h('footer.pfoot');
    page.append(head, h('div.headrule', { html: ruleSVG() }), body, foot);
    return { page, head, body, foot };
  }

  // Sigil + settings cluster for headers
  purse() {
    const s = this.app.save;
    const wrap = h('div.purse');
    wrap.append(h('button.iconbtn.gear', { type: 'button', 'aria-label': 'Settings', onclick: () => { this.app.audio.sfx('click'); this.show('settings', { from: this.current?.screen }); } }, icon('gear', '#3a1d04')));
    return wrap;
  }

  hide() {
    this.root.classList.add('hidden');
    if (this.current?.leave) this.current.leave();
  }

  async show(screen, params = {}, opts = {}) {
    installTextures();
    if (!this.fontsOk) await Promise.race([this.fontsReady, new Promise((r) => setTimeout(r, 1500))]);
    this.fontsOk = true;
    const app = this.app;
    this.root.classList.remove('hidden');
    const prev = this.current;
    if (prev?.leave) prev.leave();
    const build = SCREENS[screen] || SCREENS.map;
    const res = build(this, params);
    const el = res.el || res;
    const entry = { screen, params, el, leave: res.leave, enter: res.enter };
    this.current = entry;
    // nav visibility and active state
    const navOn = el.classList.contains('has-nav');
    this.navEl.classList.toggle('on', navOn);
    for (const [k, b] of Object.entries(this.navBtns)) b.classList.toggle('active', k === screen);
    // music
    if (MUSIC[screen]) app.audio.music(MUSIC[screen], { fade: 1.2 });
    // transition: the old page turns away about its spine, revealing the new one beneath
    const old = prev?.el;
    if (old && old.isConnected && !opts.instant) {
      app.audio.sfx('page');
      const backwards = !!opts.back;
      if (backwards) {
        this.stage.append(el);
        el.classList.add('turn-in');
        setTimeout(() => { old.remove(); el.classList.remove('turn-in'); }, 560);
      } else {
        this.stage.insertBefore(el, old);
        old.classList.add('turn-out');
        el.classList.add('rise');
        setTimeout(() => { old.remove(); el.classList.remove('rise'); }, 620);
      }
    } else {
      if (old) old.remove();
      this.stage.append(el);
      el.classList.add('fade-in');
      setTimeout(() => el.classList.remove('fade-in'), 500);
    }
    if (res.enter) requestAnimationFrame(() => res.enter());
    return entry;
  }

  // Paint the expensive art for the next screens in the background
  warm() {
    const s = this.app.save;
    defer(() => journeyBase(DPR));
    for (const id of s.party) { precacheBust(id, s.heroes[id]?.evolved, 64); }
    for (const id of Object.keys(s.heroes)) precacheBust(id, s.heroes[id].evolved, 56);
  }
}
