// The heroes of Albryn. Each has a base form and an evolved ("Exalted") form.
// Stats are generated from rarity and role so balance stays coherent; skills are hand-made.
import { EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE, BLIGHT } from '../core/board.js';

const RARITY_BASE = {
  3: { hp: [320, 980], atk: [95, 330], rcv: [20, 62] },
  4: { hp: [400, 1200], atk: [120, 420], rcv: [25, 78] },
  5: { hp: [470, 1420], atk: [140, 500], rcv: [29, 90] },
};
const ROLE = {
  balanced: { hp: 1, atk: 1, rcv: 1 },
  striker: { hp: 0.82, atk: 1.25, rcv: 0.8 },
  guardian: { hp: 1.4, atk: 0.82, rcv: 0.9 },
  healer: { hp: 0.95, atk: 0.8, rcv: 2.0 },
  mystic: { hp: 0.9, atk: 1.08, rcv: 1.25 },
};

export const BASE_MAX_LV = 30;
export const EVO_MAX_LV = 50;

// Stat at a level. Evolved forms start just above the base form's cap and grow ~70% further.
export function heroStats(hero, lv, evolved) {
  const rb = RARITY_BASE[hero.rarity], rm = ROLE[hero.role];
  const out = {};
  for (const s of ['hp', 'atk', 'rcv']) {
    const [lo, hi] = rb[s];
    const m = rm[s] * (hero.mods?.[s] || 1);
    let v;
    if (!evolved) {
      const t = (Math.min(lv, BASE_MAX_LV) - 1) / (BASE_MAX_LV - 1);
      v = lo + (hi - lo) * Math.pow(t, 0.92);
    } else {
      const t = (Math.min(lv, EVO_MAX_LV) - 1) / (EVO_MAX_LV - 1);
      v = hi * 1.06 + hi * 0.68 * Math.pow(t, 0.92);
    }
    out[s] = Math.round(v * m);
  }
  return out;
}

export function xpToNext(lv) {
  return Math.round(30 * Math.pow(lv, 1.55) + 20);
}

