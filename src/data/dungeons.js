// The journey: six regions, eighteen dungeons, from the Greenmarch to the Eclipse Throne.
import { EMBER, TIDE, THORN, RADIANCE, GLOAM } from '../core/board.js';

export const REGIONS = [
  {
    id: 'greenmarch', name: 'The Greenmarch of Hollin', element: THORN, music: 'battle_thorn',
    blurb: 'Old forest over older roads. The Thorn Wellspring rises beneath a cathedral the wood has swallowed.',
    map: { x: 0.26, y: 0.36 },
  },
  {
    id: 'saltglass', name: 'The Saltglass Coast', element: TIDE, music: 'battle_tide',
    blurb: 'A shore of sand fused to glass by an ancient storm, and an abbey half-drowned in the sea it once prayed to.',
    map: { x: 0.18, y: 0.66 },
  },
  {
    id: 'cinder', name: 'The Cinder Marches', element: EMBER, music: 'battle_ember',
    blurb: 'Ash-plains and lava-rivers under the mountain-city of Kharnhold, where the Great Forge has gone cold.',
    map: { x: 0.72, y: 0.24 },
  },
  {
    id: 'aurel', name: 'Aurel of the Sunspire', element: RADIANCE, music: 'battle_radiance',
    blurb: 'The holy city, all gilt and bells, built around a spire that catches the first light of every day.',
    map: { x: 0.52, y: 0.5 },
  },
  {
    id: 'fens', name: 'The Barrow-Fens', element: GLOAM, music: 'battle_gloam',
    blurb: 'Mist, black water, and the long mounds of the honoured dead, who have stopped sleeping.',
    map: { x: 0.8, y: 0.68 },
  },
  {
    id: 'undercroft', name: 'The Undercroft of the World', element: null, music: 'battle_undercroft',
    blurb: 'Beneath Aurel the Chainway descends, past the tombs of the Five Saints, to where the wyrm is bound.',
    map: { x: 0.5, y: 0.86 },
  },
];

