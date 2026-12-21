// The tale told chapter by chapter: a scene before each battle (why we are here, who we fight),
// a payoff after the first victory (what it cost, and what pulls us onward), and for every boss
// the line it speaks over a fallen company.
//
// A line is { who, text } where `who` is 'narrator', a hero id, or a monster id.
//   opt: true    — spoken only if the player owns that hero (summoned heroes add colour, never plot)
//   mood: 'fierce' | 'wince' — the hero's face while speaking
//   veiled: true — a monster heard but not yet seen (shown as a shadow, named "A Voice Beneath")
// Speakers who are not opt are always owned by that chapter: the four who set out
// (Caddoc, Wren, Maelis, Anselm) and those who joined in earlier chapters.

export const VOICE_BENEATH = 'A Voice Beneath';

export const STORY = {
  // ───────────────────────── The Greenmarch ─────────────────────────
  mossgate: {
    title: 'Of the Road That Was Planted',
    before: [
      { who: 'narrator', text: 'The pilgrim road into Hollin is older than the Concord. This spring its briars grow in rows, as if someone had planted them.' },
      { who: 'anselm', text: 'I have written “Chapter the First” on a clean page. Now, please, let something happen worth writing.' },
      { who: 'wren', text: 'Something’s happening. Those briars just turned to look at us.', mood: 'fierce' },
      { who: 'briarling', text: 'Carry us… carry us down… down where it is warm and something is singing…' },
      { who: 'caddoc', text: 'Blades out. We clear this road before it clears us.' },
    ],
    after: [
      { who: 'narrator', text: 'The briarlings wither back into the verge. Beneath them the road-stones are scored with long, curving grooves.' },
      { who: 'wren', text: 'Claw marks? No. Too deep for claws.' },
      { who: 'caddoc', text: 'Teeth.' },
      { who: 'anselm', text: 'The wild men of the Hollow know every root in Hollin. If something is chewing beneath it, they will know.' },
      { who: 'narrator', text: 'Far below the road, too deep for any ear, something stops chewing — and listens.' },
    ],
  },

  wodewose: {
    title: 'Of the Wild Men and Their Hunger',
    before: [
      { who: 'narrator', text: 'In the hollow beneath the oaks the wodewose keep their councils. They have always let pilgrims pass. This spring they take them.' },
      { who: 'wren', text: 'I grew up in this wood. The wild men taught me to climb. They would never —' },
      { who: 'wodewose', text: 'Little bow-girl. Go home. The roots are sick. The roots are angry. All that walks is food now.' },
      { who: 'caddoc', text: 'Then they will have to eat through me first. That is the Oath.' },
      { who: 'aldren', opt: true, text: 'Hear that? Not my horn. A howl. The whole wood is hunting tonight.' },
    ],
    after: [
      { who: 'bramwell', text: 'Sit down, sit down, all of you. Soup first. Then the bad news.' },
      { who: 'bramwell', text: 'The Thorn Wellspring has gone sour. Old Aldwin, the Green Warden, drank from it to save the wood — and now the wood wears him.' },
      { who: 'wren', text: 'Warden Aldwin? He gave me my first bow.', mood: 'wince' },
      { who: 'bramwell', text: 'Then you’ll know where to aim, child. His cathedral is up the hill. I’ll bring the soup.' },
    ],
  },

  briar_cathedral: {
    title: 'Of the King Crowned in Thorns',
    before: [
      { who: 'narrator', text: 'Oaks for pillars, briar for tracery, a vault of leaves. Upon the altar of Saint Hollin, something wears a crown.' },
      { who: 'briar_king', text: 'Pilgrims. I remember pilgrims. They used to bring me bread. Now they bring me axes.' },
      { who: 'wren', text: 'Warden Aldwin! It’s Wren! Come down from there!' },
      { who: 'briar_king', text: 'Aldwin is the soil I grew in, child. A voice beneath my roots is hungry, and I will feed it the world, root by root.' },
      { who: 'caddoc', text: 'Then we cut the root.', mood: 'fierce' },
    ],
    after: [
      { who: 'narrator', text: 'The Briar-King falls slowly, then all at once. Beneath his roots the Thorn Wellspring runs clear and green.' },
      { who: 'briar_king', text: 'Wren… your aim was always true. Beware the voice in the roots. It promised me… a spring that would never end.' },
      { who: 'gerda', text: 'Gerda. Woodward. I’ve tracked that tree for a month — he took my village. Your hermit says the sickness runs downhill to the sea.' },
      { who: 'gerda', text: 'So do rivers. So do I. Where next?' },
      { who: 'vharos', veiled: true, text: '…one spark, lit again. I can smell it on your hands, little ones…' },
    ],
    defeat: { who: 'briar_king', text: 'Lie down, little ones. Lie still. In a hundred years you will make a lovely hedge.' },
  },

  // ───────────────────────── The Saltglass Coast ─────────────────────────
  gullwrack: {
    title: 'Of the Tide That Did Not Return',
    before: [
      { who: 'narrator', text: 'At Gullwrack the tide went out at dusk and has not come back. Things walk upon the glass where the sea should be.' },
      { who: 'maelis', text: 'I was born on this shore. In all my life the sea has never stayed away so long.' },
      { who: 'merrow', text: 'Land-folk! It is a very bad year. The sea has gone down to hear the bell. We’ll have your boots, and then your breath.' },
      { who: 'gerda', text: 'Fish in hats. Fine. I’ll add them to the list.' },
      { who: 'isolt', opt: true, text: 'The tide isn’t gone. It’s been called — whistled to heel like a hound.' },
    ],
    after: [
      { who: 'narrator', text: 'The merrow flee across the glass. In the silence that follows, a bell tolls — beneath the sand.' },
      { who: 'maelis', text: 'That is the Abbey bell. That is Mother Merrowyn’s bell.', mood: 'wince' },
      { who: 'maelis', text: 'She told me not to let them forget the song. I have forgotten half of it already.' },
      { who: 'anselm', text: 'Then we will find the other half. The Cloister lies along the shore.' },
    ],
  },

  sunken_cloister: {
    title: 'Of the Brothers Who Still Keep the Hours',
    before: [
      { who: 'narrator', text: 'The cloister walk stands waist-deep in sea-water. Under the flagstones, bells are tolling.' },
      { who: 'drowned_monk', text: 'Sister Maelis. You left the choir. Come back to us. The water is so very quiet.' },
      { who: 'maelis', text: 'Brother Aldo? You taught me my first psalm. What has she done to you?', mood: 'wince' },
      { who: 'drowned_monk', text: 'She keeps us singing. Down here the singing never ends. Never… never… never…' },
      { who: 'caddoc', text: 'Stand with the girl. Whatever they were, they are not that now.' },
    ],
    after: [
      { who: 'corvane', text: 'Corvane. Last of the Salt-Knights. Three days I’ve held this gate alone. You’re late.' },
      { who: 'corvane', text: 'The Abbess rings to draw the sea down. Down, mind — not out. Something under the world is drinking it.' },
      { who: 'maelis', text: 'Then I will go to her. I am the last of her novices. She will listen to me.' },
      { who: 'corvane', text: 'She has listened to no one in a year. But I’ll hold the door.' },
    ],
  },

  drowned_abbey: {
    title: 'Of the Bell Beneath the Sea',
    before: [
      { who: 'narrator', text: 'The great nave lies beneath the sea, lit green from above. The choir stalls are full. In the apse, the Abbess is ringing.' },
      { who: 'abbess', text: 'Maelis, my child. Come and ring with me. When the sea is gone, the drowned will walk home dry-shod.' },
      { who: 'maelis', text: 'Mother — who told you that?' },
      { who: 'abbess', text: 'A voice beneath the bell. It is so very kind. It asks only for the sea. And then for the rest.' },
      { who: 'corvane', text: 'Shields up. She’ll ring us under if we let her.' },
    ],
    after: [
      { who: 'narrator', text: 'The bell stops. The sea draws back gently, the way a tide is meant to.' },
      { who: 'abbess', text: 'Maelis… it lied. It was never the sea that hungered. Sing, child. Sing, so it remembers it is chained.' },
      { who: 'maelis', text: 'I remember now. The song is the chain’s song. Saint Mere made it to bind something.' },
      { who: 'dunmore', text: 'She paid her crossing long ago. I’ll take her home now. Then, if you’ll have me, I’ll take you.' },
      { who: 'dunmore', text: 'East, past the ash. Kharnhold’s forge has gone cold, and its fire is running the wrong way.' },
      { who: 'vharos', veiled: true, text: '…two sparks. Two. Your little hands grow warm…' },
    ],
    defeat: { who: 'abbess', text: 'Hush now. Let the water fill your ears. It is so much quieter down here.' },
  },

  // ───────────────────────── The Cinder Marches ─────────────────────────
  ashfall: {
    title: 'Of the Knight Who Came Home',
    before: [
      { who: 'narrator', text: 'The road to Kharnhold climbs through ash that falls like grey snow. The waystations are empty. Their hounds are not.' },
      { who: 'caddoc', text: 'I was born at the foot of this pass. I took my Oath at the gate above. I swore to keep this road.' },
      { who: 'caddoc', text: 'I have been gone too long.' },
      { who: 'forge_imp', text: 'Uncorked! Somebody uncorked us ALL! Hee hee — breathe on the knight! Breathe on him!' },
      { who: 'torvald', opt: true, text: 'Cinder hounds. I strangled one once. I’ll need both hands for this many.', mood: 'fierce' },
    ],
    after: [
      { who: 'brannoc', text: 'BRANNOC! Smith of Kharnhold! Thank the forge you came — I’d nearly run out of verses!' },
      { who: 'brannoc', text: 'The Forge is dark. The bellows breathe on their own. And there’s a dragon loose in the furnace.' },
      { who: 'caddoc', text: 'Ignavar. They told us he was chained forever.' },
      { who: 'brannoc', text: 'Forever’s a long time to be chained, Sir Knight. Long enough to count every hammer-stroke.' },
    ],
  },

  bellows: {
    title: 'Of the Forty Bellows',
    before: [
      { who: 'narrator', text: 'Forty bellows, each as large as a chapel. They are breathing on their own, and what they breathe is fire.' },
      { who: 'brannoc', text: 'Thirty winters I kept these singing. Listen — they’re out of time. Someone’s wrung their throats.' },
      { who: 'forge_imp', text: 'We blow and we blow! The Drake says blow until the mountain melts!' },
      { who: 'dunmore', text: 'I have ferried a great many men who said “just one more stroke at the bellows.”' },
      { who: 'ysolde', opt: true, text: 'Fire kneels to me. This fire won’t. Something has taught it to be hungry.' },
    ],
    after: [
      { who: 'narrator', text: 'The last bellows sighs and is still. On the anvil-floor beyond lies the drake’s great chain — broken.' },
      { who: 'brannoc', text: 'Look at this link. That’s no snap. It’s been chewed.' },
      { who: 'caddoc', text: 'From below.' },
      { who: 'anselm', text: 'So the Drake did not free himself. Something freed him — and will want paying.' },
    ],
  },

  great_forge: {
    title: 'Of the Drake Who Counted',
    before: [
      { who: 'narrator', text: 'Here the Ember Link of the Concord was forged. The drake lies coiled in the furnace, and it is awake.' },
      { who: 'ignavar', text: 'Seven hundred years I counted your hammer-strokes, little smiths. One hundred million, four hundred thousand and nine.' },
      { who: 'ignavar', text: 'Now count mine.' },
      { who: 'caddoc', text: 'I stood in the fire at fifteen. I can stand in yours.', mood: 'fierce' },
      { who: 'ignavar', text: 'The one below gnawed my chain, knight, and promised me the sun to eat. You are a very small sun.' },
    ],
    after: [
      { who: 'narrator', text: 'Ignavar’s heart-fire gutters out, and the Great Forge relights itself from his embers.' },
      { who: 'ignavar', text: 'Fools… I only wanted the sun. It wants everything. Go down and see.' },
      { who: 'hallow', text: 'Excuse me. I believe I am supposed to be dead. Ser Hallow, of the Fallen Banner. Six hundred years, give or take.' },
      { who: 'hallow', text: 'In my grave I heard it gnawing. Beneath the holy city. Beneath Aurel.' },
      { who: 'anselm', text: 'Beneath my scriptorium? The Sunspire’s bells have rung at midnight for a year…', mood: 'wince' },
      { who: 'vharos', veiled: true, text: '…three. You shine so brightly now. Come closer. I am almost through…' },
    ],
    defeat: { who: 'ignavar', text: 'One. Two. Three. I will count your bones as well.' },
  },

  // ───────────────────────── Aurel of the Sunspire ─────────────────────────
  pilgrim_stair: {
    title: 'Of the Lions on the Stair',
    before: [
      { who: 'narrator', text: 'Ten thousand white steps rise to the Sunspire. Every hundredth bears a golden lion, and every lion has turned to watch you climb.' },
      { who: 'anselm', text: 'Home. I left by this stair with a lantern and a quill. I did not think the lions would remember me.' },
      { who: 'griffin', text: 'Pilgrims! Turn around. The Seraph has judged the world, and the world is not invited.' },
      { who: 'wren', text: 'Is that bird talking to us?' },
      { who: 'griffin', text: 'I am a GRIFFIN, and I am talking DOWN to you.' },
      { who: 'aurelia', opt: true, text: 'My forebears built this stair to welcome everyone. I will not have it barred by a rude hen.', mood: 'fierce' },
    ],
    after: [
      { who: 'narrator', text: 'The griffins wheel away, shrieking insults. Above, the Sunspire blazes white — too white, like a forge-mouth.' },
      { who: 'anselm', text: 'The light is burning the gold off the saints. I can see them blistering from here.' },
      { who: 'hallow', text: 'In my day, holy light did not smoke.' },
    ],
  },

  gilded_saints: {
    title: 'Of the Saints Whose Faces Burned',
    before: [
      { who: 'narrator', text: 'In the long gallery every saint of Albryn stands in gold leaf. The light is burning their faces away.' },
      { who: 'anselm', text: 'I copied these faces as a novice. Saint Hollin. Saint Mere. Saint Kharn. They are peeling like bark.', mood: 'wince' },
      { who: 'censer_knight', text: 'Impure. All that casts a shadow is impure. Stand in the light, and be cleansed.' },
      { who: 'gerda', text: 'I cast a shadow. Come and cleanse it.', mood: 'fierce' },
    ],
    after: [
      { who: 'orla', text: 'SISTER ORLA! Can’t hear a word you’re saying! I’ve been ringing at that tin-pot knight for an hour!' },
      { who: 'orla', text: 'The Seraph’s gone mad up in the Belfry. Says it’s burning the world so there’ll be nothing left to eat.' },
      { who: 'anselm', text: 'Nothing left for whom?' },
      { who: 'orla', text: 'WHAT?' },
      { who: 'narrator', text: 'On the last panel the gold has burned from everything but one figure: a coiled wyrm, untouched by the light.' },
    ],
  },

  belfry: {
    title: 'Of the Seraph Who Saw Too Much',
    before: [
      { who: 'narrator', text: 'Forty-nine bells, and in their midst six wings folded about the Radiance Wellspring: the seraph Aurivane.' },
      { who: 'seraph', text: 'I see you. I see the shadow under your feet, every closed hand, every hidden thought. I will burn them all.' },
      { who: 'anselm', text: 'You were made to show us what was hidden — not to burn it!' },
      { who: 'seraph', text: 'I have seen what lies beneath this city. It is hunger. If Albryn is ash, the hunger starves.' },
      { who: 'orla', text: 'Can’t hear a word it’s saying. Good. Let’s ring its bell.', mood: 'fierce' },
    ],
    after: [
      { who: 'seraph', text: 'I see. I see that I did not see.' },
      { who: 'seraph', text: 'Four links are worn to threads. Only the Gloam link holds, for the dead keep watch upon it. Go to the Fens.' },
      { who: 'godric', text: 'Ten thousand steps, and I’ve carried pilgrims up every one. I’ll carry you down. Godric, lantern-bearer.' },
      { who: 'godric', text: 'My coal is from the Sunspire’s first fire. Where you are going, you will want it.' },
      { who: 'vharos', veiled: true, text: '…four sparks in your little hands. Only the sleepers stand between us now…' },
    ],
    defeat: { who: 'seraph', text: 'There. Now nothing is hidden. Not even your bones.' },
  },

  // ───────────────────────── The Barrow-Fens ─────────────────────────
  wightmere: {
    title: 'Of the Dead Who Could Not Sleep',
    before: [
      { who: 'narrator', text: 'A black lake ringed with barrows. Each barrow has a door, and every door stands open.' },
      { who: 'dunmore', text: 'I ferried every soul in these mounds. They went down quiet. They are not quiet now.' },
      { who: 'barrow_wight', text: 'Who wakes us? Who stole the quiet? We cannot remember… we cannot remember why we are angry.' },
      { who: 'hallow', text: 'I know the feeling, old friend. Let me help you lie back down.' },
    ],
    after: [
      { who: 'narrator', text: 'The wights sink back into their barrows. But they do not sleep: their eyes stay open in the dark.' },
      { who: 'dunmore', text: 'Someone is singing to the living now, not the dead. Listen. There, in the Mothwood.' },
      { who: 'wren', text: 'I — what was I saying? I had it a moment ago.' },
    ],
  },

  mothwood: {
    title: 'Of the Wood Where Names Are Lost',
    before: [
      { who: 'narrator', text: 'Dead trees, white with moths. When they rise, you forget your own name for a moment.' },
      { who: 'wren', text: 'What’s my name? It’s… it’s cut into my bow. Somebody read my bow.', mood: 'wince' },
      { who: 'anselm', text: 'I am writing all our names in the margin. If you forget, I will read them to you.' },
      { who: 'mothling', text: 'Sleep… sleep… the Mother sings, and sleepers never feel the hunger…' },
      { who: 'vespertine', opt: true, text: 'My old teacher’s children. Close your mouths, all of you. The dust tastes of lullabies.' },
    ],
    after: [
      { who: 'morrow', text: 'Morrow. Grave-Warden. I hold the ninety keys of the Ashen Barrow.' },
      { who: 'morrow', text: 'My Queen was Saint Orrin’s apprentice. She sang the dead to sleep for a thousand years, and now she cannot stop.' },
      { who: 'morrow', text: 'Help me bring her home. Gently, if you can.' },
    ],
  },

  ashen_barrow: {
    title: 'Of the Queen Who Would Not Rest',
    before: [
      { who: 'narrator', text: 'The greatest barrow, where Saint Orrin was laid to rest. Inside, the walls are made of wings, and they are breathing.' },
      { who: 'moth_queen', text: 'Hush. Hush, little ones. If you sleep, you will not feel it chewing.' },
      { who: 'morrow', text: 'My Queen. It is Morrow. Your keys are safe. You can rest now.' },
      { who: 'moth_queen', text: 'Rest? If I rest, the last link breaks. The dead held it for me. Now I need the living too.' },
      { who: 'caddoc', text: 'Then let the living hold it awake.', mood: 'fierce' },
    ],
    after: [
      { who: 'narrator', text: 'Mother Nocturne sinks into her thousand wings and, for the first time in a century, sleeps.' },
      { who: 'narrator', text: 'And far beneath Aurel something parts with a sound like a bell-rope snapping.' },
      { who: 'hob', text: 'Bravo! Encore! No, wait — not THAT encore. Hob, jester of the Hollow Court. You look like you need a fool.' },
      { who: 'morrow', text: 'The Gloam link. She was holding it alone. Now it is ours to hold.' },
      { who: 'vharos', veiled: true, text: '…five. Five little sparks. Come down, come down. I have laid the table.' },
    ],
    defeat: { who: 'moth_queen', text: 'There. Sleep. You will dream of nothing, and nothing will hurt.' },
  },

  // ───────────────────────── The Undercroft ─────────────────────────
  chainway: {
    title: 'Of the Five Chains',
    before: [
      { who: 'narrator', text: 'Five chains, each as thick as a tower, plunge into the dark beneath Aurel. Their links are scored with tooth-marks.' },
      { who: 'anselm', text: 'Every page I have written leads here. There are three left in the book.' },
      { who: 'chain_warden', text: 'Halt. We guard the Links. We have always guarded the Links. …What are the Links?' },
      { who: 'hob', text: 'Big iron doughnuts, friend. Do stand aside.' },
      { who: 'godric', text: 'Lanterns up. Stay in the light.' },
    ],
    after: [
      { who: 'hollow_saint', text: 'Little sparks, why do you fight me? You carry the Wellsprings in your hands now. Bring them down.' },
      { who: 'anselm', text: 'That statue is Saint Aurel. But that voice is not his.', mood: 'wince' },
      { who: 'maelis', text: 'Then we sing the binding song all the way down.' },
      { who: 'dunmore', text: 'I have rowed people to worse places. Not many.' },
    ],
  },

  five_saints: {
    title: 'Of the Saints Who Opened Their Eyes',
    before: [
      { who: 'narrator', text: 'Kharn, Mere, Hollin, Aurel and Orrin lie here in stone. Their effigies have opened their eyes.' },
      { who: 'hollow_saint', text: 'Look upon your old enemies. I keep everything I eat.' },
      { who: 'narrator', text: 'From the shadows step the Briar-King, the Abbess and the Drake — hollow and black-eyed, wearing the wyrm’s voice.' },
      { who: 'gerda', text: 'We cut you down once, old tree. We’ll do it again.', mood: 'fierce' },
      { who: 'caddoc', text: 'Brothers and sisters of the Concord. One more time.' },
    ],
    after: [
      { who: 'narrator', text: 'The echoes break. One by one the stone saints close their hands upon your weapons, and bless them.' },
      { who: 'anselm', text: 'Saint Aurel is pointing down. To the last door.' },
      { who: 'anselm', text: 'Two pages left. One for the battle, and one for whatever comes after.' },
    ],
  },

  eclipse_throne: {
    title: 'Of the Wyrm at the Bottom of the World',
    before: [
      { who: 'narrator', text: 'At the bottom of the world the five chains meet in a single shackle. The shackle is open.' },
      { who: 'vharos', text: 'At last. Five sparks, carried down to me in five little hands. You have brought me my supper.' },
      { who: 'anselm', text: 'You are Vharos, who was hunger with wings. I have written your name at the top of the page.' },
      { who: 'vharos', text: 'Write quickly, scribe. When I have swallowed the light there will be no one left to read it.' },
      { who: 'caddoc', text: 'To me, all of you. We stand in the fire, so that others need not.', mood: 'fierce' },
    ],
    after: [
      { who: 'narrator', text: 'The Eclipse Wyrm breaks apart like a window struck by a stone — every shard a colour, every colour a Wellspring.' },
      { who: 'maelis', text: 'Listen. The sea is coming home.' },
      { who: 'anselm', text: 'And far above us — the sun.' },
    ],
    defeat: { who: 'vharos', text: 'Delicious. Rest now. I will keep your little lights warm, inside me, forever.' },
  },
};

// Has this part of the tale been told on this save?
export function taleSeen(save, id, part) { return !!(save.tales && save.tales[id] && save.tales[id][part]); }
export function markTale(save, id, part) {
  if (!save.tales) save.tales = {};
  if (!save.tales[id]) save.tales[id] = {};
  save.tales[id][part] = true;
}
// The lines of a part as this player will hear them (optional lines only with that hero in the roster)
export function taleLines(save, id, part) {
  const t = STORY[id];
  if (!t || !t[part]) return [];
  return t[part].filter((l) => !l.opt || (save.heroes && save.heroes[l.who]));
}