export const HEROES = [
  // ───────────── EMBER ─────────────
  {
    id: 'caddoc', element: EMBER, rarity: 4, role: 'balanced', starter: true,
    name: 'Sir Caddoc Emberhelm', title: 'Knight of the Cinder Oath',
    evoName: 'Caddoc, Lord of the Ashen Keep',
    motto: 'I have been burned. I did not go out.',
    lore: 'Third son of a Kharnhold charcoal-burner, Caddoc took the Cinder Oath at fifteen: to stand in the fire so that others need not. The scars along his jaw are the oath\'s seal. He carries his grandfather\'s sword, re-forged nine times, and says each forging taught the blade a new way to bite.',
    evoLore: 'When the Great Forge went dark, Caddoc relit it with his own banner. The smiths of Kharnhold now strike his arms upon their anvils: a helm gules, flames rising, upon a field of ash.',
    leader: { name: 'Oath of Embers', desc: 'Ember heroes: ATK ×2.', atk: [{ t: 'elem', elems: [EMBER], mult: 2 }] },
    evoLeader: { name: 'Oath of the Ashen Keep', desc: 'Ember heroes: ATK ×2.5, HP ×1.3.', hp: { elems: [EMBER], mult: 1.3 }, atk: [{ t: 'elem', elems: [EMBER], mult: 2.5 }] },
    active: { name: 'Kindle the Line', cd: 8, desc: 'Turn Thorn runes into Ember runes.', fx: [{ t: 'convert', from: [THORN], to: EMBER }] },
    evoActive: { name: 'Kindle the Line', cd: 6, desc: 'Turn Thorn runes into Ember runes. Ember ATK ×1.5 for 1 turn.', fx: [{ t: 'convert', from: [THORN], to: EMBER }, { t: 'boost', elems: [EMBER], mult: 1.5, turns: 1 }] },
    art: { head: 'helm', plume: true, garb: 'plate', item: 'sword', skin: 1, hair: '#3a2416', beard: 'short', charge: 'flame', cape: '#7a0b10' },
  },
  {
    id: 'brannoc', element: EMBER, rarity: 3, role: 'striker',
    name: 'Brannoc Ironbellows', title: 'Smith of Kharnhold',
    evoName: 'Brannoc, Master of the Anvil-Choir',
    motto: 'Every song is a hammer if you sing it hard enough.',
    lore: 'Brannoc kept the forty bellows of Kharn singing for thirty winters. He is broad as a hearthstone and twice as warm, and he still hums the old work-chants under his breath while he fights — which his enemies find unsettling.',
    evoLore: 'The anvil-choir of Kharnhold is forty smiths striking in time. Brannoc leads it now, and when they strike together the mountain itself rings like a bell.',
    leader: { name: 'Hearth-Strength', desc: 'Ember heroes: HP ×1.5, ATK ×1.5.', hp: { elems: [EMBER], mult: 1.5 }, atk: [{ t: 'elem', elems: [EMBER], mult: 1.5 }] },
    evoLeader: { name: 'Anvil-Choir', desc: 'Ember heroes: HP ×1.5, ATK ×2.', hp: { elems: [EMBER], mult: 1.5 }, atk: [{ t: 'elem', elems: [EMBER], mult: 2 }] },
    active: { name: 'Anvilfall', cd: 7, desc: 'Deal 12× ATK Ember damage to one foe.', fx: [{ t: 'nuke', mult: 12 }] },
    evoActive: { name: 'Anvilfall', cd: 6, desc: 'Deal 20× ATK Ember damage to one foe, ignoring defense.', fx: [{ t: 'nuke', mult: 20, ignoreDef: true }] },
    art: { head: 'bare', hair: '#6b2a12', hairStyle: 'short', beard: 'full', beardColor: '#8a3a16', garb: 'apron', item: 'hammer', skin: 2, charge: 'anvil' },
  },
  {
    id: 'ysolde', element: EMBER, rarity: 5, role: 'mystic', summon: true,
    name: 'Ysolde Pyrewright', title: 'Witch of the Pyre',
    evoName: 'Ysolde, Saint of the Burning Psalter',
    motto: 'They lit the fire. I only answered it.',
    lore: 'Condemned as a witch in the year of the Dimming, Ysolde was bound to a stake in the market of Cindrel. The fire would not take her. It knelt. She walked from the ashes with a psalter whose pages burn and are never consumed, and she has been reading from it ever since.',
    evoLore: 'The Church of Aurel now calls her a saint, which she finds very funny.',
    leader: { name: 'Seven Fires', desc: 'ATK ×2 at 4 combos, rising to ×4 at 7 combos.', atk: [{ t: 'combo', min: 4, base: 2, step: 0.66, max: 4 }] },
    evoLeader: { name: 'Burning Psalter', desc: 'ATK ×2.5 at 4 combos, rising to ×5 at 7 combos. Ember HP ×1.2.', hp: { elems: [EMBER], mult: 1.2 }, atk: [{ t: 'combo', min: 4, base: 2.5, step: 0.84, max: 5 }] },
    active: { name: 'Pyre Psalm', cd: 10, desc: 'Turn Tide and Gloam runes into Ember runes.', fx: [{ t: 'convert', from: [TIDE, GLOAM], to: EMBER }] },
    evoActive: { name: 'Pyre Psalm', cd: 9, desc: 'Turn Tide and Gloam runes into Ember. Ember ATK ×1.5 for 2 turns.', fx: [{ t: 'convert', from: [TIDE, GLOAM], to: EMBER }, { t: 'boost', elems: [EMBER], mult: 1.5, turns: 2 }] },
    art: { head: 'veil', veilColor: '#2a0a0a', hair: '#c2410c', hairStyle: 'long', garb: 'robe', robe: '#3a0a0e', item: 'book', skin: 0, charge: 'pyre', female: true },
  },
  {
    id: 'torvald', element: EMBER, rarity: 4, role: 'striker', summon: true,
    name: 'Torvald Ashborn', title: 'The Cinder-Wolf',
    evoName: 'Torvald, Wolf of the Last Hearth',
    motto: 'Bleed me. I burn hotter.',
    lore: 'A northern mercenary who fought for three kings and buried two of them. Torvald wears the pelt of a cinder hound he strangled with his bare hands, and it still smoulders when he is angry. He is nearly always angry.',
    evoLore: 'He swore no oath to the Concord. He simply never left.',
    leader: { name: 'Blood and Cinder', desc: 'ATK ×3 while HP is below 50%. Otherwise ×1.5.', atk: [{ t: 'hpBelow', pct: 0.5, mult: 3, elseMult: 1.5 }] },
    evoLeader: { name: 'Last Hearth', desc: 'ATK ×3.5 while HP is below 50%. Otherwise ×2.', atk: [{ t: 'hpBelow', pct: 0.5, mult: 3.5, elseMult: 2 }] },
    active: { name: 'Rally of Ash', cd: 12, desc: 'All heroes ATK ×2 for 1 turn.', fx: [{ t: 'boost', elems: 'all', mult: 2, turns: 1 }] },
    evoActive: { name: 'Rally of Ash', cd: 10, desc: 'All heroes ATK ×2.5 for 1 turn.', fx: [{ t: 'boost', elems: 'all', mult: 2.5, turns: 1 }] },
    art: { head: 'pelt', hair: '#d8c8a0', hairStyle: 'long', beard: 'full', beardColor: '#cdb98a', garb: 'mail', item: 'axe', skin: 1, charge: 'wolf' },
  },
  // ───────────── TIDE ─────────────
  {
    id: 'maelis', element: TIDE, rarity: 4, role: 'healer', starter: true,
    name: 'Maelis Tidecaller', title: 'Priestess of Saint Mere',
    evoName: 'Maelis, Mother of the Mere',
    motto: 'The sea gives back. Be patient with it.',
    lore: 'Maelis was a novice in the Drowned Abbey when the bells began to ring on their own. She fled the flooding cloisters with a single silver bell and the Abbess\'s last words: "Do not let them forget the song." She does not yet know what the song is.',
    evoLore: 'She learned it. It is the sound the tide makes when it turns.',
    leader: { name: 'Tidecall', desc: 'Tide heroes: ATK ×2.', atk: [{ t: 'elem', elems: [TIDE], mult: 2 }] },
    evoLeader: { name: 'Mother of the Mere', desc: 'Tide heroes: ATK ×2.5. RCV ×1.5.', rcv: 1.5, atk: [{ t: 'elem', elems: [TIDE], mult: 2.5 }] },
    active: { name: 'Mercy of the Mere', cd: 9, desc: 'Heal 30% HP and lift all binds.', fx: [{ t: 'heal', pct: 0.3 }, { t: 'unbind' }] },
    evoActive: { name: 'Mercy of the Mere', cd: 7, desc: 'Heal 40% HP, lift binds, turn Blight into Grace.', fx: [{ t: 'heal', pct: 0.4 }, { t: 'unbind' }, { t: 'convert', from: [BLIGHT], to: GRACE }] },
    art: { head: 'wimple', veilColor: '#1a3f8a', garb: 'habit', robe: '#132c66', item: 'bell', skin: 0, charge: 'wave', female: true },
  },
  {
    id: 'corvane', element: TIDE, rarity: 3, role: 'guardian',
    name: 'Corvane the Salt-Knight', title: 'Sworn of the Gullwrack',
    evoName: 'Corvane, Bulwark of the Saltglass',
    motto: 'The cliff does not argue with the wave.',
    lore: 'The Salt-Knights guard the Saltglass Coast against things that crawl out of the sea at low tide. Corvane is the last of them. His shield is a slab of storm-glass from the beach itself, and three hundred years of lightning are trapped inside it.',
    evoLore: 'He rebuilt the order with fishermen, widows and one very determined gull.',
    leader: { name: 'Steadfast', desc: 'Damage taken −25%. HP ×1.3.', dr: 0.25, hp: { elems: 'all', mult: 1.3 } },
    evoLeader: { name: 'Bulwark', desc: 'Damage taken −35%. HP ×1.4. Tide ATK ×1.5.', dr: 0.35, hp: { elems: 'all', mult: 1.4 }, atk: [{ t: 'elem', elems: [TIDE], mult: 1.5 }] },
    active: { name: 'Saltglass Aegis', cd: 10, desc: 'Damage taken −50% for 3 turns.', fx: [{ t: 'shield', pct: 0.5, turns: 3 }] },
    evoActive: { name: 'Saltglass Aegis', cd: 8, desc: 'Damage taken −60% for 3 turns.', fx: [{ t: 'shield', pct: 0.6, turns: 3 }] },
    art: { head: 'greathelm', garb: 'plate', item: 'shield', skin: 1, charge: 'tower', cape: '#0a2470' },
  },
  {
    id: 'isolt', element: TIDE, rarity: 5, role: 'mystic', summon: true,
    name: 'Isolt of the Ninth Wave', title: 'Daughter of the Deep',
    evoName: 'Isolt, Queen Beneath',
    motto: 'Every ninth wave is mine.',
    lore: 'Sailors say every ninth wave is larger than the rest. Isolt was born from one, washed onto the Saltglass in a caul of kelp. She speaks to the tide as to an old, unreliable friend, and it mostly listens.',
    evoLore: 'Beneath the waves lies a drowned kingdom older than the Concord. It has had no queen for a thousand years.',
    leader: { name: 'Undertow', desc: 'ATK ×2.5 when 3 elements are matched.', atk: [{ t: 'colors', n: 3, mult: 2.5 }] },
    evoLeader: { name: 'Queen Beneath', desc: 'ATK ×3.5 when 3 elements are matched. HP ×1.2.', hp: { elems: 'all', mult: 1.2 }, atk: [{ t: 'colors', n: 3, mult: 3.5 }] },
    active: { name: 'Ninth Wave', cd: 14, desc: 'Change the whole board to Tide, Ember and Grace runes.', fx: [{ t: 'board', kinds: [TIDE, EMBER, GRACE] }] },
    evoActive: { name: 'Ninth Wave', cd: 12, desc: 'Change the whole board to Tide, Ember and Grace runes.', fx: [{ t: 'board', kinds: [TIDE, EMBER, GRACE] }] },
    art: { head: 'circlet', hair: '#1b3a5c', hairStyle: 'long', garb: 'robe', robe: '#0d3a5e', item: 'trident', skin: 0, charge: 'wave', female: true },
  },
  {
    id: 'dunmore', element: TIDE, rarity: 4, role: 'balanced',
    name: 'Dunmore the Ferryman', title: 'Pilot of the Last Crossing',
    evoName: 'Dunmore, Who Rows Against the Tide',
    motto: 'Two coins. One for the crossing. One for the coming back.',
    lore: 'Dunmore has ferried the dead across the Mere since before anyone alive can remember. He is not dead himself — or so he insists — but he has the patience of something that has had a very long time to practise.',
    evoLore: 'For the first time in seven hundred years, Dunmore has turned his boat around.',
    leader: { name: 'Slow Water', desc: 'Move time +2s. All ATK ×1.5.', time: 2, atk: [{ t: 'elem', elems: 'all', mult: 1.5 }] },
    evoLeader: { name: 'Against the Tide', desc: 'Move time +2.5s. All ATK ×2.', time: 2.5, atk: [{ t: 'elem', elems: 'all', mult: 2 }] },
    active: { name: 'Toll of Passage', cd: 9, desc: 'Delay all foes by 2 turns.', fx: [{ t: 'delay', turns: 2 }] },
    evoActive: { name: 'Toll of Passage', cd: 8, desc: 'Delay all foes by 3 turns.', fx: [{ t: 'delay', turns: 3 }] },
    art: { head: 'hood', veilColor: '#1d2a3f', beard: 'long', beardColor: '#c8c8c0', garb: 'cloak', robe: '#1d2a3f', item: 'oar', skin: 1, charge: 'boat' },
  },
  // ───────────── THORN ─────────────
  {
    id: 'wren', element: THORN, rarity: 4, role: 'striker', starter: true,
    name: 'Wren of Hollin', title: 'Bowyer of the Greenmarch',
    evoName: 'Wren, Warden of the Greenmarch',
    motto: 'I miss nothing twice.',
    lore: 'Raised by the hermit-wardens of Hollin Vale, Wren learned to shoot before she learned to read — and has seen no reason to finish learning to read. Her bow is strung with the hair of a white stag, freely given.',
    evoLore: 'The Green Warden turned Briar-King. Someone had to take up his horn.',
    leader: { name: 'Greenmarch', desc: 'Thorn heroes: ATK ×2.', atk: [{ t: 'elem', elems: [THORN], mult: 2 }] },
    evoLeader: { name: 'Warden\'s Horn', desc: 'Thorn heroes: ATK ×2.5, HP ×1.2.', hp: { elems: [THORN], mult: 1.2 }, atk: [{ t: 'elem', elems: [THORN], mult: 2.5 }] },
    active: { name: 'Briar Volley', cd: 8, desc: 'Deal 6× ATK Thorn damage to all foes.', fx: [{ t: 'nuke', mult: 6, all: true }] },
    evoActive: { name: 'Briar Volley', cd: 7, desc: 'Deal 10× ATK Thorn damage to all foes.', fx: [{ t: 'nuke', mult: 10, all: true }] },
    art: { head: 'hood', veilColor: '#1f5a2a', hair: '#8a5a2b', hairStyle: 'braid', garb: 'leather', item: 'bow', skin: 0, charge: 'stag', female: true },
  },
  {
    id: 'bramwell', element: THORN, rarity: 3, role: 'healer',
    name: 'Old Bramwell', title: 'Hermit of the Mossgate',
    evoName: 'Bramwell, the Green Abbot',
    motto: 'Sit. Have some soup. The forest will wait.',
    lore: 'Bramwell has lived in a hollow oak beside the Mossgate Road for fifty years, feeding pilgrims and binding their blisters. Birds nest in his beard. He claims this is a mutually agreed arrangement.',
    evoLore: 'The Briar Cathedral has an abbot again, and its doors are never shut.',
    leader: { name: 'Hermit\'s Hearth', desc: 'HP ×1.5. Heal 1× RCV after every turn.', hp: { elems: 'all', mult: 1.5 }, regen: 1 },
    evoLeader: { name: 'Green Abbey', desc: 'HP ×1.6, RCV ×1.5. Heal 2× RCV each turn. Thorn ATK ×1.5.', hp: { elems: 'all', mult: 1.6 }, rcv: 1.5, regen: 2, atk: [{ t: 'elem', elems: [THORN], mult: 1.5 }] },
    active: { name: 'Root and Rain', cd: 6, desc: 'Turn Gloam runes into Grace runes.', fx: [{ t: 'convert', from: [GLOAM], to: GRACE }] },
    evoActive: { name: 'Root and Rain', cd: 5, desc: 'Turn Gloam and Blight runes into Grace runes.', fx: [{ t: 'convert', from: [GLOAM, BLIGHT], to: GRACE }] },
    art: { head: 'bare', hair: '#d8d8cc', hairStyle: 'bald', beard: 'long', beardColor: '#e2e2d6', garb: 'robe', robe: '#4a3a1e', item: 'staff', skin: 1, charge: 'oak' },
  },
  {
    id: 'gerda', element: THORN, rarity: 4, role: 'guardian',
    name: 'Gerda Oakhewn', title: 'Woodward of the Vale',
    evoName: 'Gerda, Oak of the Vale',
    motto: 'I fell trees. I can fell you.',
    lore: 'Woodwards are sworn to cut only what the forest offers. For twenty years Gerda kept that oath. When the Briar-King\'s thorns took her village, she sharpened her axe and decided the forest had offered quite a lot.',
    evoLore: 'Her shield is cut from the heart of the Briar-King\'s own tree, and it is still growing.',
    leader: { name: 'Heartwood', desc: 'HP ×1.5. Thorn heroes: ATK ×2.', hp: { elems: 'all', mult: 1.5 }, atk: [{ t: 'elem', elems: [THORN], mult: 2 }] },
    evoLeader: { name: 'Oak of the Vale', desc: 'HP ×1.8. Thorn heroes: ATK ×2.25.', hp: { elems: 'all', mult: 1.8 }, atk: [{ t: 'elem', elems: [THORN], mult: 2.25 }] },
    active: { name: 'Fell the Tide', cd: 7, desc: 'Turn Tide runes into Thorn runes.', fx: [{ t: 'convert', from: [TIDE], to: THORN }] },
    evoActive: { name: 'Fell the Tide', cd: 6, desc: 'Turn Tide and Radiance runes into Thorn runes.', fx: [{ t: 'convert', from: [TIDE, RADIANCE], to: THORN }] },
    art: { head: 'bare', hair: '#c9a24a', hairStyle: 'braids', garb: 'mail', item: 'axe', skin: 1, charge: 'oak', female: true },
  },
  {
    id: 'aldren', element: THORN, rarity: 5, role: 'striker', summon: true,
    name: 'Sir Aldren of the Wild Hunt', title: 'The Antlered Knight',
    evoName: 'Aldren, Master of the Wild Hunt',
    motto: 'When the horn sounds, run.',
    lore: 'On winter nights the Wild Hunt rides above the Greenmarch, and anyone who hears its horn must join it or be hunted. Aldren heard the horn as a boy and chose to ride. He has not been warm since.',
    evoLore: 'Now he leads it. The Hunt rides for the Concord, and it is very, very hungry.',
    leader: { name: 'The Hunt Rides', desc: 'Thorn ATK ×3 when 2+ Thorn groups are matched; ×1.5 otherwise.', atk: [{ t: 'groups', kind: THORN, n: 2, mult: 3, elseMult: 1.5, elems: [THORN] }] },
    evoLeader: { name: 'Master of the Hunt', desc: 'Thorn ATK ×4 when 2+ Thorn groups are matched; ×2 otherwise. Move time +1s.', time: 1, atk: [{ t: 'groups', kind: THORN, n: 2, mult: 4, elseMult: 2, elems: [THORN] }] },
    active: { name: 'Horn of the Hunt', cd: 12, desc: 'Thorn ATK ×2.5 for 2 turns. Move time +2s for 2 turns.', fx: [{ t: 'boost', elems: [THORN], mult: 2.5, turns: 2 }, { t: 'time', secs: 2, turns: 2 }] },
    evoActive: { name: 'Horn of the Hunt', cd: 10, desc: 'Thorn ATK ×3 for 2 turns. Move time +3s for 2 turns.', fx: [{ t: 'boost', elems: [THORN], mult: 3, turns: 2 }, { t: 'time', secs: 3, turns: 2 }] },
    art: { head: 'antlerhelm', garb: 'plate', item: 'spear', skin: 1, charge: 'stag', cape: '#0b4019' },
  },
  // ───────────── RADIANCE ─────────────
  {
    id: 'anselm', element: RADIANCE, rarity: 3, role: 'healer', starter: true,
    name: 'Brother Anselm', title: 'Illuminator of the Chronicle',
    evoName: 'Anselm, the Illuminator',
    motto: 'If it is not written, it did not happen. So I write.',
    lore: 'A scribe of the Sunspire scriptorium, Anselm was copying the Concord Chronicle when the ink in his well turned black and would not take gold. He took it as a sign. He took also a quill, a lantern, and you — and set out to write the last chapter himself.',
    evoLore: 'His margins are full of little drawings of the heroes. They are not flattering. They are accurate.',
    leader: { name: 'Gilded Margin', desc: 'RCV ×2. HP ×1.2.', rcv: 2, hp: { elems: 'all', mult: 1.2 } },
    evoLeader: { name: 'Illumination', desc: 'RCV ×2.5. HP ×1.3. Radiance ATK ×1.5. Move time +1s.', rcv: 2.5, time: 1, hp: { elems: 'all', mult: 1.3 }, atk: [{ t: 'elem', elems: [RADIANCE], mult: 1.5 }] },
    active: { name: 'Illuminate', cd: 7, desc: 'Move time +3s for 2 turns. Heal 15% HP.', fx: [{ t: 'time', secs: 3, turns: 2 }, { t: 'heal', pct: 0.15 }] },
    evoActive: { name: 'Illuminate', cd: 6, desc: 'Move time +4s for 2 turns. Heal 25% HP.', fx: [{ t: 'time', secs: 4, turns: 2 }, { t: 'heal', pct: 0.25 }] },
    art: { head: 'tonsure', hair: '#7a5a3a', garb: 'habit', robe: '#5a3e22', item: 'quill', skin: 0, charge: 'lamp' },
  },
  {
    id: 'aurelia', element: RADIANCE, rarity: 5, role: 'balanced', summon: true,
    name: 'Lady Aurelia', title: 'Paladin of the Sunspire',
    evoName: 'Aurelia, Dawnbringer',
    motto: 'Five crowns. One concord.',
    lore: 'Last heir of the Lamp-Kings, Aurelia renounced the High Throne to serve as a common paladin of the Sunspire. She believes the Concord was never meant to be ruled from one city, and she has said so, loudly, to several archbishops.',
    evoLore: 'At the Eclipse Throne she will carry all five banners at once.',
    leader: { name: 'Concord of Crowns', desc: 'ATK ×3 when all five elements are matched. HP ×1.2.', hp: { elems: 'all', mult: 1.2 }, atk: [{ t: 'colors', n: 5, mult: 3 }] },
    evoLeader: { name: 'Dawn of Five', desc: 'ATK ×4.5 when all five elements are matched, ×2 with four. HP ×1.3.', hp: { elems: 'all', mult: 1.3 }, atk: [{ t: 'colors', n: 5, mult: 4.5, n2: 4, mult2: 2 }] },
    active: { name: 'Dawnbreak', cd: 11, desc: 'Turn Gloam into Radiance. Radiance ATK ×2 for 2 turns.', fx: [{ t: 'convert', from: [GLOAM], to: RADIANCE }, { t: 'boost', elems: [RADIANCE], mult: 2, turns: 2 }] },
    evoActive: { name: 'Five Banners', cd: 12, desc: 'Change the board to all five elements and Grace.', fx: [{ t: 'board', kinds: [EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE] }] },
    art: { head: 'crownhelm', hair: '#e8c46a', hairStyle: 'long', garb: 'plate', item: 'sword', skin: 0, charge: 'sun', female: true, cape: '#f4e4b0' },
  },
  {
    id: 'orla', element: RADIANCE, rarity: 4, role: 'mystic',
    name: 'Sister Orla', title: 'Bellringer of Aurel',
    evoName: 'Orla, Carillon Saint',
    motto: 'A bell does not ask permission to be heard.',
    lore: 'Orla rang the great bells of the Sunspire for nine years without missing a single hour. She is mostly deaf now, which she says is a mercy, and she can break a ward of binding with one clean stroke of her hand-bell.',
    evoLore: 'The forty-nine bells of the Belfry each have a name. She has given them all new ones.',
    leader: { name: 'Matins', desc: 'Radiance heroes: ATK ×2.', atk: [{ t: 'elem', elems: [RADIANCE], mult: 2 }] },
    evoLeader: { name: 'Carillon', desc: 'Radiance heroes: ATK ×2.5, RCV ×1.3.', rcv: 1.3, atk: [{ t: 'elem', elems: [RADIANCE], mult: 2.5 }] },
    active: { name: 'Sanctus', cd: 8, desc: 'Shatter foes\' wards. Lift binds. Heal 10% HP.', fx: [{ t: 'breakWard' }, { t: 'unbind' }, { t: 'heal', pct: 0.1 }] },
    evoActive: { name: 'Sanctus', cd: 6, desc: 'Shatter wards, lift binds, heal 20%, purge Blight to Radiance.', fx: [{ t: 'breakWard' }, { t: 'unbind' }, { t: 'heal', pct: 0.2 }, { t: 'convert', from: [BLIGHT], to: RADIANCE }] },
    art: { head: 'wimple', veilColor: '#f2ead4', garb: 'habit', robe: '#e8dcc0', item: 'bell', skin: 1, charge: 'bell', female: true },
  },
  {
    id: 'godric', element: RADIANCE, rarity: 4, role: 'striker',
    name: 'Godric the Lantern-Bearer', title: 'Pilgrim-Guard of the Stair',
    evoName: 'Godric, Lantern of the Ten Thousand Steps',
    motto: 'Climb. I will light the next step.',
    lore: 'The Pilgrim Stair has ten thousand steps, and Godric has carried pilgrims up all of them, some more than once. His lantern holds a coal from the first fire of the Sunspire, and its light can pierce any armour.',
    evoLore: 'Every pilgrim he ever carried lit a candle for him. All of them, the same night.',
    leader: { name: 'Pilgrim\'s Light', desc: 'All ATK ×1.5. HP ×1.2. Move time +1s.', time: 1, hp: { elems: 'all', mult: 1.2 }, atk: [{ t: 'elem', elems: 'all', mult: 1.5 }] },
    evoLeader: { name: 'Ten Thousand Steps', desc: 'All ATK ×2. HP ×1.3. Move time +1.5s.', time: 1.5, hp: { elems: 'all', mult: 1.3 }, atk: [{ t: 'elem', elems: 'all', mult: 2 }] },
    active: { name: 'Sunlance', cd: 9, desc: 'Deal 15× ATK Radiance damage to one foe, ignoring defense.', fx: [{ t: 'nuke', mult: 15, ignoreDef: true }] },
    evoActive: { name: 'Sunlance', cd: 8, desc: 'Deal 25× ATK Radiance damage to one foe, ignoring defense.', fx: [{ t: 'nuke', mult: 25, ignoreDef: true }] },
    art: { head: 'kettle', beard: 'short', beardColor: '#5a3a1a', hair: '#5a3a1a', garb: 'mail', item: 'lantern', skin: 2, charge: 'lantern' },
  },
  // ───────────── GLOAM ─────────────
  {
    id: 'morrow', element: GLOAM, rarity: 4, role: 'balanced',
    name: 'Morrow the Grave-Warden', title: 'Keeper of the Barrow-Keys',
    evoName: 'Morrow, Keeper of the Last Door',
    motto: 'Rest. I have the keys.',
    lore: 'The Grave-Wardens of the Barrowmark tend the sleeping dead and see that they stay sleeping. Morrow carries the ninety keys of the Ashen Barrow on a chain about her waist, and she knows every lock by its sound.',
    evoLore: 'There is a ninety-first key. She has never told anyone what it opens.',
    leader: { name: 'Barrow-Keys', desc: 'Gloam heroes: ATK ×2.', atk: [{ t: 'elem', elems: [GLOAM], mult: 2 }] },
    evoLeader: { name: 'Last Door', desc: 'Gloam heroes: ATK ×2.5, HP ×1.3.', hp: { elems: [GLOAM], mult: 1.3 }, atk: [{ t: 'elem', elems: [GLOAM], mult: 2.5 }] },
    active: { name: 'Last Rites', cd: 10, desc: 'All foes lose 20% of their current HP.', fx: [{ t: 'gravity', pct: 0.2 }] },
    evoActive: { name: 'Last Rites', cd: 9, desc: 'All foes lose 30% of their current HP.', fx: [{ t: 'gravity', pct: 0.3 }] },
    art: { head: 'hood', veilColor: '#2a1440', hair: '#e8e0f0', hairStyle: 'long', garb: 'cloak', robe: '#2a1440', item: 'keys', skin: 0, charge: 'key', female: true },
  },
  {
    id: 'vespertine', element: GLOAM, rarity: 5, role: 'striker', summon: true,
    name: 'Nyx Vespertine', title: 'The Moth-Witch',
    evoName: 'Vespertine, Lady of Ten Thousand Moths',
    motto: 'Every light draws something.',
    lore: 'The moths of the Fen came to Nyx as a child and never left. They whisper what they have seen at every candle in Albryn, and so Nyx knows a great many secrets — including several about the Moth Queen, who was once her teacher.',
    evoLore: 'The Moth Queen\'s court has a new mistress. Its moths fly toward the dawn now.',
    leader: { name: 'Mothlight', desc: 'Gloam heroes: ATK ×3. Move time −1s.', time: -1, atk: [{ t: 'elem', elems: [GLOAM], mult: 3 }] },
    evoLeader: { name: 'Ten Thousand Wings', desc: 'Gloam heroes: ATK ×3.5, HP ×1.2. Move time −0.5s.', time: -0.5, hp: { elems: [GLOAM], mult: 1.2 }, atk: [{ t: 'elem', elems: [GLOAM], mult: 3.5 }] },
    active: { name: 'Night\'s Mantle', cd: 9, desc: 'Turn Ember and Radiance runes into Gloam runes.', fx: [{ t: 'convert', from: [EMBER, RADIANCE], to: GLOAM }] },
    evoActive: { name: 'Night\'s Mantle', cd: 8, desc: 'Turn Ember and Radiance into Gloam. Gloam ATK ×1.5 for 2 turns.', fx: [{ t: 'convert', from: [EMBER, RADIANCE], to: GLOAM }, { t: 'boost', elems: [GLOAM], mult: 1.5, turns: 2 }] },
    art: { head: 'mothhood', hair: '#1a1028', hairStyle: 'long', garb: 'robe', robe: '#1e0d33', item: 'staff', skin: 0, charge: 'moth', female: true, wings: 'moth' },
  },
  {
    id: 'hob', element: GLOAM, rarity: 4, role: 'mystic',
    name: 'Hob the Hollow Fool', title: 'Jester of the Hollow Court',
    evoName: 'Hob, Fool Who Mocked the Wyrm',
    motto: 'Laugh! It confuses them.',
    lore: 'Hob was jester to the Hollow Court of the Barrowmark, whose king has been dead for three hundred years. The court did not notice. Hob did, and left, taking the king\'s dice. They are loaded. Nobody is sure which way.',
    evoLore: 'He told Vharos a joke once. The wyrm has been trying to work it out ever since.',
    leader: { name: 'Mummer\'s Luck', desc: 'All ATK ×2.5 at 5+ combos.', atk: [{ t: 'combo', min: 5, base: 2.5, step: 0, max: 2.5 }] },
    evoLeader: { name: 'Wyrm-Mocker', desc: 'All ATK ×2 at 4 combos, ×3.5 at 6+. HP ×1.2.', hp: { elems: 'all', mult: 1.2 }, atk: [{ t: 'combo', min: 4, base: 2, step: 0.75, max: 3.5 }] },
    active: { name: 'Fool\'s Shuffle', cd: 5, desc: 'Reshuffle every rune. Delay foes by 1 turn.', fx: [{ t: 'shuffle' }, { t: 'delay', turns: 1 }] },
    evoActive: { name: 'Fool\'s Shuffle', cd: 4, desc: 'Reshuffle every rune, purge Blight. Delay foes by 1 turn.', fx: [{ t: 'shuffle', purge: true }, { t: 'delay', turns: 1 }] },
    art: { head: 'jester', garb: 'motley', item: 'dice', skin: 0, charge: 'dice' },
  },
  {
    id: 'hallow', element: GLOAM, rarity: 3, role: 'guardian',
    name: 'Ser Hallow the Unburied', title: 'Knight of the Fallen Banner',
    evoName: 'Ser Hallow, Who Would Not Lie Down',
    motto: 'I died once. It did not take.',
    lore: 'Ser Hallow fell at the Siege of Kharnhold six hundred years ago and was buried with full honours. He woke in a forge-prison under the mountain last spring, entirely unsure why, with his oath to the Concord still ringing in his ears.',
    evoLore: 'He has decided that the reason is: unfinished business.',
    leader: { name: 'Unburied', desc: 'Gloam heroes: HP ×1.5, ATK ×1.5.', hp: { elems: [GLOAM], mult: 1.5 }, atk: [{ t: 'elem', elems: [GLOAM], mult: 1.5 }] },
    evoLeader: { name: 'Would Not Lie Down', desc: 'Gloam heroes: HP ×1.8, ATK ×2. Damage taken −15%.', dr: 0.15, hp: { elems: [GLOAM], mult: 1.8 }, atk: [{ t: 'elem', elems: [GLOAM], mult: 2 }] },
    active: { name: 'Grim Resolve', cd: 8, desc: 'Deal 10× ATK Gloam damage to one foe. Lift binds.', fx: [{ t: 'nuke', mult: 10 }, { t: 'unbind' }] },
    evoActive: { name: 'Grim Resolve', cd: 7, desc: 'Deal 18× ATK Gloam damage to one foe. Lift binds. −30% damage for 1 turn.', fx: [{ t: 'nuke', mult: 18 }, { t: 'unbind' }, { t: 'shield', pct: 0.3, turns: 1 }] },
    art: { head: 'barbute', garb: 'plate', item: 'sword', skin: 3, charge: 'skull', cape: '#24093f' },
  },
];

