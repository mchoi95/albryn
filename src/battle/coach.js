// The Squire's Counsel: teaches a beginner to make bigger combos on the first roads.
// - A ghost of a good drag (the bot's plan, aimed one combo above what the player usually makes)
//   traced in gold over the real board when the player hesitates or after a weak turn.
// - Short lessons that escalate: one drag can make several matches → turn corners → match low
//   for free cascades → Grace heals → read the countdown shield.
// - Praise when the player beats their best combo.
// Lives on the battle screen; the screen calls turnStart/dragStart/turnEnd/update/draw.
import { planMove } from '../core/bot.js';
import { DUNGEONS } from '../data/dungeons.js';
import { runeSprite } from '../render/runes.js';
import { makeRng } from '../core/rng.js';
import { FAIR } from '../core/combat.js';

const LESSONS = {
  combo: 'Every match is one combo, and every combo makes all your blows stronger \u2014 three matches strike half again as hard as one.',
  two: 'One drag can make more than one match. Carry the rune through two rows before you let go \u2014 follow the gold.',
  corner: 'Turn corners as you drag: a row and a column can both be set up in a single sweep.',
  low: 'Make your matches low on the board. The runes that fall in may match by themselves \u2014 free combos.',
  grace: 'Heart runes are Grace: matching them heals the whole company \u2014 on these early roads, a great deal. Match a set whenever your health ribbon runs low.',
  ward: 'A ward of light turns aside your blows unless you make enough matches in one drag \u2014 the number shows how many. Count your combos, or heal and wait: it fades soon.',
  countdown: 'The number on a foe\u2019s shield counts down its turns. When it shows 1, it strikes after your move \u2014 match Heart runes first.',
};

const CSS = `
.bt-coach{position:absolute;left:50%;transform:translateX(-50%);width:min(344px,90vw);box-sizing:border-box;padding:8px 12px 9px 12px;
  color:#2a1808;font-size:15px;line-height:1.28;text-align:left;pointer-events:none;
  background:radial-gradient(ellipse at 30% 20%,#fbf0d6,#ecd8ae 65%,#dcc08c);border-radius:4px;
  box-shadow:0 0 0 1.5px #6a4418,0 0 0 3px #d8b060,0 0 0 4px #3a2408,0 6px 22px rgba(0,0,0,.6);animation:btCoachIn .35s ease-out}
.bt-coach::first-letter{font-family:"UnifrakturMaguntia",serif;float:left;font-size:34px;line-height:30px;margin:2px 6px 0 0;color:#a8180e;
  text-shadow:0 0 1px #5a0a04}
.bt-coach .who{display:block;font-family:"Cinzel",serif;font-weight:700;font-size:10px;letter-spacing:.14em;color:#1a3a8a;text-transform:uppercase;margin-top:3px;text-align:right}
.bt-dlg-tips{margin:8px 0 2px;padding:7px 10px 6px;text-align:left;background:rgba(255,248,226,.55);border:1px solid rgba(120,60,20,.35);border-radius:4px}
.bt-dlg-tiph{font-family:"Cinzel",serif;font-weight:700;font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#1a3a8a;margin-bottom:3px}
.bt-dlg-tip{font-size:14.5px;line-height:1.3;margin:3px 0;padding-left:15px;text-indent:-15px}
.bt-dlg-tip::before{content:"\u00b6";color:#a8180e;font-weight:700;display:inline-block;width:15px;text-indent:0}
.bt-coach-t{font-size:11.5px;min-height:36px;padding:0 14px;letter-spacing:.04em}
@keyframes btCoachIn{from{opacity:0;transform:translate(-50%,-8px)}to{opacity:1;transform:translate(-50%,0)}}`;
let cssDone = false;

