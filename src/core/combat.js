// Battle model. Pure logic: every action returns a list of events that the renderer animates.
import { COLS, ROWS, N, EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE, BLIGHT, EMPTY, createBoard, DEFAULT_WEIGHTS } from './board.js';
import { elementMult } from '../data/elements.js';
import { HERO_BY_ID, heroStats } from '../data/heroes.js';
import { MONSTERS } from '../data/monsters.js';
import { TUNING } from '../data/tuning.js';

export const BASE_MOVE_TIME = 6;

// Monster scaling by dungeon tier. Tuned by the balance simulator.
export const SCALE = {
  hp0: 1300, hpG: 1.11,
  atk0: 520, atkG: 1.13,
  def0: 20, defG: 1.16,
};

export function scaleMonster(tpl, tier, opts = {}) {
  const t = tier - 1;
  const tune = (opts.dungeon && TUNING[opts.dungeon]) || { hp: 1, bossHp: 1, atk: 1 };
  let hp = SCALE.hp0 * Math.pow(SCALE.hpG, t) * tpl.hp * (tpl.boss ? tune.bossHp : tune.hp);
  if (opts.echo) hp *= 0.42;
  const atk = SCALE.atk0 * Math.pow(SCALE.atkG, t) * tpl.atk * tune.atk * (opts.echo ? 0.85 : 1);
  const def = SCALE.def0 * Math.pow(SCALE.defG, t) * tpl.def;
  return { hp: Math.round(hp), atk: Math.round(atk), def: Math.round(def) };
}

function heroInstance(entry) {
  const def = HERO_BY_ID[entry.id];
  const st = heroStats(def, entry.lv, entry.evolved);
  const active = entry.evolved ? def.evoActive : def.active;
  const cd = Math.max(2, active.cd - (entry.skillLv || 0));
  return {
    id: def.id, def, element: def.element, evolved: !!entry.evolved, lv: entry.lv,
    hp: st.hp, atk: st.atk, rcv: st.rcv,
    active, cd, cdLeft: Math.ceil(cd * 0.5), bound: 0,
  };
}

export class Battle {
  constructor({ party, dungeon, rng, tierOverride }) {
    this.rng = rng;
    this.dungeon = dungeon;
    this.tier = tierOverride || dungeon.tier;
    this.heroes = party.map(heroInstance);
    const lead = this.heroes[0];
    this.leader = lead ? (lead.evolved ? lead.def.evoLeader : lead.def.leader) : {};
    // apply HP leader multipliers
    const L = this.leader;
    for (const h of this.heroes) {
      if (L.hp && (L.hp.elems === 'all' || L.hp.elems.includes(h.element))) h.hp = Math.round(h.hp * L.hp.mult);
      if (L.rcv) h.rcv = Math.round(h.rcv * L.rcv);
    }
    this.maxHp = this.heroes.reduce((s, h) => s + h.hp, 0);
    this.hpNow = this.maxHp;
    this.floor = -1;
    this.enemies = [];
    this.board = createBoard(rng);
    this.weights = DEFAULT_WEIGHTS.slice();
    this.buffs = { shield: null, time: null, boosts: [] };
    this.debuffs = { haste: null, veil: 0 };
    this.turn = 0;
    this.target = -1;
    this.over = null; // 'win' | 'lose'
    this.stats = { turns: 0, combos: [], maxCombo: 0, dmgDealt: 0, dmgTaken: 0, actives: 0, minHp: 1 };
  }

  get totalRcv() { return this.heroes.reduce((s, h) => s + h.rcv, 0); }

  moveTime() {
    let t = BASE_MOVE_TIME + (this.leader.time || 0);
    if (this.buffs.time) t += this.buffs.time.secs;
    if (this.debuffs.haste) t -= this.debuffs.haste.secs;
    return Math.max(1.5, t);
  }

  // ───────── floors ─────────
  startFloor() {
    this.floor++;
    const ids = this.dungeon.floors[this.floor];
    const echo = !!this.dungeon.echoes;
    this.enemies = ids.map((id, i) => {
      const tpl = MONSTERS[id];
      const s = scaleMonster(tpl, this.tier, { echo: echo && tpl.boss, dungeon: this.dungeon.id });
      return {
        idx: i, id, tpl, name: tpl.name, element: tpl.element, boss: !!tpl.boss, final: !!tpl.final,
        hp: s.hp, maxHp: s.hp, atk: s.atk, def: s.def,
        cd: tpl.cd, cdLeft: tpl.cd, cycleIdx: 0, used: new Set(),
        ward: null, elemWard: null, enrage: null, phase: 0, dead: false,
      };
    });
    this.target = -1;
    const ev = [{ t: 'floor', floor: this.floor, total: this.dungeon.floors.length, boss: this.enemies.some((e) => e.boss) }];
    for (const e of this.enemies) {
      if (e.tpl.ai.preempt) {
        ev.push({ t: 'preempt', enemy: e.idx });
        ev.push(...this.enemyAct(e, e.tpl.ai.preempt));
      }
    }
    return ev;
  }

