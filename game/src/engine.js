// Lanternfall engine — pure, seeded, DOM-free. The UI renders this state; tests drive it in Node.
// Core loop: three streets of fog show their intents face-up. You answer with a hand of lantern
// cards. Oil is one shared pool for every strong card, so a big crimson turn starves tomorrow's
// gold guard. Same-colour cards back-to-back build a chain: gold shields, azure draws, crimson flares.

import { CARD_BY_ID, STARTING_DECK, RELICS, RELIC_BY_ID, FOG_KINDS, NIGHTS, STREETS, DIFFICULTIES } from './data.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function seedFromString(s) {
  let h = 2166136261;
  for (const ch of String(s)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

const clone = o => JSON.parse(JSON.stringify(o));

export function createRun(seedText = 'lantern', difficulty = 'standard') {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.standard;
  const state = {
    version: 1,
    seedText: String(seedText),
    seed: seedFromString(seedText),
    rngState: seedFromString(seedText),
    difficulty,
    phase: 'title',           // title | play | market | win | loss
    night: 0,                 // 1..8 once playing
    turn: 0,
    townHp: diff.townHp,
    townMax: diff.townHp,
    shield: 0,
    oil: diff.startOil,
    oilMax: 12,
    score: 0,
    deck: [...STARTING_DECK],
    drawPile: [], hand: [], discard: [], playedThisTurn: [],
    relics: [],
    streets: [],              // {name, fog:{kind,name,glyph,hp,maxHp,intent,intentValue,weaken,burn,frozen,strength}|null}
    chain: { colour: null, count: 0 },
    extinguished: null,       // colour the Moonless has snuffed this turn
    firstCardPlayed: false,
    market: null,             // {offers:[{kind:'card'|'relic'|'remove'|'heal', id?}]}
    log: [],
    stats: { cardsPlayed: 0, chains: 0, bestChain: 0, fogBanished: 0, damageDealt: 0 },
  };
  return state;
}

function rng(state) {
  // mulberry32 step stored in state so a saved run resumes identically.
  let a = state.rngState | 0;
  a = (a + 0x6D2B79F5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  state.rngState = a >>> 0;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const ri = (state, n) => Math.floor(rng(state) * n);
function shuffle(state, arr) {
  for (let i = arr.length - 1; i > 0; i--) { const j = ri(state, i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
  return arr;
}
const has = (state, relic) => state.relics.includes(relic);
function log(state, msg) { state.log.push(msg); if (state.log.length > 60) state.log.shift(); }

export function cardCost(state, card) {
  let cost = card.cost;
  if (state.extinguished === card.colour) cost += 1;
  if (has(state, 'brass-key') && !state.firstCardPlayed) cost -= 1;
  return Math.max(0, cost);
}

function rollIntent(state, fog) {
  const kind = FOG_KINDS[fog.kind];
  fog.intent = kind.intents[ri(state, kind.intents.length)];
  const nightScale = Math.floor((state.night - 1) / 2);
  const base = { attack: 5 + nightScale, dim: 2, steal: 1, advance: 2, extinguish: 1 }[fog.intent];
  fog.intentValue = base + (fog.intent === 'attack' ? fog.strength + (DIFFICULTIES[state.difficulty].fogDmg || 0) : 0);
}

export function startRun(state) {
  state.phase = 'play';
  state.night = 0;
  startNight(state, 1);
  return state;
}

export function startNight(state, night) {
  state.night = night;
  state.turn = 0;
  state.phase = 'play';
  state.market = null;
  state.extinguished = null;
  state.drawPile = shuffle(state, [...state.deck]);
  state.hand = []; state.discard = []; state.playedThisTurn = [];
  state.shield = has(state, 'fog-bell') ? 6 : 0;
  if (has(state, 'paper-crane')) state.townHp = Math.min(state.townMax, state.townHp + 3);
  const diff = DIFFICULTIES[state.difficulty];
  state.streets = NIGHTS[night - 1].map((kindId, i) => {
    const kind = FOG_KINDS[kindId];
    const hp = Math.round((kind.hp + (night - 1) * 3) * diff.fogHp);
    const fog = {
      kind: kindId, name: kind.name, glyph: kind.glyph,
      hp, maxHp: hp, intent: 'attack', intentValue: 0,
      weaken: 0, burn: 0, frozen: false, strength: 0,
    };
    rollIntent(state, fog);
    return { name: STREETS[i], fog };
  });
  log(state, `Night ${night} of 8 — ${night === 8 ? 'the Moonless comes down Bell Market.' : 'fog on all three streets.'}`);
  startTurn(state, true);
}

function drawCards(state, n) {
  for (let i = 0; i < n; i++) {
    if (state.drawPile.length === 0) {
      if (state.discard.length === 0) return;
      state.drawPile = shuffle(state, state.discard);
      state.discard = [];
    }
    if (state.hand.length < 9) state.hand.push(state.drawPile.pop());
    else state.discard.push(state.drawPile.pop());
  }
}

function startTurn(state, first = false) {
  state.turn += 1;
  state.firstCardPlayed = false;
  state.chain = { colour: null, count: 0 };
  state.playedThisTurn = [];
  const diff = DIFFICULTIES[state.difficulty];
  state.oil = Math.min(state.oilMax, (first ? diff.startOil : state.oil) + (first ? 0 : 3) + (has(state, 'oil-flask') ? 1 : 0));
  drawCards(state, 5 + (has(state, 'night-cat') ? 1 : 0));
}

function damageFog(state, streetIdx, amount) {
  const street = state.streets[streetIdx];
  if (!street || !street.fog || amount <= 0) return;
  street.fog.hp -= amount;
  state.stats.damageDealt += amount;
  state.score += amount;
  if (street.fog.hp <= 0) {
    log(state, `${street.fog.name} on ${street.name} dissolves into harmless mist.`);
    state.stats.fogBanished += 1;
    state.score += 15;
    street.fog = null;
  }
}

export function livingStreets(state) {
  return state.streets.map((s, i) => (s.fog ? i : -1)).filter(i => i >= 0);
}

/** Play hand[handIdx] at street targetIdx (ignored for self/all cards). Returns {ok, reason?}. */
export function playCard(state, handIdx, targetIdx = 1) {
  if (state.phase !== 'play') return { ok: false, reason: 'not playing' };
  const cardId = state.hand[handIdx];
  if (!cardId) return { ok: false, reason: 'no such card' };
  const card = CARD_BY_ID[cardId];
  const cost = cardCost(state, card);
  if (cost > state.oil) return { ok: false, reason: `needs ${cost} oil, you have ${state.oil}` };
  if (card.target === 'street' && !state.streets[targetIdx]?.fog) {
    const living = livingStreets(state);
    if (living.length === 0) return { ok: false, reason: 'no fog left' };
    targetIdx = living[0];
  }
  state.oil -= cost;
  state.hand.splice(handIdx, 1);
  state.discard.push(cardId);
  state.playedThisTurn.push(cardId);
  state.firstCardPlayed = true;
  state.stats.cardsPlayed += 1;

  // Chain bookkeeping: same colour as the previous card extends the chain.
  if (state.chain.colour === card.colour) state.chain.count += 1;
  else state.chain = { colour: card.colour, count: 1 };
  const chain = state.chain.count;
  if (chain >= 2) { state.stats.chains += 1; state.score += chain * 2; }
  state.stats.bestChain = Math.max(state.stats.bestChain, chain);

  const fx = card.fx;
  let dmgBonus = 0;
  if (card.colour === 'crimson' && chain >= 2) {
    dmgBonus = (chain - 1) * (2 + (has(state, 'crimson-seal') ? 2 : 0));
  }
  if (fx.dmg) damageFog(state, targetIdx, fx.dmg + dmgBonus);
  if (fx.splash) { damageFog(state, targetIdx - 1, fx.splash); damageFog(state, targetIdx + 1, fx.splash); }
  if (fx.dmgAll) for (let i = 0; i < 3; i++) damageFog(state, i, fx.dmgAll + dmgBonus);
  const applyTo = fn => {
    if (card.target === 'all') state.streets.forEach(s => s.fog && fn(s.fog));
    else if (card.target === 'street' && state.streets[targetIdx]?.fog) fn(state.streets[targetIdx].fog);
  };
  if (fx.weaken) applyTo(f => { f.weaken += fx.weaken; });
  if (fx.burn) applyTo(f => { f.burn += fx.burn + (has(state, 'storm-lens') ? 2 : 0); });
  if (fx.freeze) applyTo(f => { f.frozen = true; });
  if (fx.shield) state.shield += fx.shield;
  if (fx.oil) state.oil = Math.min(state.oilMax, state.oil + fx.oil);
  if (fx.heal) state.townHp = Math.min(state.townMax, state.townHp + fx.heal);
  if (fx.score) state.score += fx.score;
  if (fx.draw) drawCards(state, fx.draw);

  // Chain payoffs, visible on the table as linked lanterns.
  if (chain >= 2 && card.colour === 'gold') {
    const gain = chain + (has(state, 'gold-thread') ? 2 : 0);
    state.shield += gain;
    log(state, `Gold chain ×${chain}: +${gain} shield.`);
  }
  if (card.colour === 'azure' && (chain === 2 || chain === 4)) {
    drawCards(state, 1);
    if (has(state, 'azure-prism')) state.oil = Math.min(state.oilMax, state.oil + 1);
    log(state, `Azure chain ×${chain}: draw 1.`);
  }
  if (chain >= 2 && card.colour === 'crimson') log(state, `Crimson chain ×${chain}: +${dmgBonus} flare damage.`);

  checkNightEnd(state);
  return { ok: true, card, chain };
}

function checkNightEnd(state) {
  if (state.phase !== 'play') return;
  if (livingStreets(state).length > 0) return;
  state.score += 40 + state.night * 10 + (has(state, 'dawn-drum') ? 25 : 0);
  if (state.night >= 8) {
    state.phase = 'win';
    state.score += state.townHp * 5;
    log(state, 'Dawn. The Moonless is gone and every lantern still burns.');
  } else {
    openMarket(state);
  }
}

export function endTurn(state) {
  if (state.phase !== 'play') return { ok: false };
  const dark = state.oil === 0; // an empty oil pool means a dark town: fog hits harder
  for (const street of state.streets) {
    const fog = street.fog;
    if (!fog) continue;
    if (fog.burn > 0) {
      const idx = state.streets.indexOf(street);
      damageFog(state, idx, fog.burn);
      fog.burn = 0;
      if (!street.fog) continue;
    }
    if (fog.frozen) {
      fog.frozen = false;
      log(state, `${fog.name} is frozen solid and skips its intent.`);
    } else if (fog.intent === 'attack') {
      let hit = Math.max(0, fog.intentValue - fog.weaken) + (dark ? 1 : 0);
      const blocked = Math.min(state.shield, hit);
      state.shield -= blocked; hit -= blocked;
      state.townHp -= hit;
      log(state, `${fog.name} hits ${street.name} for ${fog.intentValue}${blocked ? ` (${blocked} shielded)` : ''}.`);
    } else if (fog.intent === 'dim') {
      const lost = Math.min(state.oil, Math.max(0, fog.intentValue - fog.weaken));
      state.oil -= lost;
      log(state, `${fog.name} dims the lamps: −${lost} oil.`);
    } else if (fog.intent === 'steal') {
      if (state.hand.length) {
        const stolen = state.hand.splice(ri(state, state.hand.length), 1)[0];
        state.discard.push(stolen);
        log(state, `${fog.name} steals ${CARD_BY_ID[stolen].name} from your hand.`);
      } else log(state, `${fog.name} finds no card to steal.`);
    } else if (fog.intent === 'advance') {
      fog.strength += fog.intentValue;
      log(state, `${fog.name} advances. Its attacks grow by ${fog.intentValue}.`);
    } else if (fog.intent === 'extinguish') {
      const colours = ['gold', 'azure', 'crimson'];
      state.extinguished = colours[ri(state, 3)];
      log(state, `The Moonless extinguishes ${state.extinguished}: those cards cost +1 oil next turn.`);
    }
    if (!has(state, 'storm-lens')) fog.weaken = 0;
    if (state.townHp <= 0) {
      state.townHp = 0;
      state.phase = 'loss';
      log(state, 'The last lantern goes out. The fog keeps the town.');
      return { ok: true };
    }
  }
  if (state.phase !== 'play') return { ok: true };
  checkNightEnd(state);
  if (state.phase !== 'play') return { ok: true };
  // Leftover hand is discarded; shield halves overnight vigilance.
  state.discard.push(...state.hand);
  state.hand = [];
  state.shield = Math.floor(state.shield / 2);
  for (const street of state.streets) if (street.fog) rollIntent(state, street.fog);
  startTurn(state);
  return { ok: true };
}

// ---- Night market: draft a card, take a relic, thin the deck, or mend the town ----
export function openMarket(state) {
  state.phase = 'market';
  const offers = [];
  const pool = Object.values(CARD_BY_ID).filter(c => c.rarity !== 'common' || rng(state) < 0.5);
  const picks = shuffle(state, [...pool]).slice(0, 2);
  for (const c of picks) offers.push({ kind: 'card', id: c.id });
  const relicPool = RELICS.filter(r => !state.relics.includes(r.id));
  if (relicPool.length) offers.push({ kind: 'relic', id: relicPool[ri(state, relicPool.length)].id });
  offers.push({ kind: 'remove' });
  if (has(state, 'market-token')) offers.push({ kind: 'heal' });
  state.market = { offers: shuffle(state, offers) };
  log(state, `Night ${state.night} cleared. The night market opens under the awnings.`);
}

export function chooseMarket(state, offerIdx, removeCardId = null) {
  if (state.phase !== 'market' || !state.market) return { ok: false };
  const offer = state.market.offers[offerIdx];
  if (!offer) return { ok: false };
  if (offer.kind === 'card') {
    state.deck.push(offer.id);
    log(state, `Added ${CARD_BY_ID[offer.id].name} to your deck (${state.deck.length} cards).`);
  } else if (offer.kind === 'relic') {
    state.relics.push(offer.id);
    if (offer.id === 'ember-heart') { state.townMax += 8; state.townHp = Math.min(state.townMax, state.townHp + 8); }
    log(state, `Relic claimed: ${RELIC_BY_ID[offer.id].name}.`);
  } else if (offer.kind === 'remove') {
    const id = removeCardId && state.deck.includes(removeCardId)
      ? removeCardId
      : state.deck.find(c => CARD_BY_ID[c].rarity === 'common') || state.deck[0];
    state.deck.splice(state.deck.indexOf(id), 1);
    log(state, `Burned ${CARD_BY_ID[id].name} for kindling. Deck thinned to ${state.deck.length}.`);
  } else if (offer.kind === 'heal') {
    state.townHp = Math.min(state.townMax, state.townHp + 8);
    log(state, 'The market menders patch the town: +8 life.');
  }
  state.market = null;
  startNight(state, state.night + 1);
  return { ok: true, offer };
}

export function serialize(state) { return JSON.stringify(state); }
export function deserialize(json) {
  const s = JSON.parse(json);
  return s && s.version === 1 ? s : null;
}
export { clone as cloneState };
