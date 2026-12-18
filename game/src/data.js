// Lanternfall — card, relic, enemy and night data.
// Three lantern colours drive the whole game: gold guards, azure draws, crimson burns.
// Playing cards of one colour back-to-back builds a chain; the chain is the score engine.

export const COLOURS = {
  gold:    { name: 'Gold',    glyph: '◆', chain: 'Guard: +shield per chain step' },
  azure:   { name: 'Azure',   glyph: '●', chain: 'Flow: draw at chain 2 and 4' },
  crimson: { name: 'Crimson', glyph: '▲', chain: 'Flare: damage grows with chain' },
};

// [id, name, colour, oil cost, rarity, target, effects, flavour]
// effects: dmg, dmgAll, shield, oil, draw, heal, weaken, burn, freeze, splash, score
const C = (id, name, colour, cost, rarity, target, fx, text) =>
  ({ id, name, colour, cost, rarity, target, fx, text });

export const CARDS = [
  // ---- Gold: guard the town, bank oil, hold the line ----
  C('ember-spark','Ember Spark','gold',0,'common','street',{dmg:3},'Deal 3. A match struck against the fog.'),
  C('paper-shield','Paper Shield','gold',1,'common','self',{shield:6},'Gain 6 shield.'),
  C('lamp-trim','Lamp Trim','gold',0,'common','self',{oil:2},'Gain 2 oil. Trim the wick, stretch the night.'),
  C('street-warden','Street Warden','gold',1,'common','street',{dmg:4,shield:4},'Deal 4. Gain 4 shield.'),
  C('brass-bell','Brass Bell','gold',1,'common','all',{weaken:1},'All fog: weaken 1 (intents hit for 1 less).'),
  C('oil-ration','Oil Ration','gold',1,'common','self',{oil:3,draw:1},'Gain 3 oil. Draw 1.'),
  C('gate-lantern','Gate Lantern','gold',2,'uncommon','self',{shield:11},'Gain 11 shield.'),
  C('mending-glow','Mending Glow','gold',2,'uncommon','self',{heal:5,shield:4},'Heal the town 5. Gain 4 shield.'),
  C('sun-chime','Sun Chime','gold',2,'uncommon','all',{dmgAll:4,shield:4},'Deal 4 to all fog. Gain 4 shield.'),
  C('vault-of-dawn','Vault of Dawn','gold',3,'rare','self',{shield:16,oil:2},'Gain 16 shield and 2 oil.'),
  C('gilded-oath','Gilded Oath','gold',1,'uncommon','self',{shield:5,score:12},'Gain 5 shield. +12 Glow score.'),
  C('watchmans-round','Watchman’s Round','gold',2,'uncommon','street',{dmg:7,weaken:1},'Deal 7. Weaken 1.'),
  C('hearth-keeper','Hearth Keeper','gold',1,'common','self',{heal:3,oil:1},'Heal the town 3. Gain 1 oil.'),
  C('aegis-festival','Aegis Festival','gold',3,'rare','all',{shield:10,dmgAll:6},'Gain 10 shield. Deal 6 to all fog.'),

  // ---- Azure: flow, draw, freeze intents, bend the turn ----
  C('mist-reader','Mist Reader','azure',0,'common','self',{draw:1},'Draw 1. Read the fog like a letter.'),
  C('cool-flame','Cool Flame','azure',1,'common','street',{dmg:5},'Deal 5.'),
  C('tide-lamp','Tide Lamp','azure',1,'common','self',{draw:2},'Draw 2.'),
  C('frost-wick','Frost Wick','azure',1,'common','street',{dmg:3,freeze:1},'Deal 3. Freeze: its intent is skipped.'),
  C('river-signal','River Signal','azure',1,'common','self',{oil:1,draw:1},'Gain 1 oil. Draw 1.'),
  C('blue-hour','Blue Hour','azure',2,'uncommon','all',{weaken:2},'All fog: weaken 2.'),
  C('still-pond','Still Pond','azure',1,'uncommon','self',{shield:5,draw:1},'Gain 5 shield. Draw 1.'),
  C('moon-mirror','Moon Mirror','azure',2,'uncommon','street',{dmg:8,draw:1},'Deal 8. Draw 1.'),
  C('deep-current','Deep Current','azure',2,'uncommon','self',{draw:3,oil:1},'Draw 3. Gain 1 oil.'),
  C('glass-harbour','Glass Harbour','azure',3,'rare','self',{draw:3,shield:8},'Draw 3. Gain 8 shield.'),
  C('silent-snow','Silent Snow','azure',2,'rare','all',{freeze:1,dmgAll:2},'Freeze all fog. Deal 2 to all.'),
  C('cartographer','Fog Cartographer','azure',1,'uncommon','self',{draw:2,score:8},'Draw 2. +8 Glow score.'),
  C('lantern-ferry','Lantern Ferry','azure',1,'common','street',{dmg:4,oil:1},'Deal 4. Gain 1 oil.'),
  C('winter-well','Winter Well','azure',0,'uncommon','self',{oil:2,draw:1},'Gain 2 oil. Draw 1. Once per night feels free.'),

  // ---- Crimson: burn it down before the oil runs out ----
  C('flare-dart','Flare Dart','crimson',0,'common','street',{dmg:4},'Deal 4.'),
  C('cinder-kick','Cinder Kick','crimson',1,'common','street',{dmg:7},'Deal 7.'),
  C('ash-veil','Ash Veil','crimson',1,'common','self',{shield:5,score:6},'Gain 5 shield. +6 Glow score.'),
  C('ember-rain','Ember Rain','crimson',2,'common','all',{dmgAll:5},'Deal 5 to all fog.'),
  C('kindling','Kindling','crimson',0,'common','self',{oil:2},'Gain 2 oil. Burn the furniture if you must.'),
  C('pyre-brand','Pyre Brand','crimson',1,'common','street',{dmg:3,burn:3},'Deal 3. Burn 3 (takes 3 at its turn).'),
  C('red-parade','Red Parade','crimson',2,'uncommon','all',{dmgAll:7},'Deal 7 to all fog.'),
  C('heart-of-coal','Heart of Coal','crimson',2,'uncommon','street',{dmg:11},'Deal 11.'),
  C('wildfire-verse','Wildfire Verse','crimson',2,'uncommon','street',{dmg:6,burn:4,splash:3},'Deal 6, burn 4, splash 3 to neighbours.'),
  C('dragon-lantern','Dragon Lantern','crimson',3,'rare','all',{dmgAll:11,burn:2},'Deal 11 to all fog. Burn 2 to all.'),
  C('last-match','Last Match','crimson',1,'rare','street',{dmg:14},'Deal 14. You only get one last match.'),
  C('ember-choir','Ember Choir','crimson',1,'uncommon','self',{draw:1,score:10},'Draw 1. +10 Glow score.'),
  C('scorch-mark','Scorch Mark','crimson',1,'common','street',{dmg:5,weaken:1},'Deal 5. Weaken 1.'),
  C('phoenix-oil','Phoenix Oil','crimson',2,'rare','self',{oil:4,heal:3},'Gain 4 oil. Heal the town 3.'),
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map(c => [c.id, c]));