  aliveEnemies() { return this.enemies.filter((e) => !e.dead); }

  // ───────── player attack ─────────
  // groups: all matched groups from resolveBoard (in clear order).
  playerAttack(groups) {
    const ev = [];
    this.turn++;
    this.stats.turns++;
    const scoring = groups.filter((g) => g.kind !== BLIGHT);
    const combos = scoring.length;
    this._combosThisTurn = combos;
    this.stats.combos.push(combos);
    this.stats.maxCombo = Math.max(this.stats.maxCombo, combos);
    const comboMult = combos ? 1 + 0.25 * (combos - 1) : 0;
    const colors = new Set(scoring.filter((g) => g.kind <= GLOAM).map((g) => g.kind));
    const byKind = new Array(7).fill(0);
    const rows = new Array(7).fill(0);
    for (const g of scoring) { byKind[g.kind]++; if (g.row) rows[g.kind]++; }
    const ctx = { combos, colors: colors.size, byKind, hpPct: this.hpNow / this.maxHp };

    // heal from Grace
    let heal = 0;
    for (const g of scoring) if (g.kind === GRACE) heal += this.totalRcv * (1 + 0.25 * (g.count - 3));
    heal *= comboMult;

    // hits, in the order the groups cleared
    const hits = [];
    scoring.forEach((g, gi) => {
      if (g.kind > GLOAM) return;
      this.heroes.forEach((h, hi) => {
        if (h.element !== g.kind || h.bound > 0) return;
        let dmg = h.atk * (1 + 0.25 * (g.count - 3));
        dmg *= comboMult * this.leaderAtk(h, ctx) * this.boostMult(h) * (1 + 0.1 * rows[g.kind]);
        hits.push({ hero: hi, kind: g.kind, base: dmg, aoe: g.count >= 5, group: gi });
      });
    });

    // apply hits sequentially with retargeting
    for (const hit of hits) {
      const targets = hit.aoe ? this.aliveEnemies() : [this.pickTarget()].filter(Boolean);
      for (const e of targets) {
        const r = this.damageEnemy(e, hit.base, hit.kind, false);
        ev.push({ t: 'hit', hero: hit.hero, kind: hit.kind, enemy: e.idx, dmg: r.dmg, blocked: r.blocked, mult: r.mult, aoe: hit.aoe, group: hit.group, killed: r.killed });
        if (r.killed) ev.push({ t: 'kill', enemy: e.idx });
        ev.push(...this.checkPhases(e));
      }
    }
    if (heal > 0) ev.push(this.healTeam(heal));

    // tick player-turn durations
    for (const h of this.heroes) if (h.bound > 0) { h.bound--; if (!h.bound) ev.push({ t: 'unbound', hero: this.heroes.indexOf(h) }); }
    for (const h of this.heroes) if (h.cdLeft > 0) h.cdLeft--;
    this.buffs.boosts = this.buffs.boosts.filter((b) => --b.turns > 0);
    if (this.buffs.time && --this.buffs.time.turns <= 0) this.buffs.time = null;
    if (this.debuffs.haste && --this.debuffs.haste.turns <= 0) { this.debuffs.haste = null; ev.push({ t: 'hasteEnd' }); }
    if (this.debuffs.veil > 0) this.debuffs.veil--;
    for (const e of this.enemies) {
      if (e.ward && --e.ward.turns <= 0) { e.ward = null; ev.push({ t: 'wardEnd', enemy: e.idx }); }
      if (e.elemWard && --e.elemWard.turns <= 0) { e.elemWard = null; ev.push({ t: 'wardEnd', enemy: e.idx }); }
    }
    this._combosThisTurn = undefined;
    ev.unshift({ t: 'combos', combos, comboMult, heal: Math.round(heal) });
    if (this.aliveEnemies().length === 0) ev.push(...this.floorCleared());
    return ev;
  }

  pickTarget() {
    const alive = this.aliveEnemies();
    if (!alive.length) return null;
    const t = this.enemies[this.target];
    if (t && !t.dead) return t;
    return alive[0];
  }