export const HERO_BY_ID = Object.fromEntries(HEROES.map((h) => [h.id, h]));

// Evolution reagents. Element shards drop from that element's foes; Wellspring Hearts from region bosses.
export const ITEMS = {
  shard_ember: { name: 'Ember Shard', desc: 'A splinter of red glass, warm to the touch.', element: EMBER },
  shard_tide: { name: 'Tide Shard', desc: 'Blue glass that smells faintly of the sea.', element: TIDE },
  shard_thorn: { name: 'Thorn Shard', desc: 'Green glass with a living root inside.', element: THORN },
  shard_radiance: { name: 'Radiance Shard', desc: 'Gold glass. It hums at dawn.', element: RADIANCE },
  shard_gloam: { name: 'Gloam Shard', desc: 'Violet glass, cool as a grave-stone.', element: GLOAM },
  heart: { name: 'Wellspring Heart', desc: 'A drop of a Wellspring, made solid. Needed for every Exaltation.' },
  tome: { name: 'Tome of Deeds', desc: 'A chronicle of past battles. Reading one grants a hero experience worth half your greatest deed.' },
  sigil: { name: 'Chapel Sigil', desc: 'A token of the Concord. Five summon a hero at the Chapel of Saints.' },
};

export const SHARD_KEYS = ['shard_ember', 'shard_tide', 'shard_thorn', 'shard_radiance', 'shard_gloam'];

export function evoCost(hero) {
  const n = hero.rarity === 3 ? 4 : hero.rarity === 4 ? 6 : 8;
  return { [SHARD_KEYS[hero.element]]: n, heart: 1 };
}