export const STARTING_DECK = [
  'ember-spark','ember-spark','paper-shield','paper-shield','lamp-trim',
  'cool-flame','mist-reader','tide-lamp','flare-dart','flare-dart',
  'cinder-kick','kindling',
];

export const RELICS = [
  { id:'fog-bell',      glyph:'🔔', name:'Fog Bell',       text:'Each night begins with 6 shield.' },
  { id:'oil-flask',     glyph:'🫙', name:'Bottomless Flask', text:'+1 oil at the start of every turn.' },
  { id:'night-cat',     glyph:'🐈', name:'Watch Cat',      text:'Draw +1 card each turn.' },
  { id:'brass-key',     glyph:'🗝', name:'Brass Key',      text:'The first card each turn costs 1 less oil.' },
  { id:'ember-heart',   glyph:'❤', name:'Ember Heart',    text:'Town max life +8, heal 8 now.' },
  { id:'gold-thread',   glyph:'🧵', name:'Gold Thread',    text:'Gold chains grant +2 extra shield per step.' },
  { id:'azure-prism',   glyph:'🔷', name:'Azure Prism',    text:'Azure chains also gain 1 oil.' },
  { id:'crimson-seal',  glyph:'🔺', name:'Crimson Seal',   text:'Crimson chain damage +2 per step.' },
  { id:'paper-crane',   glyph:'🕊', name:'Paper Crane',    text:'Heal 3 at the start of each night.' },
  { id:'storm-lens',    glyph:'🔍', name:'Storm Lens',     text:'Burn deals +2. Weakened fog stays weak.' },
  { id:'market-token',  glyph:'🪙', name:'Market Token',   text:'Night market offers 4 choices instead of 3.' },
  { id:'dawn-drum',     glyph:'🥁', name:'Dawn Drum',      text:'+25 Glow score each night you clear.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map(r => [r.id, r]));

// Fog kinds: hp base, intent pool. Intents are shown face-up — the fog plays with an open hand.
export const FOG_KINDS = {
  wisp:   { name:'Fog Wisp',     glyph:'👻', hp:14, intents:['attack','dim','attack'] },
  thief:  { name:'Lamp Thief',   glyph:'🦝', hp:18, intents:['steal','attack','dim'] },
  brute:  { name:'Mist Brute',   glyph:'👹', hp:30, intents:['attack','advance','attack'] },
  singer: { name:'Pale Singer',  glyph:'🧜', hp:20, intents:['dim','steal','attack'] },
  hound:  { name:'Ash Hound',    glyph:'🐺', hp:16, intents:['attack','attack','advance'] },
  moonless:{ name:'The Moonless',glyph:'🌑', hp:95, intents:['extinguish','attack','dim','attack'] },
};

export const INTENT_INFO = {
  attack:    { glyph:'⚔', label:'Attack' },
  dim:       { glyph:'🕯', label:'Dim the lamps' },
  steal:     { glyph:'✂', label:'Steal a card' },
  advance:   { glyph:'➤', label:'Advance (+strength)' },
  extinguish:{ glyph:'🌑', label:'Extinguish a colour' },
};

export const STREETS = ['Lantern Row', 'Canal Steps', 'Bell Market'];

// Night plans: fog kind per street (left, centre, right). Night 8 is the boss.
export const NIGHTS = [
  ['wisp','wisp','wisp'],
  ['wisp','thief','wisp'],
  ['hound','wisp','singer'],
  ['thief','brute','hound'],
  ['singer','hound','thief'],
  ['brute','singer','brute'],
  ['hound','brute','singer'],
  ['singer','moonless','hound'],
];

export const DIFFICULTIES = {
  ember:    { name:'Ember',    desc:'A gentler fog. Town life 36, fog −20% life.', townHp:36, fogHp:0.8, fogDmg:0, startOil:7 },
  standard: { name:'Standard', desc:'The intended watch. Town life 30.',           townHp:30, fogHp:1.0, fogDmg:0, startOil:6 },
  blackout: { name:'Blackout', desc:'Thick fog, thin oil. Town life 26, fog +1 damage.', townHp:26, fogHp:1.15, fogDmg:1, startOil:5 },
};