  damageEnemy(e, base, kind, ignoreDef) {
    if (e.dead) return { dmg: 0, blocked: null, killed: false, mult: 1 };
    const mult = elementMult(kind, e.element);
    if (e.ward && (this._combosThisTurn ?? 0) < e.ward.combos) {
      return { dmg: 0, blocked: 'ward', killed: false, mult };
    }
    if (e.elemWard && e.elemWard.elem === kind) return { dmg: 0, blocked: 'immune', killed: false, mult };
    let dmg = base * mult - (ignoreDef ? 0 : e.def);
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    this.stats.dmgDealt += dmg;
    let killed = false;
    if (e.hp <= 0) { e.hp = 0; e.dead = true; killed = true; }
    return { dmg, blocked: null, killed, mult };
  }

  checkPhases(e) {
    const ph = e.tpl.phases;
    if (!ph || e.dead) return [];
    const pct = e.hp / e.maxHp;
    let p = e.phase;
    while (p + 1 < ph.length && pct <= ph[p + 1].below) p++;
    if (p !== e.phase) {
      e.phase = p;
      e.element = ph[p].element;
      e.cdLeft = Math.max(e.cdLeft, 1);
      return [{ t: 'phase', enemy: e.idx, phase: p, element: e.element, name: ph[p].name }];
    }
    return [];
  }

  leaderAtk(h, ctx) {
    const L = this.leader;
    if (!L.atk) return 1;
    let m = 1;
    for (const c of L.atk) {
      const applies = !c.elems || c.elems === 'all' || c.elems.includes(h.element);
      if (!applies) continue;
      if (c.t === 'elem') m *= c.mult;
      else if (c.t === 'combo') { if (ctx.combos >= c.min) m *= Math.min(c.max, c.base + c.step * (ctx.combos - c.min)); }
      else if (c.t === 'colors') { if (ctx.colors >= c.n) m *= c.mult; else if (c.n2 && ctx.colors >= c.n2) m *= c.mult2; }
      else if (c.t === 'hpBelow') m *= ctx.hpPct < c.pct ? c.mult : (c.elseMult || 1);
      else if (c.t === 'groups') m *= ctx.byKind[c.kind] >= c.n ? c.mult : (c.elseMult || 1);
    }
    return m;
  }

  boostMult(h) {
    let m = 1;
    for (const b of this.buffs.boosts) if (b.elems === 'all' || b.elems.includes(h.element)) m *= b.mult;
    return m;
  }

  healTeam(amount) {
    const before = this.hpNow;
    this.hpNow = Math.min(this.maxHp, this.hpNow + Math.round(amount));
    return { t: 'heal', amount: this.hpNow - before, raw: Math.round(amount) };
  }

  // Called by UI/sim before playerAttack so wards can see combo count.
  setCombos(groups) {
    this._combosThisTurn = groups.filter((g) => g.kind !== BLIGHT).length;
  }

  floorCleared() {
    if (this.floor + 1 >= this.dungeon.floors.length) {
      this.over = 'win';
      return [{ t: 'victory' }];
    }
    return [{ t: 'floorClear', floor: this.floor }];
  }

  // ───────── enemy phase ─────────
  enemyPhase() {
    const ev = [];
    if (this.over) return ev;
    for (const e of this.enemies) {
      if (e.dead) continue;
      e.cdLeft--;
      if (e.cdLeft > 0) continue;
      let act = null;
      const pct = e.hp / e.maxHp;
      for (let i = 0; i < (e.tpl.ai.triggers || []).length; i++) {
        const tr = e.tpl.ai.triggers[i];
        if (!e.used.has(i) && pct <= tr.hpBelow) { e.used.add(i); act = tr.act; break; }
      }
      if (!act) {
        const cyc = e.tpl.ai.cycle;
        act = cyc[e.cycleIdx % cyc.length];
        e.cycleIdx++;
      }
      ev.push(...this.enemyAct(e, act));
      e.cdLeft = e.tpl.phases ? e.tpl.phases[e.phase].cd : e.cd;
      if (this.hpNow <= 0) break;
    }
    // end-of-round ticks
    if (this.buffs.shield && --this.buffs.shield.turns <= 0) { this.buffs.shield = null; ev.push({ t: 'shieldEnd' }); }
    for (const e of this.enemies) if (e.enrage && --e.enrage.turns <= 0) e.enrage = null;
    if (this.hpNow > 0 && this.leader.regen) ev.push({ ...this.healTeam(this.leader.regen * this.totalRcv), regen: true });
    if (this.hpNow <= 0) { this.hpNow = 0; this.over = 'lose'; ev.push({ t: 'defeat' }); }
    return ev;
  }