export class Coach {
  constructor(screen) {
    this.s = screen;
    this.stage = DUNGEONS.findIndex((d) => d.id === screen.dungeon.id);
    const save = screen.app.save;
    if (save.settings.coach === undefined) save.settings.coach = true;
    save.flags.coachSeen = save.flags.coachSeen || [];
    this.ghostStage = this.stage >= 0 && this.stage <= 2;   // gold paths on the first three roads
    this.tipStage = this.stage >= 0 && this.stage <= 4;     // lessons on the first five
    this.best = save.stats.bestCombo || 0;
    this.recent = [];
    this.weak = 0;
    this.warned = new Set();
    this.idle = 0;
    this.ghost = null;
    this.pending = false;
    this.el = null;
    this.rng = makeRng(Math.random() * 1e9 | 0);
    if (!cssDone && typeof document !== 'undefined') { const st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st); cssDone = true; }
  }

  get on() { return this.s.app.save.settings.coach !== false; }
  seen(k) { return this.s.app.save.flags.coachSeen.includes(k); }
  mark(k) { this.s.app.save.flags.coachSeen.push(k); this.s.app.persist(); }

  // ── screen hooks ──
  turnStart() {
    this.idle = 0;
    this.ghost = null;
    const B = this.s.battle;
    // A blow bigger than any unannounced hit may land after this move: always say so, even with the
    // Squire's lessons turned off and over any lesson still showing — a heal now can save the company.
    const huge = B.aliveEnemies().map((e) => [e, B.bigBlow(e)]).filter(([e, f]) => f > FAIR.hitCap(B.tier, e.boss) - 0.001).sort((a, b) => b[1] - a[1])[0];
    if (huge) {
      const [e] = huge, act = e.tele;
      if (this.el) { this.el.remove(); this.el = null; }
      return this.say(`${e.name} is gathering for ${act.name ? '\u201c' + act.name + '\u201d' : 'a crushing blow'} \u2014 it lands after your move and strikes hard. Match Heart runes now, or raise a shield.`, 5600);
    }
    if (!this.on) return;
    if (this.el) return; // one lesson at a time: let the last one be read
    if (this.stage >= 0 && this.stage <= 8) {
      if (!this.seen('grace') && B.hpNow < B.maxHp * (this.stage <= 2 ? 0.75 : 0.55)) return this.lesson('grace');
      // a big blow is coming after this move: say so, plainly, every time on the first roads
      const big = B.aliveEnemies().find((e) => e.cdLeft === 1 && B.isHeavy(B.nextAction(e)));
      if (big && (this.stage <= 2 || !this.warned.has(big.id)) && B.hpNow < B.maxHp * 0.85) {
        this.warned.add(big.id);
        const act = B.nextAction(big);
        return this.say(`${big.name} is gathering for ${act.name ? '\u201c' + act.name + '\u201d' : 'a heavy blow'} \u2014 it lands after your move. Match Heart runes now to heal first.`, 5200);
      }
      if (!this.seen('ward') && B.aliveEnemies().some((e) => e.ward)) return this.lesson('ward');
      if (!this.seen('countdown') && B.hpNow < B.maxHp * 0.8 && B.aliveEnemies().some((e) => e.cdLeft === 1)) return this.lesson('countdown');
    }
    if (this.pending) { this.pending = false; this.showGhost(true); }
  }

  dragStart() { this.ghost = null; this.idle = 0; this.hide(); }

  turnEnd(combo) {
    if (!combo) return;
    this.recent.push(combo);
    if (this.recent.length > 6) this.recent.shift();
    // praise a new best — the player is learning
    if (combo > this.best && combo >= 3 && this.best > 0) {
      this.s.banner(`A New Best \u2014 ${combo} Combos!`, { size: 22, font: 'Cinzel Decorative', dur: 1.8, y: 0.34, sub: 'Well struck. Your heroes grow bolder.' });
      this.s.audio.sfx('reveal');
    }
    this.best = Math.max(this.best, combo);
    if (!this.on) return;
    this.weak = combo <= 2 ? this.weak + 1 : 0;
    if (!this.tipStage) {
      // later roads: only step in if the player is clearly stuck
      if (this.weak >= 3 && this.stage <= 7) { this.pending = true; this.weak = 0; }
      return;
    }
    if (!this.seen('combo')) return this.lesson('combo');
    if (combo <= 2 && !this.seen('two')) { this.lesson('two'); this.pending = this.ghostStage; return; }
    if (combo >= 3 && this.seen('two') && !this.seen('corner')) { this.lesson('corner'); return; }
    if (combo >= 3 && this.seen('corner') && !this.seen('low') && this.recent.filter((c) => c >= 3).length >= 3) { this.lesson('low'); return; }
    if (combo <= 2 && this.ghostStage) this.pending = true;
    else if (this.weak >= 2) { this.pending = true; this.weak = 0; }
  }

  update(dt) {
    if (this.ghost) {
      this.ghost.t += dt;
      if (this.s.state !== 'idle') this.ghost = null;
      return;
    }
    if (!this.on || !this.ghostStage || this.s.state !== 'idle' || this.s.skillCard) { this.idle = 0; return; }
    this.idle += dt;
    if (this.idle > (this.stage === 0 ? 5 : 7)) this.showGhost(false);
  }

  // ── lessons ──
  lesson(k) {
    this.mark(k);
    this.say(LESSONS[k]);
  }

  say(text, ms = 7000) {
    this.hide();
    const s = this.s;
    const d = document.createElement('div');
    d.className = 'bt-coach';
    d.innerHTML = `${text}<span class="who">\u2014 the Squire\u2019s Counsel</span>`;
    // over the top of the scene, clear of the party, the board and the foes' countdown shields
    d.style.top = (s.safeTop + s.topBarH + (s.enemyViews.some((v) => v.e.boss && !v.e.dead) ? 44 : 6)) + 'px';
    s.overlay.appendChild(d);
    this.el = d;
    const me = d;
    s.wait(ms / 1000).then(() => { if (this.el === me) this.hide(); });
  }
  hide() { if (this.el) { this.el.remove(); this.el = null; } }

  // ── the gold path ──
  showGhost(afterWeak) {
    const B = this.s.battle;
    if (this.s.state !== 'idle' || B.over) return;
    const avg = this.recent.length ? this.recent.reduce((a, z) => a + z, 0) / this.recent.length : 2.5;
    const want = Math.max(3, Math.min(6, Math.round(avg) + 1));
    const prof = { beam: 16, speed: 1.3, noise: 0.02, react: 1.4, aim: [[want, 1]], shortest: true };
    const plan = planMove(B, prof, this.rng);
    if (!plan.path || plan.path.length < 2 || !plan.combos) return;
    this.ghost = { path: plan.path, combos: plan.combos, kind: B.board[plan.path[0]], t: 0 };
    if (!this.el && !this.s.hintEl) this.say(afterWeak
      ? `Try this drag: it sets up ${plan.combos} matches. Press the glowing rune and follow the gold.`
      : `Not sure where to begin? This drag makes ${plan.combos} matches \u2014 press the glowing rune and follow the gold.`, 6500);
  }

  draw(ctx) {
    const g = this.ghost;
    if (!g) return;
    const bv = this.s.board, cell = bv.cell;
    const pts = g.path.map((i) => bv.center(i));
    const appear = Math.min(1, g.t / 0.4);
    // the path, a soft gilt ribbon
    ctx.save();
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = `rgba(255,200,110,${0.22 * appear})`; ctx.lineWidth = cell * 0.34;
    ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    ctx.setLineDash([cell * 0.12, cell * 0.12]);
    ctx.lineDashOffset = -g.t * cell * 0.6;
    ctx.strokeStyle = `rgba(255,236,170,${0.85 * appear})`; ctx.lineWidth = Math.max(2, cell * 0.06);
    ctx.beginPath(); pts.forEach((p, k) => (k ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke();
    ctx.setLineDash([]);
    // where to press: a pulsing gilt ring
    const p0 = pts[0], pulse = 0.5 + 0.5 * Math.sin(g.t * 5);
    ctx.strokeStyle = `rgba(255,220,130,${(0.55 + 0.45 * pulse) * appear})`; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(p0.x, p0.y, cell * (0.46 + 0.05 * pulse), 0, Math.PI * 2); ctx.stroke();
    // where to let go: a small cross
    const pe = pts[pts.length - 1];
    ctx.strokeStyle = `rgba(255,236,170,${0.8 * appear})`; ctx.lineWidth = 2.5;
    const q = cell * 0.13;
    ctx.beginPath(); ctx.moveTo(pe.x - q, pe.y); ctx.lineTo(pe.x + q, pe.y); ctx.moveTo(pe.x, pe.y - q); ctx.lineTo(pe.x, pe.y + q); ctx.stroke();
    // a ghost of the rune travelling the path, then a pause, then again
    const per = 0.3, travel = (pts.length - 1) * per, cycle = travel + 1.1;
    const tt = (g.t % cycle) - 0.35;
    if (tt >= 0 && tt <= travel) {
      const f = tt / per, k = Math.min(pts.length - 2, Math.floor(f)), u = f - k;
      const e = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
      const x = pts[k].x + (pts[k + 1].x - pts[k].x) * e, y = pts[k].y + (pts[k + 1].y - pts[k].y) * e;
      ctx.globalAlpha = 0.62 * appear;
      const sz = cell * 1.02;
      if (g.kind >= 0) ctx.drawImage(runeSprite(g.kind, bv.runePx), x - sz / 2, y - sz / 2, sz, sz);
      ctx.globalAlpha = appear;
      ctx.strokeStyle = 'rgba(255,244,210,0.9)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(x, y, cell * 0.3, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.restore();
  }
}
