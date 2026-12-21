// Why did we fall? Reads the finished battle and offers the one or two most useful lessons, so a
// loss points at something the player can do differently next time. Pure; used by the defeat dialog.
import { ELEMENTS } from '../data/elements.js';
import { elementMult, strongAgainst } from '../data/elements.js';
import { MONSTERS } from '../data/monsters.js';

const EL = (k) => ELEMENTS[k].name;

export function defeatAdvice(battle) {
  const tips = [];
  const s = battle.stats;
  const foes = battle.enemies.length ? battle.enemies : [];
  const blow = s.lastBlow;
  const killer = blow ? MONSTERS[blow.enemy] : null;
  const heroes = battle.heroes;

  // 1. the wrong colours for this fight
  const main = foes.find((e) => e.boss) || foes.find((e) => !e.dead) || foes[0];
  if (main) {
    const el = main.element;
    const mults = heroes.map((h) => elementMult(h.element, el));
    const strong = mults.filter((m) => m > 1).length, weak = mults.filter((m) => m < 1).length;
    const answer = strongAgainst(el).map(EL);
    if (strong === 0 && answer.length) {
      const w = weak >= 2 ? ` and ${weak} of yours strike it at half strength` : '';
      tips.push({ w: 3 + weak, text: `${main.name} is ${EL(el)}${w}. Bring ${answer.join(' or ')} heroes — ask the Abbey for Counsel before you march.` });
    }
  }

  // 2. a big blow on a countdown that could have been seen coming
  if (blow && killer && (blow.heavy || blow.boss)) {
    const nm = blow.name ? `\u201c${blow.name}\u201d` : 'its blow';
    tips.push({ w: 3, text: `${killer.name}\u2019s ${nm} lands when the number on its shield runs out. When it shows 1, match Heart runes to heal (or use a hero\u2019s shield) before you strike.` });
  }

  // 2b. a ward the company could not break
  const warded = foes.find((e) => !e.dead && e.ward);
  if (warded) {
    tips.push({ w: 3.5, text: `${warded.name}’s ward turned aside every blow of fewer than ${warded.ward.combos} matches. Count your combos while it stands — or heal and wait: wards fade in a turn or two.` });
  }

  // 3. powers left unused
  let idle = -1, idleN = 0;
  s.idleReady.forEach((n, i) => { if (n > idleN) { idleN = n; idle = i; } });
  if (idle >= 0 && idleN >= 3) {
    const h = heroes[idle];
    tips.push({ w: 2 + Math.min(3, idleN / 2), text: `${h.def.name}\u2019s power was ready for ${idleN} turns. When a hero\u2019s window shines, tap it and Unleash.` });
  }

  // 4. never healed
  if (s.turns >= 4 && s.grace <= Math.floor(s.turns / 5)) {
    tips.push({ w: 2.5, text: `You matched Heart runes ${s.grace === 0 ? 'not once' : 'only ' + (s.grace === 1 ? 'once' : s.grace + ' times')}. They heal the whole company — match a set every few turns, and always when a foe\u2019s shield shows 1.` });
  }

  // 5. few combos
  const avg = s.combos.length ? s.combos.reduce((a, z) => a + z, 0) / s.combos.length : 0;
  if (s.combos.length >= 3 && avg < 3) {
    tips.push({ w: 2, text: 'Each extra match adds a quarter to every blow. Before you let go, try to line up a second colour on the way.' });
  }

  // 6. bound heroes
  if (heroes.filter((h) => h.bound > 0).length >= 2) {
    tips.push({ w: 1.5, text: 'Your heroes were bound in chains. A bound hero cannot strike: heal and wait it out, or use a power that breaks bonds.' });
  }

  tips.sort((a, z) => z.w - a.w);
  if (!tips.length) tips.push({ w: 0, text: 'Take another road first: every victory teaches your heroes, and a few more levels may be all you need.' });
  return tips.slice(0, 2).map((t) => t.text);
}