  enemyDamage(e, mult) {
    let d = e.atk * mult * (e.enrage ? e.enrage.mult : 1);
    if (this.leader.dr) d *= 1 - this.leader.dr;
    if (this.buffs.shield) d *= 1 - this.buffs.shield.pct;
    return Math.max(1, Math.round(d));
  }

  enemyAct(e, act) {
    const ev = [];
    const name = act.name;
    const base = { enemy: e.idx, name };
    const doAttack = (mult, hits = 1) => {
      for (let i = 0; i < hits; i++) {
        const d = this.enemyDamage(e, mult);
        this.hpNow -= d;
        this.stats.dmgTaken += d;
        this.stats.minHp = Math.min(this.stats.minHp, Math.max(0, this.hpNow) / this.maxHp);
        ev.push({ t: 'enemyHit', enemy: e.idx, dmg: d, hitIdx: i, hits, heavy: mult >= 1.4 });
        if (this.hpNow <= 0) break;
      }
    };
    switch (act.t) {
      case 'attack':
        ev.push({ t: 'enemyAction', ...base, kind: 'attack' });
        doAttack(act.mult || 1, act.hits || 1);
        break;
      case 'bind': {
        const free = this.heroes.map((h, i) => i).filter((i) => this.heroes[i].bound === 0);
        this.rng.shuffle(free);
        const chosen = free.slice(0, act.n);
        for (const i of chosen) this.heroes[i].bound = act.turns;
        ev.push({ t: 'enemyAction', ...base, kind: 'bind', heroes: chosen, turns: act.turns });
        if (act.mult) doAttack(act.mult);
        break;
      }
      case 'blight': {
        const cells = [];
        for (let i = 0; i < N; i++) if (this.board[i] !== BLIGHT) cells.push(i);
        this.rng.shuffle(cells);
        const chosen = cells.slice(0, act.n);
        for (const i of chosen) this.board[i] = BLIGHT;
        ev.push({ t: 'enemyAction', ...base, kind: 'blight', cells: chosen });
        if (act.mult) doAttack(act.mult);
        break;
      }
      case 'convert': {
        const cells = [];
        for (let i = 0; i < N; i++) if (act.from.includes(this.board[i])) { this.board[i] = act.to; cells.push(i); }
        ev.push({ t: 'enemyAction', ...base, kind: 'convert', cells, to: act.to });
        if (act.mult) doAttack(act.mult);
        break;
      }
      case 'ward':
        e.ward = { combos: act.combos, turns: act.turns };
        ev.push({ t: 'enemyAction', ...base, kind: 'ward', combos: act.combos, turns: act.turns });
        if (act.mult) doAttack(act.mult);
        break;
      case 'elemWard':
        e.elemWard = { elem: act.elem, turns: act.turns };
        ev.push({ t: 'enemyAction', ...base, kind: 'elemWard', elem: act.elem, turns: act.turns });
        if (act.mult) doAttack(act.mult);
        break;
      case 'haste':
        this.debuffs.haste = { secs: act.secs, turns: act.turns };
        ev.push({ t: 'enemyAction', ...base, kind: 'haste', secs: act.secs, turns: act.turns });
        if (act.mult) doAttack(act.mult);
        break;
      case 'veil':
        this.debuffs.veil = Math.max(this.debuffs.veil, act.turns);
        ev.push({ t: 'enemyAction', ...base, kind: 'veil', turns: act.turns });
        if (act.mult) doAttack(act.mult);
        break;
      case 'enrage':
        e.enrage = { mult: act.mult, turns: act.turns };
        ev.push({ t: 'enemyAction', ...base, kind: 'enrage', mult: act.mult });
        break;
      case 'heal': {
        const amt = Math.round(e.maxHp * act.pct);
        e.hp = Math.min(e.maxHp, e.hp + amt);
        ev.push({ t: 'enemyAction', ...base, kind: 'heal', amount: amt });
        break;
      }
      case 'gravity': {
        const d = Math.round(this.hpNow * act.pct);
        this.hpNow -= d;
        this.stats.dmgTaken += d;
        this.stats.minHp = Math.min(this.stats.minHp, this.hpNow / this.maxHp);
        ev.push({ t: 'enemyAction', ...base, kind: 'gravity' });
        ev.push({ t: 'enemyHit', enemy: e.idx, dmg: d, hitIdx: 0, hits: 1, heavy: true });
        break;
      }
    }
    return ev;
  }

