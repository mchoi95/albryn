// Chronicle texts for the meta screens: the prologue, element histories, the epilogue.

export const PROLOGUE = [
  {
    kicker: 'Here beginneth the Chronicle',
    title: 'Of the Hearthfire and the Wyrm',
    text: 'Before there was a world, there was the Hearthfire of Heaven, and coiled about it lay Vharos, who was hunger with wings. When the wyrm closed its jaws, the Hearthfire burst rather than be eaten. Five sparks fell, and where each one struck the dark it became a Wellspring: Ember and Tide, Thorn and Radiance, and Gloam, which is the quiet between them. Vharos fell after them, and five saints rose from the five springs to chain it beneath the world.',
  },
  {
    kicker: 'Of the Concord',
    title: 'Five Springs, One Realm',
    text: 'Around the Wellsprings grew the realm of Albryn. Smiths at Kharnhold drew courage from the Ember spring; the nuns of the Drowned Abbey kept the Tide; hermits tended the Thorn in the Greenmarch; Aurel raised its Sunspire over the Radiance; and in the Barrow-Fens the Gloam gave the dead their rest. For eleven hundred years the Concord held. Every child learned the wheel: Ember burns Thorn, Thorn drinks Tide, Tide quenches Ember, and Radiance and Gloam unmake each other.',
  },
  {
    kicker: 'Of the Dimming',
    title: 'The Ink Turns Black',
    text: 'In this the one thousand one hundred and seventh year the springs began to sicken. Briars march in rows across the pilgrim roads. The Abbey bells ring under the sea. The Great Forge is cold, and the Sunspire\'s bells toll by themselves at midnight. In the scriptorium of Aurel the gold would no longer take on the page. Below the city, something is gnawing at a chain.',
  },
  {
    kicker: 'Of the Chronicler',
    title: 'Brother Anselm Takes Up the Quill',
    text: 'I am Anselm, illuminator, and what is not written did not happen, so I am writing this. I have a quill, a lantern, and a handful of companions who do not yet know they are heroes. You will lead them. Match the runes of the five springs and their power will answer you. Restore the Wellsprings one by one, and then, God and the saints willing, go down beneath Aurel and see what waits at the bottom of the world.',
  },
];

export const ELEMENT_LORE = [
  {
    history: 'The first spark fell upon a mountain and set its heart alight. The smiths who settled round it learned that fire is a promise: what is struck true is struck once. Saint Kharn forged the first link of the great chain at the Ember Wellspring, and the Cinder Oath of Kharnhold still binds its knights to stand in the fire so that others need not. Its glass is gules, the red of a forge-mouth, and its people are brave, warm, and quick to wrath.',
    strong: 'Thorn', weak: 'Tide',
    creatures: 'Cinder hounds, salamanders of the lava-rivers, forge imps, slag golems, and the forge-drake Ignavar.',
  },
  {
    history: 'The second spark fell into the sea and the sea took it home. Saint Mere walked into the ninth wave and came back speaking for the drowned, and her nuns built an abbey on the shore to keep vigil. Tide is the element of mercy and of carrying: every boat, every prayer, every grief is borne by it. Its glass is azure. Its people are patient and kind, and they mourn too long.',
    strong: 'Ember', weak: 'Thorn',
    creatures: 'Wrack-crabs, merrow, bell-jellies, abbey lampreys, drowned brothers, and the Abbess Merrowyn.',
  },
  {
    history: 'The third spark fell into a forest and took root. Saint Hollin, the Green Hermit, lived for ninety years in a hollow oak above the Thorn Wellspring, and the cathedral that grew around his bones was half built by masons and half by the wood itself. Thorn is patience; the root remembers what the bough forgets. Its glass is vert. Its people are slow to anger and very hard to move, and the wildness in them is never quite asleep.',
    strong: 'Tide', weak: 'Ember',
    creatures: 'Briarlings, Hollin wolves, wodewose, mossback toads, the Antlered, and the Briar-King.',
  },
  {
    history: 'The fourth spark fell upon a hill and would not stop shining. Saint Aurel, the Lamp-King, built a spire to hold it up so that its light would reach every corner of the realm, and the holy city of Aurel grew gilded beneath. Radiance is truth: let nothing be hidden that is just. Its glass is or, the gold of a bell at dawn. Its people are honest to a fault, and the fault is zeal.',
    strong: 'Gloam', weak: 'Gloam',
    creatures: 'Gilded lions, candlewings, choir owls, censer knights, Sunspire griffins, and Aurivane of the Six Wings.',
  },
  {
    history: 'The fifth spark fell last and fell softest, into the low wet country where the light goes out each evening. Saint Orrin laid the dead to rest there and taught that sleep is a mercy, not a defeat. Gloam is rest, and memory, and the hush between the other four. Its glass is purpure, violet as a grave-stone at dusk. Its people are gentle and remember everything, and their vice is despair.',
    strong: 'Radiance', weak: 'Radiance',
    creatures: 'Barrow wights, bog lanterns, fen bats, grave spiders, mothlings, and Mother Nocturne of the Mothwood.',
  },
];

export const WHEEL_TEXT = 'Ember burns Thorn. Thorn drinks Tide. Tide quenches Ember. Each strikes its prey for double and its master for half. Radiance and Gloam, the day and the night, each strike the other for double. Grace runes heal the company; Blight runes, sown by the enemy, are dead glass that powers nothing.';

export const EPILOGUE = {
  title: 'Here Endeth the Chronicle',
  text: 'And so the Eclipse Wyrm was broken like a window struck by a stone, and every shard of it was a colour, and every colour fell home to its Wellspring. The sun came back over Aurel at the ninth hour. The bells of the Sunspire rang for a day and a night, and not one of them rang by itself. The springs run clear. The chain is gone, for there is nothing left to bind. I have written all of it down, and the gold takes on the page again.',
  signoff: 'Written in the scriptorium of the Sunspire by the hand of Brother Anselm, illuminator, in the one thousand one hundred and seventh year of the Concord. Pray for the scribe.',
};

export const CREDITS = [
  ['The Chronicle of Albryn', 'a puzzle of runes and glass'],
  ['World, words & heraldry', 'an original realm, written for this chronicle'],
  ['Glass, music & sound', 'every pane and note made in code, with no samples'],
  ['Thanks', 'to every hero who answered the call'],
];