// tier drives monster stat scaling (see combat.scaleMonster). Balanced by sim/balance.mjs.
export const DUNGEONS = [
  // ── Greenmarch ──
  {
    id: 'mossgate', region: 'greenmarch', name: 'The Mossgate Road', tier: 1,
    intro: 'The pilgrim road into Hollin is older than the Concord. Its mile-stones are carved with saints whose names have worn away, and briars have begun to grow across it — in rows, as if planted.',
    floors: [['briarling', 'briarling'], ['briarling', 'hollin_wolf', 'briarling']],
    rewards: { xp: 700, sigils: 5, shards: ['shard_thorn'], tomes: 1 },
    tutorial: true,
  },
  {
    id: 'wodewose', region: 'greenmarch', name: 'Wodewose Hollow', tier: 2,
    intro: 'In the hollow beneath the oaks the wild men keep their councils. They have always let pilgrims pass. This spring they have begun to take them.',
    floors: [['hollin_wolf', 'hollin_wolf'], ['wodewose', 'briarling', 'wodewose'], ['mossback']],
    rewards: { xp: 1200, sigils: 5, shards: ['shard_thorn', 'shard_thorn'], recruit: 'bramwell' },
    outro: 'In a hollow oak by the road you find an old hermit making soup for three wodewose, who are crying. "Sickness in the Wellspring," he says. "Sit down. I\'ll come with you after."',
  },
  {
    id: 'briar_cathedral', region: 'greenmarch', name: 'The Briar Cathedral', tier: 3, boss: true,
    intro: 'Saint Hollin\'s cathedral was built around the Thorn Wellspring, and the wood has taken it back: oaks for pillars, briar for tracery, a canopy of leaves for a vault. Something sits upon the altar wearing a crown.',
    floors: [['hollin_wolf', 'wodewose', 'hollin_wolf'], ['antlered'], ['mossback', 'wodewose'], ['briar_king']],
    rewards: { xp: 2000, sigils: 10, shards: ['shard_thorn', 'shard_thorn', 'shard_thorn'], hearts: 1, recruit: 'gerda' },
    outro: 'The Briar-King falls like a felled oak, slow and then all at once. Beneath his roots the Wellspring runs clear and green again. A woodward with an axe steps out of the trees — she has been tracking him for a month. "Gerda," she says. "Where next?"',
  },
  // ── Saltglass ──
  {
    id: 'gullwrack', region: 'saltglass', name: 'Gullwrack Strand', tier: 4,
    intro: 'At low tide the Saltglass shines like a cathedral floor, and things walk out of the sea to stand on it. Tonight the tide went out and has not come back.',
    floors: [['wrack_crab', 'wrack_crab'], ['merrow', 'wrack_crab', 'merrow'], ['lamprey', 'lamprey']],
    rewards: { xp: 3400, sigils: 5, shards: ['shard_tide', 'shard_tide'], tomes: 1 },
  },
  {
    id: 'sunken_cloister', region: 'saltglass', name: 'The Sunken Cloister', tier: 5,
    intro: 'The Abbey\'s cloister walk is waist-deep in sea-water, its fish-ponds overflowing into the garth. Bells toll somewhere under your feet.',
    floors: [['lamprey', 'bell_jelly', 'lamprey'], ['merrow', 'drowned_monk', 'merrow'], ['bell_jelly', 'drowned_monk', 'bell_jelly']],
    rewards: { xp: 4800, sigils: 5, shards: ['shard_tide', 'shard_tide'], recruit: 'corvane' },
    outro: 'A knight in salt-white armour is holding the cloister gate alone against the tide, and has been for three days. "Corvane," he says, without turning around. "Last of the Salt-Knights. You\'re late."',
  },
  {
    id: 'drowned_abbey', region: 'saltglass', name: 'The Drowned Abbey of Saint Mere', tier: 6, boss: true,
    intro: 'The great nave lies beneath the sea, lit green from above. The choir stalls are full. In the apse, where the altar should be, the Abbess is ringing her bell.',
    floors: [['drowned_monk', 'drowned_monk'], ['wrack_crab', 'bell_jelly', 'wrack_crab'], ['lamprey', 'drowned_monk', 'merrow'], ['abbess']],
    rewards: { xp: 6800, sigils: 10, shards: ['shard_tide', 'shard_tide', 'shard_tide'], hearts: 1, recruit: 'dunmore' },
    outro: 'The bell stops. In the silence the sea draws back, gently, the way a tide is supposed to, and Maelis weeps. At the Abbey steps a ferryman waits with his boat. "She paid for the crossing long ago," he says. "Now I can take her. And then I\'ll take you, if you\'ll have me."',
  },
  // ── Cinder Marches ──
  {
    id: 'ashfall', region: 'cinder', name: 'Ashfall Pass', tier: 7,
    intro: 'The road to Kharnhold climbs through ash that falls like grey snow. The waystations are empty. The forge-hounds that guarded them are not.',
    floors: [['cinder_hound', 'cinder_hound'], ['ember_wisp', 'salamander', 'ember_wisp'], ['cinder_hound', 'forge_imp', 'cinder_hound']],
    rewards: { xp: 8800, sigils: 5, shards: ['shard_ember', 'shard_ember'], recruit: 'brannoc' },
    outro: 'At the pass-gate a huge smith is holding off the imps with a hammer and a work-song. "Brannoc," he roars. "The Forge is dark — and there\'s a dragon loose in it."',
  },
  {
    id: 'bellows', region: 'cinder', name: 'The Bellows of Kharn', tier: 8,
    intro: 'Forty great bellows, each the size of a chapel, once drew the mountain\'s own wind into the Forge. Now they breathe on their own, and what they breathe out is fire.',
    floors: [['forge_imp', 'salamander', 'forge_imp'], ['slag_golem'], ['ember_wisp', 'cinder_hound', 'ember_wisp', 'cinder_hound'], ['slag_golem', 'forge_imp']],
    rewards: { xp: 10800, sigils: 5, shards: ['shard_ember', 'shard_ember'], tomes: 2 },
  },
  {
    id: 'great_forge', region: 'cinder', name: 'The Great Forge', tier: 9, boss: true,
    intro: 'Here the Ember Link of the Concord was forged, and here the forge-drake was chained to heat it. The chain lies broken on the anvil. The drake lies coiled in the furnace, and it is awake.',
    floors: [['cinder_hound', 'slag_golem', 'cinder_hound'], ['salamander', 'forge_imp', 'salamander'], ['slag_golem', 'slag_golem'], ['ignavar']],
    rewards: { xp: 13500, sigils: 10, shards: ['shard_ember', 'shard_ember', 'shard_ember'], hearts: 1, recruit: 'hallow' },
    outro: 'Ignavar\'s heart-fire gutters out, and the Great Forge lights itself from the embers. In a cell beneath the anvil you find a knight in grave-clothes, very confused. "I believe," says Ser Hallow, "that I am supposed to be dead. Shall we see about that later?"',
  },
  // ── Aurel ──
  {
    id: 'pilgrim_stair', region: 'aurel', name: 'The Pilgrim Stair', tier: 10,
    intro: 'Ten thousand steps of white stone rise to the Sunspire. Every hundredth step has a golden lion. Every lion has turned its head to watch you climb.',
    floors: [['candlewing', 'gilded_lion', 'candlewing'], ['griffin', 'griffin'], ['gilded_lion', 'choir_owl', 'gilded_lion']],
    rewards: { xp: 9000, sigils: 5, shards: ['shard_radiance', 'shard_radiance'], tomes: 2 },
  },
  {
    id: 'gilded_saints', region: 'aurel', name: 'The Hall of Gilded Saints', tier: 11,
    intro: 'The long gallery of the Sunspire, where every saint of Albryn stands in gold leaf. The light here is so bright it has begun to burn the paintings off the walls.',
    floors: [['censer_knight', 'candlewing'], ['choir_owl', 'griffin', 'choir_owl'], ['censer_knight', 'gilded_lion', 'censer_knight']],
    rewards: { xp: 10500, sigils: 5, shards: ['shard_radiance', 'shard_radiance'], recruit: 'orla' },
    outro: 'In the bell-chamber stair a nun is ringing a hand-bell at a censer knight, and the knight is backing away. "Sister Orla," she shouts. "I can\'t hear you. Follow me up."',
  },
  {
    id: 'belfry', region: 'aurel', name: 'The Sunspire Belfry', tier: 12, boss: true,
    intro: 'Forty-nine bells hang in the Belfry, and in their midst, wings folded about the Radiance Wellspring, the seraph Aurivane. It has seen everything you have ever done. It does not approve.',
    floors: [['griffin', 'censer_knight', 'griffin'], ['choir_owl', 'choir_owl', 'choir_owl'], ['censer_knight', 'censer_knight'], ['seraph']],
    rewards: { xp: 12000, sigils: 10, shards: ['shard_radiance', 'shard_radiance', 'shard_radiance'], hearts: 1, recruit: 'godric' },
    outro: 'The seraph\'s light softens to the colour of a morning. "I see," it says. "I see that I did not see." It folds its wings and the Wellspring runs gold. A pilgrim-guard climbs out of the bell-pit with a lantern. "Ten thousand steps," says Godric. "I\'ll carry you down."',
  },
  // ── Barrow-Fens ──
  {
    id: 'wightmere', region: 'fens', name: 'Wightmere', tier: 13,
    intro: 'A black lake ringed with barrows. Each barrow has a door, and every door is open.',
    floors: [['fen_bat', 'barrow_wight', 'fen_bat'], ['bog_lantern', 'bog_lantern'], ['barrow_wight', 'grave_spider', 'barrow_wight']],
    rewards: { xp: 13500, sigils: 5, shards: ['shard_gloam', 'shard_gloam'], tomes: 2 },
  },
  {
    id: 'mothwood', region: 'fens', name: 'The Mothwood', tier: 14,
    intro: 'Dead trees, white with moths. When you walk among them the moths rise, and for a moment you cannot remember your own name.',
    floors: [['mothling', 'fen_bat', 'mothling'], ['grave_spider', 'grave_spider'], ['mothling', 'bog_lantern', 'mothling'], ['barrow_wight', 'mothling', 'barrow_wight']],
    rewards: { xp: 15000, sigils: 5, shards: ['shard_gloam', 'shard_gloam'], recruit: 'morrow' },
    outro: 'A woman with a ring of ninety keys is locking a barrow-door, very firmly, while something knocks on the other side. "Morrow," she says. "Grave-Warden. My Queen has lost her way. Help me bring her home."',
  },
  {
    id: 'ashen_barrow', region: 'fens', name: 'The Ashen Barrow', tier: 15, boss: true,
    intro: 'The greatest of the barrows, where Saint Orrin himself was laid to rest. Inside, the walls are made of wings, and they are breathing.',
    floors: [['barrow_wight', 'bog_lantern', 'barrow_wight'], ['mothling', 'mothling', 'mothling'], ['grave_spider', 'barrow_wight', 'grave_spider'], ['moth_queen']],
    rewards: { xp: 17000, sigils: 10, shards: ['shard_gloam', 'shard_gloam', 'shard_gloam'], hearts: 1, recruit: 'hob' },
    outro: 'Mother Nocturne sinks into her thousand wings and, for the first time in a century, sleeps. From behind a sarcophagus a jester applauds. "Bravo! Encore! No, wait, not that — I\'m Hob. The King\'s been dead three hundred years and I\'m bored. Take me with you?"',
  },
  // ── Undercroft ──
  {
    id: 'chainway', region: 'undercroft', name: 'The Chainway', tier: 16,
    intro: 'Five chains, each as thick as a tower, descend into the dark beneath Aurel. A stair spirals round them. The links are scored with tooth-marks.',
    floors: [['chain_warden', 'eclipse_wyrmling'], ['hollow_saint', 'chain_warden'], ['eclipse_wyrmling', 'eclipse_wyrmling', 'eclipse_wyrmling']],
    rewards: { xp: 19000, sigils: 10, shards: ['shard_ember', 'shard_tide', 'shard_thorn', 'shard_radiance', 'shard_gloam'], tomes: 3 },
  },
  {
    id: 'five_saints', region: 'undercroft', name: 'The Tombs of the Five Saints', tier: 17,
    intro: 'Kharn, Mere, Hollin, Aurel and Orrin lie here in stone, each with a hand upon their link of the chain. Their effigies have opened their eyes.',
    floors: [['hollow_saint', 'hollow_saint'], ['chain_warden', 'eclipse_wyrmling', 'chain_warden'], ['briar_king'], ['abbess'], ['ignavar']],
    rewards: { xp: 21000, sigils: 10, shards: ['shard_ember', 'shard_tide', 'shard_thorn', 'shard_radiance', 'shard_gloam'], hearts: 1 },
    echoes: true,
  },
  {
    id: 'eclipse_throne', region: 'undercroft', name: 'The Eclipse Throne', tier: 18, boss: true, final: true,
    intro: 'At the bottom of the world the five chains meet in a single shackle, and the shackle is open. Something vast uncoils in the dark, and the dark is its wings. The sun, far above, goes out.',
    floors: [['chain_warden', 'hollow_saint', 'chain_warden'], ['vharos']],
    rewards: { xp: 30000, sigils: 20, hearts: 2 },
    outro: 'The Eclipse Wyrm breaks apart like a great window struck by a stone — every shard a colour, every colour a Wellspring — and the light falls upward, and far above Albryn the sun returns.',
  },
];

export const DUNGEON_BY_ID = Object.fromEntries(DUNGEONS.map((d) => [d.id, d]));
export const REGION_BY_ID = Object.fromEntries(REGIONS.map((r) => [r.id, r]));