  // ───────── hero actives ─────────
  canUseActive(i) {
    const h = this.heroes[i];
    return h && h.cdLeft <= 0 && h.bound === 0 && !this.over;
  }

  useActive(i) {
    const h = this.heroes[i];
    if (!this.canUseActive(i)) return [];
    const ev = [{ t: 'active', hero: i, name: h.active.name }];
    this.stats.actives++;
    for (const fx of h.active.fx) {
      switch (fx.t) {
        case 'convert': {
          const cells = [];
          for (let c = 0; c < N; c++) if (fx.from.includes(this.board[c])) { this.board[c] = fx.to; cells.push(c); }
          ev.push({ t: 'convert', cells, to: fx.to });
          break;
        }
        case 'board': {
          const cells = [];
          for (let c = 0; c < N; c++) { this.board[c] = fx.kinds[this.rng.int(fx.kinds.length)]; cells.push(c); }
          // ensure each kind appears at least 3 times
          for (const k of fx.kinds) {
            let n = 0; for (let c = 0; c < N; c++) if (this.board[c] === k) n++;
            while (n < 3) { const c = this.rng.int(N); if (this.board[c] !== k) { this.board[c] = k; n++; } }
          }
          ev.push({ t: 'convert', cells, to: -1, all: true });
          break;
        }
        case 'shuffle': {
          const kinds = Array.from(this.board).map((k) => (fx.purge && k === BLIGHT ? this.rng.int(6) : k));
          this.rng.shuffle(kinds);
          for (let c = 0; c < N; c++) this.board[c] = kinds[c];
          ev.push({ t: 'convert', cells: [...Array(N).keys()], to: -1, all: true, shuffle: true });
          break;
        }
        case 'nuke': {
          const targets = fx.all ? this.aliveEnemies() : [this.pickTarget()].filter(Boolean);
          this._combosThisTurn = 99;
          for (const e of targets) {
            const r = this.damageEnemy(e, h.atk * fx.mult * this.boostMult(h), h.element, fx.ignoreDef);
            ev.push({ t: 'hit', hero: i, kind: h.element, enemy: e.idx, dmg: r.dmg, blocked: r.blocked, mult: r.mult, aoe: !!fx.all, skill: true, killed: r.killed });
            if (r.killed) ev.push({ t: 'kill', enemy: e.idx });
            ev.push(...this.checkPhases(e));
          }
          break;
        }
        case 'gravity':
          for (const e of this.aliveEnemies()) {
            const d = Math.max(1, Math.round(e.hp * fx.pct));
            e.hp -= d;
            this.stats.dmgDealt += d;
            ev.push({ t: 'hit', hero: i, kind: h.element, enemy: e.idx, dmg: d, mult: 1, skill: true, gravity: true });
            ev.push(...this.checkPhases(e));
          }
          break;
        case 'heal':
          ev.push(this.healTeam(this.maxHp * fx.pct));
          break;
        case 'unbind':
          this.heroes.forEach((x, xi) => { if (x.bound) { x.bound = 0; ev.push({ t: 'unbound', hero: xi }); } });
          break;
        case 'shield':
          this.buffs.shield = { pct: fx.pct, turns: fx.turns };
          ev.push({ t: 'buff', kind: 'shield', pct: fx.pct, turns: fx.turns });
          break;
        case 'delay':
          for (const e of this.aliveEnemies()) e.cdLeft += fx.turns;
          ev.push({ t: 'delay', turns: fx.turns });
          break;
        case 'time':
          this.buffs.time = { secs: fx.secs, turns: fx.turns };
          ev.push({ t: 'buff', kind: 'time', secs: fx.secs, turns: fx.turns });
          break;
        case 'boost':
          this.buffs.boosts.push({ elems: fx.elems, mult: fx.mult, turns: fx.turns });
          ev.push({ t: 'buff', kind: 'boost', elems: fx.elems, mult: fx.mult, turns: fx.turns });
          break;
        case 'breakWard':
          for (const e of this.enemies) if (e.ward || e.elemWard) { e.ward = null; e.elemWard = null; ev.push({ t: 'wardEnd', enemy: e.idx, broken: true }); }
          break;
      }
    }
    h.cdLeft = h.cd;
    this._combosThisTurn = undefined;
    if (this.enemies.length && this.aliveEnemies().length === 0) ev.push(...this.floorCleared());
    return ev;
  }

  // Revive after defeat: restore HP, keep the current floor's enemies.
  revive() {
    this.hpNow = this.maxHp;
    this.over = null;
    for (const h of this.heroes) h.bound = 0;
  }
}
