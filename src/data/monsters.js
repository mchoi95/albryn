// The bestiary of Albryn. Stats are relative factors; dungeons scale them by tier.
// ai: preempt (on appear), cycle (repeating), triggers (hp thresholds, once).
import { EMBER, TIDE, THORN, RADIANCE, GLOAM, GRACE, BLIGHT } from '../core/board.js';

const atk = (mult = 1, name = null) => ({ t: 'attack', mult, name });

export const MONSTERS = {
  // ─────────────── THORN — the Greenmarch ───────────────
  briarling: {
    name: 'Briarling', element: THORN, hp: 0.7, atk: 0.7, def: 0, cd: 1,
    art: { arch: 'plant', variant: 0 },
    lore: 'Where a pilgrim dies on the Mossgate Road, a briarling grows. They are small, curious, and want very badly to be carried.',
    ai: { cycle: [atk(1, 'Thorn Prick')] },
  },
  hollin_wolf: {
    name: 'Hollin Wolf', element: THORN, hp: 1, atk: 1, def: 0, cd: 2,
    art: { arch: 'beast', variant: 'wolf' },
    lore: 'Grey-green wolves whose pelts take root in winter. A Hollin wolf that lies still long enough becomes a hedge.',
    ai: { cycle: [atk(1, 'Bite'), atk(1.4, 'Pack Lunge')] },
  },
  mossback: {
    name: 'Mossback Toad', element: THORN, hp: 1.6, atk: 0.8, def: 0.5, cd: 3,
    art: { arch: 'toad', variant: 0 },
    lore: 'Old as the oaks and nearly as large. Mossback toads sleep for a century and wake hungry. Do not sit on a mossy boulder in Hollin Vale.',
    ai: { cycle: [atk(1.6, 'Tongue Lash'), { t: 'blight', n: 3, name: 'Bog Spit' }] },
  },
  wodewose: {
    name: 'Wodewose', element: THORN, hp: 1.3, atk: 1.2, def: 0.3, cd: 2,
    art: { arch: 'humanoid', variant: 'wodewose' },
    lore: 'The wild men of the wood, furred and bark-skinned, who were men once and chose otherwise. They carry clubs of living ash and remember the names of every tree they have ever climbed.',
    ai: { preempt: { t: 'bind', n: 1, turns: 1, name: 'Ambush' }, cycle: [atk(1, 'Club'), atk(1.3, 'Wild Howl')] },
  },
  antlered: {
    name: 'The Antlered', element: THORN, hp: 2.2, atk: 1.3, def: 0.5, cd: 2,
    art: { arch: 'beast', variant: 'stag' },
    lore: 'A white hart with a crown of thorns and no shadow. The Antlered is what the Green Warden\'s hunting-hounds saw last.',
    ai: { cycle: [atk(1.2, 'Gore'), { t: 'bind', n: 1, turns: 2, mult: 0.5, name: 'Thornbind' }, atk(1.8, 'Trample')] },
  },
  briar_king: {
    name: 'The Briar-King', element: THORN, hp: 12, atk: 1.6, def: 1, cd: 2, boss: true, size: 1.35,
    title: 'Once the Green Warden, Lord of Hollin',
    art: { arch: 'treant', variant: 'king' },
    lore: 'Aldwin, Warden of the Greenmarch, kept the Thorn Wellspring for forty years. When it soured he drank from it to save the forest, and the forest kept him. He is the oldest tree in Hollin now, and he wears his crown of thorns on the inside.',
    ai: {
      preempt: { t: 'bind', n: 1, turns: 2, name: 'Bramble Snare' },
      cycle: [atk(1, 'Bough Sweep'), { t: 'attack', mult: 0.45, hits: 3, name: 'Thorn Volley' }, atk(1.3, 'Root Crush')],
      triggers: [
        { hpBelow: 0.5, act: { t: 'convert', from: [EMBER, TIDE], to: THORN, name: 'Wild Overgrowth', mult: 0.6 } },
        { hpBelow: 0.2, act: { t: 'enrage', mult: 1.6, turns: 3, name: 'The Forest Wakes' } },
      ],
    },
  },

  // ─────────────── TIDE — the Saltglass Coast ───────────────
  wrack_crab: {
    name: 'Wrack-Crab', element: TIDE, hp: 1.1, atk: 0.9, def: 1.6, cd: 2,
    art: { arch: 'crab', variant: 0 },
    lore: 'They wear the shells of drowned bells and ring faintly as they scuttle. A Wrack-Crab\'s shell turns most blows aside; strike it hard, or not at all.',
    ai: { cycle: [atk(1, 'Pinch'), atk(1.2, 'Shell Ram')] },
  },
  merrow: {
    name: 'Merrow', element: TIDE, hp: 1.1, atk: 1.15, def: 0.3, cd: 2,
    art: { arch: 'humanoid', variant: 'merrow' },
    lore: 'Sea-folk with red caps of woven kelp. They trade with fishermen in good years and drown them in bad ones. This has been a very bad year.',
    ai: { cycle: [atk(1, 'Trident'), { t: 'haste', secs: 1, turns: 2, name: 'Undertow Song', mult: 0.6 }] },
  },
  lamprey: {
    name: 'Abbey Lamprey', element: TIDE, hp: 1.3, atk: 1.25, def: 0.2, cd: 1,
    art: { arch: 'serpent', variant: 'eel' },
    lore: 'The monks bred them in the cloister fishponds for Lent. When the sea came in, the lampreys grew. And grew.',
    ai: { cycle: [atk(0.9, 'Latch'), atk(0.9, 'Latch'), atk(1.5, 'Drain')] },
  },
  bell_jelly: {
    name: 'Bell-Jelly', element: TIDE, hp: 1.4, atk: 0.8, def: 0, cd: 2,
    art: { arch: 'jelly', variant: 0 },
    lore: 'Pale drifting bells of flesh that toll as they pulse. Their sting does little, but their tolling dulls the mind and slows the hand.',
    ai: { preempt: { t: 'haste', secs: 1.5, turns: 2, name: 'Toll of Drowsing' }, cycle: [atk(1, 'Sting'), { t: 'heal', pct: 0.2, name: 'Mend' }] },
  },
  drowned_monk: {
    name: 'Drowned Brother', element: TIDE, hp: 1.6, atk: 1.2, def: 0.6, cd: 2,
    art: { arch: 'wraith', variant: 'monk' },
    lore: 'They still keep the hours. At Lauds and Vespers they rise from the flooded choir and chant, water pouring from their mouths, and anything living in the nave is invited to join them.',
    ai: { cycle: [atk(1, 'Psalm of Salt'), { t: 'ward', combos: 4, turns: 2, name: 'Vow of Silence' }, atk(1.5, 'Undertow')] },
  },
  abbess: {
    name: 'Abbess Merrowyn', element: TIDE, hp: 13, atk: 1.6, def: 1, cd: 2, boss: true, size: 1.3,
    title: 'The Drowned, Mother of the Flooded Choir',
    art: { arch: 'abbess', variant: 0 },
    lore: 'She rang the Abbey\'s great bell to warn the coast when the sea rose, and kept ringing as the water reached her waist, her chin, her eyes. She is ringing still. The bell is beneath the sea now, and so is she, and the sound carries a very long way.',
    ai: {
      preempt: { t: 'haste', secs: 2, turns: 3, name: 'Tolling of the Drowned Bell' },
      cycle: [atk(1, 'Brine Lash'), atk(1.2, 'Tidal Censure'), { t: 'blight', n: 4, mult: 0.6, name: 'Salt Tears' }],
      triggers: [
        { hpBelow: 0.6, act: { t: 'ward', combos: 6, turns: 3, name: 'Choir of the Drowned' } },
        { hpBelow: 0.3, act: { t: 'heal', pct: 0.15, name: 'Requiem' } },
      ],
    },
  },

  // ─────────────── EMBER — the Cinder Marches ───────────────
  cinder_hound: {
    name: 'Cinder Hound', element: EMBER, hp: 1, atk: 1.2, def: 0.2, cd: 2,
    art: { arch: 'beast', variant: 'hound' },
    lore: 'Bred by the smiths to guard the forge-gates; their bones are iron, their blood is slag. They cannot be fed, only stoked.',
    ai: { cycle: [atk(1, 'Scorch Bite'), atk(1.5, 'Ashen Pounce')] },
  },
  salamander: {
    name: 'Salamander', element: EMBER, hp: 1.2, atk: 1.1, def: 0.4, cd: 2,
    art: { arch: 'serpent', variant: 'salamander' },
    lore: 'Fire-lizards that bathe in the lava rivers of the Marches. An old Kharnhold proverb: never trust a salamander that is cold.',
    ai: { cycle: [atk(1, 'Flame Tongue'), { t: 'convert', from: [GRACE], to: EMBER, name: 'Smother', mult: 0.5 }] },
  },
  slag_golem: {
    name: 'Slag Golem', element: EMBER, hp: 2.2, atk: 1.4, def: 2.2, cd: 3,
    art: { arch: 'golem', variant: 'slag' },
    lore: 'Heaps of furnace waste that walked off one morning. Their hide is cooled iron: weak blows simply splash.',
    ai: { cycle: [atk(1.6, 'Slag Fist'), { t: 'blight', n: 4, name: 'Spill Slag' }] },
  },
  ember_wisp: {
    name: 'Ember Wisp', element: EMBER, hp: 0.6, atk: 0.9, def: 0, cd: 1,
    art: { arch: 'wisp', variant: 'ember' },
    lore: 'Sparks from the first fire of Kharn, still burning, still wandering, still looking for something to light.',
    ai: { cycle: [atk(1, 'Flicker')] },
  },
  forge_imp: {
    name: 'Forge Imp', element: EMBER, hp: 1, atk: 1.1, def: 0.4, cd: 2,
    art: { arch: 'imp', variant: 'forge' },
    lore: 'Bellows-spirits that the smiths kept in bottles to blow the coals. Someone uncorked all of them at once.',
    ai: { cycle: [atk(1, 'Pitchfork'), { t: 'bind', n: 1, turns: 1, mult: 0.5, name: 'Hot Chains' }] },
  },
  ignavar: {
    name: 'Ignavar', element: EMBER, hp: 14, atk: 1.9, def: 2.5, cd: 2, boss: true, size: 1.6,
    title: 'The Forge-Drake, Breath of Kharnhold',
    art: { arch: 'dragon', variant: 'forge' },
    lore: 'For seven hundred years the smiths of Kharnhold kept a dragon chained beneath the Great Forge, and its breath was their fire. Ignavar was patient. Ignavar counted every hammer-stroke. When the Ember link weakened, Ignavar broke the chain with one.',
    ai: {
      preempt: { t: 'enrage', mult: 1.5, turns: 2, name: 'Stoke the Furnace' },
      cycle: [atk(1, 'Rending Claw'), { t: 'blight', n: 5, mult: 0.5, name: 'Molten Slag' }, atk(1.8, 'Forge-Breath')],
      triggers: [
        { hpBelow: 0.5, act: { t: 'enrage', mult: 1.8, turns: 3, name: 'Seven Centuries of Wrath' } },
      ],
    },
  },

  // ─────────────── RADIANCE — the Sunspire of Aurel ───────────────
  gilded_lion: {
    name: 'Gilded Lion', element: RADIANCE, hp: 1.3, atk: 1.2, def: 1, cd: 2,
    art: { arch: 'beast', variant: 'lion' },
    lore: 'Statues of gold leaf over oak that guard the Pilgrim Stair. They are meant to wake only for the unworthy. Lately they have been finding everyone unworthy.',
    ai: { cycle: [atk(1, 'Gilded Claw'), atk(1.5, 'Roar of Judgement')] },
  },
  griffin: {
    name: 'Sunspire Griffin', element: RADIANCE, hp: 1.4, atk: 1.3, def: 0.6, cd: 2,
    art: { arch: 'griffin', variant: 0 },
    lore: 'Griffins nest in the Sunspire\'s highest buttresses and hunt the gargoyles for sport. They are sacred, protected, and extremely rude.',
    ai: { cycle: [atk(1.3, 'Dive'), { t: 'attack', mult: 0.5, hits: 2, name: 'Talons' }] },
  },
  candlewing: {
    name: 'Candlewing', element: RADIANCE, hp: 0.8, atk: 0.8, def: 0, cd: 1,
    art: { arch: 'wisp', variant: 'cherub' },
    lore: 'Little winged lights that tend the Sunspire\'s ten thousand candles. They are very kind until one of their candles is snuffed.',
    ai: { cycle: [atk(1, 'Searing Touch'), { t: 'heal', pct: 0.25, name: 'Kindle' }] },
  },
  censer_knight: {
    name: 'Censer Knight', element: RADIANCE, hp: 1.8, atk: 1.3, def: 1.8, cd: 2,
    art: { arch: 'knight', variant: 'censer' },
    lore: 'Empty suits of gilded armour, filled with holy smoke. They swing great censers on chains, and the smoke burns away whatever they judge impure.',
    ai: { cycle: [atk(1.2, 'Censer Swing'), { t: 'elemWard', elem: GLOAM, turns: 2, name: 'Holy Smoke' }, atk(1.4, 'Smite')] },
  },
  choir_owl: {
    name: 'Choir Owl', element: RADIANCE, hp: 1.1, atk: 1, def: 0.4, cd: 2,
    art: { arch: 'owl', variant: 0 },
    lore: 'White owls of the Belfry who sing the hours in perfect fourths. A choir owl\'s hymn can hold a man perfectly still.',
    ai: { cycle: [{ t: 'bind', n: 1, turns: 2, mult: 0.4, name: 'Hymn of Stillness' }, atk(1.2, 'Talon')] },
  },
  seraph: {
    name: 'Aurivane', element: RADIANCE, hp: 15, atk: 1.8, def: 1.5, cd: 2, boss: true, size: 1.55,
    title: 'The Gilded Wrath, Sixfold Seraph of the Sunspire',
    art: { arch: 'seraph', variant: 0 },
    lore: 'The Radiance Wellspring has had one guardian since the Concord: Aurivane, made by Saint Aurel to see all that is hidden. When the light soured, it began to see sin in everything — in the shadow under a door, in a closed hand, in a thought. Now it burns all of it, to be sure.',
    ai: {
      preempt: { t: 'elemWard', elem: GLOAM, turns: 3, name: 'Light Unbearable' },
      cycle: [atk(1, 'Wing of Judgement'), { t: 'bind', n: 2, turns: 2, mult: 0.6, name: 'Gaze of the Six Wings' }, atk(1.5, 'Lance of Dawn')],
      triggers: [
        { hpBelow: 0.6, act: { t: 'ward', combos: 6, turns: 2, name: 'Halo of Thorns' } },
        { hpBelow: 0.3, act: { t: 'elemWard', elem: GLOAM, turns: 2, mult: 1.2, name: 'Zeal' } },
      ],
    },
  },

  // ─────────────── GLOAM — the Barrow-Fens ───────────────
  barrow_wight: {
    name: 'Barrow Wight', element: GLOAM, hp: 1.5, atk: 1.2, def: 1, cd: 2,
    art: { arch: 'knight', variant: 'wight' },
    lore: 'Chieftains of the old Barrowmark, buried with their swords across their knees. They woke when the Gloam soured, and they do not remember why they are angry.',
    ai: { cycle: [atk(1.1, 'Grave Blade'), { t: 'bind', n: 1, turns: 2, mult: 0.5, name: 'Cold Grip' }] },
  },
  fen_bat: {
    name: 'Fen Bat', element: GLOAM, hp: 0.8, atk: 1, def: 0, cd: 1,
    art: { arch: 'bat', variant: 0 },
    lore: 'They roost in the barrow-mouths in their thousands. In the old Fen tongue a single word means both "bat" and "grief".',
    ai: { cycle: [atk(1, 'Nip'), atk(1, 'Nip'), { t: 'veil', turns: 1, name: 'Cloud of Wings' }] },
  },
  mothling: {
    name: 'Mothling', element: GLOAM, hp: 1, atk: 0.9, def: 0.2, cd: 2,
    art: { arch: 'moth', variant: 'small' },
    lore: 'Children of the Moth Queen, large as a hound. The dust from their wings makes you forget what you were about to do.',
    ai: { cycle: [{ t: 'veil', turns: 2, mult: 0.6, name: 'Dust of Forgetting' }, atk(1.2, 'Flutter')] },
  },
  bog_lantern: {
    name: 'Bog Lantern', element: GLOAM, hp: 1, atk: 1.3, def: 0.5, cd: 3,
    art: { arch: 'wisp', variant: 'lantern' },
    lore: 'Lights in the Fen at night. Follow one and you will find a house with a warm fire and a kind old woman. Do not follow one.',
    ai: { cycle: [atk(1.8, 'Lure'), { t: 'blight', n: 3, name: 'Will-o\'-Wisp' }] },
  },
  grave_spider: {
    name: 'Grave Spider', element: GLOAM, hp: 1.4, atk: 1.2, def: 0.8, cd: 2,
    art: { arch: 'spider', variant: 0 },
    lore: 'They spin shrouds. The Grave-Wardens once tolerated them for it. The shrouds have begun to be spun around people who are not yet dead.',
    ai: { cycle: [atk(1, 'Venom'), { t: 'bind', n: 2, turns: 1, mult: 0.4, name: 'Shroud-Silk' }, atk(1.3, 'Fangs')] },
  },
  moth_queen: {
    name: 'Mother Nocturne', element: GLOAM, hp: 16, atk: 1.9, def: 1.2, cd: 2, boss: true, size: 1.7,
    title: 'The Moth Queen of the Ashen Barrow',
    art: { arch: 'mothqueen', variant: 0 },
    lore: 'She was the first Grave-Warden, Saint Orrin\'s own apprentice, and she kept the barrows a thousand years by singing the dead to sleep. Then the song stopped working, and the dead would not rest, and she could not bear it. So now she sings the living to sleep instead.',
    ai: {
      preempt: { t: 'veil', turns: 2, name: 'Wings Across the Moon' },
      cycle: [atk(1, 'Dust of Ages'), { t: 'blight', n: 5, mult: 0.5, name: 'Cocoon' }, atk(1.3, 'Lullaby'), { t: 'veil', turns: 2, mult: 0.8, name: 'Ten Thousand Wings' }],
      triggers: [
        { hpBelow: 0.5, act: { t: 'haste', secs: 2, turns: 3, mult: 0.6, name: 'Song of Forgetting' } },
        { hpBelow: 0.25, act: { t: 'gravity', pct: 0.5, name: 'Last Sleep' } },
      ],
    },
  },

  // ─────────────── THE UNDERCROFT ───────────────
  chain_warden: {
    name: 'Chain-Warden', element: GLOAM, hp: 3, atk: 1.4, def: 2, cd: 2,
    art: { arch: 'knight', variant: 'chain' },
    lore: 'Five hundred knights went down the Chainway at the Concord to stand guard over the Five Links. They are still standing guard. Over what, they are no longer sure.',
    ai: { cycle: [atk(1.2, 'Chain Lash'), { t: 'bind', n: 1, turns: 2, mult: 0.5, name: 'Fetter' }, atk(1.5, 'Iron Verdict')] },
  },
  hollow_saint: {
    name: 'Hollow Saint', element: RADIANCE, hp: 2.6, atk: 1.3, def: 1.2, cd: 2,
    art: { arch: 'wraith', variant: 'saint' },
    lore: 'Statues of the Five Saints line the Undercroft. Vharos\'s whisper has filled some of them. Their haloes are black.',
    ai: { cycle: [atk(1.1, 'Hollow Blessing'), { t: 'ward', combos: 5, turns: 2, name: 'False Sanctity' }] },
  },
  eclipse_wyrmling: {
    name: 'Eclipse Wyrmling', element: EMBER, hp: 2.4, atk: 1.5, def: 1, cd: 2,
    art: { arch: 'serpent', variant: 'wyrmling' },
    lore: 'Shed scales of Vharos, grown into hungers of their own. Each one is a smaller, younger end of the world.',
    ai: { cycle: [atk(1.2, 'Gnaw'), { t: 'convert', from: [GRACE], to: BLIGHT, mult: 0.6, name: 'Devour Mercy' }] },
  },
  vharos: {
    name: 'Vharos', element: EMBER, hp: 60, atk: 2.2, def: 2, cd: 1, boss: true, final: true, size: 2.1,
    title: 'The Eclipse Wyrm, Eater of Wellsprings',
    art: { arch: 'wyrm', variant: 'eclipse' },
    lore: 'Before the world there was the Hearthfire of Heaven, and coiled about it, Vharos, who was hunger with wings. When the Hearthfire burst rather than be swallowed, Vharos fell with its five sparks and was chained beneath the world by the Five Saints. It has been eating the chain, link by link, for one thousand one hundred and seven years. It is nearly through.',
    // Vharos changes element as it is wounded: each phase demands a different counter.
    phases: [
      { below: 1.0, element: EMBER, name: 'Ember Wing', cd: 1 },
      { below: 0.8, element: TIDE, name: 'Tide Wing', cd: 1 },
      { below: 0.6, element: THORN, name: 'Thorn Wing', cd: 1 },
      { below: 0.4, element: RADIANCE, name: 'Radiant Wing', cd: 1 },
      { below: 0.2, element: GLOAM, name: 'The Eclipse', cd: 1 },
    ],
    ai: {
      preempt: { t: 'haste', secs: 1, turns: 99, name: 'The Sun Goes Out' },
      cycle: [atk(0.8, 'Rend'), atk(1.1, 'Wellspring Fire'), { t: 'blight', n: 4, mult: 0.4, name: 'Ash of Worlds' }, atk(0.8, 'Rend'), { t: 'attack', mult: 0.4, hits: 4, name: 'Five-Fold Breath' }],
      triggers: [
        { hpBelow: 0.8, act: { t: 'bind', n: 2, turns: 2, mult: 0.6, name: 'Tidal Coil' } },
        { hpBelow: 0.6, act: { t: 'ward', combos: 6, turns: 2, name: 'Bramble Scale' } },
        { hpBelow: 0.4, act: { t: 'elemWard', elem: GLOAM, turns: 2, mult: 0.5, name: 'Stolen Sun' } },
        { hpBelow: 0.2, act: { t: 'veil', turns: 2, mult: 1.0, name: 'The Last Eclipse' } },
        { hpBelow: 0.1, act: { t: 'enrage', mult: 1.5, turns: 99, name: 'Hunger Without End' } },
      ],
    },
  },
};

for (const [id, m] of Object.entries(MONSTERS)) m.id = id;
