// Lanternfall UI — renders the pure engine, paints the night-town backdrop, wires mouse + keyboard.
// Screens: title (difficulty + seed), the three-street table, night market, win, loss, help.
// ?seed=<text> reproduces a run; ?shot=title|play|win|loss stages a deterministic screenshot state.

import { CARDS, CARD_BY_ID, RELIC_BY_ID, INTENT_INFO, COLOURS, DIFFICULTIES } from './data.js';
import { createRun, startRun, startNight, playCard, endTurn, chooseMarket, cardCost, serialize, deserialize } from './engine.js';
import { sfx, setMuted, isMuted } from './audio.js';

const app = document.getElementById('app');
const params = new URLSearchParams(location.search);
const SAVE_KEY = 'lanternfall-save-v1';

let state = createRun(params.get('seed') || 'first-lantern', params.get('difficulty') || 'standard');
let selected = -1;          // hand index
let target = 1;             // street index
let showHelp = false;
let toastMsg = '';
let toastTimer = 0;

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ART = { gold: '🏮', azure: '🌊', crimson: '🔥' };

function toast(msg) {
  toastMsg = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastMsg = ''; render(); }, 2400);
  render();
}
function save() {
  try { if (state.phase !== 'title') localStorage.setItem(SAVE_KEY, serialize(state)); } catch { /* private mode */ }
}
function loadSave() {
  try { const raw = localStorage.getItem(SAVE_KEY); return raw ? deserialize(raw) : null; } catch { return null; }
}

// ---------- backdrop: rooftops, lit windows, drifting fog, hanging lanterns ----------
function paintBackdrop() {
  const cv = document.getElementById('backdrop');
  const g = cv.getContext('2d');
  const W = cv.width, H = cv.height;
  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a0f2e'); sky.addColorStop(0.55, '#141b45'); sky.addColorStop(1, '#1d1440');
  g.fillStyle = sky; g.fillRect(0, 0, W, H);
  // stars + moon
  let s = 1234567; const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  g.fillStyle = 'rgba(255,244,214,.8)';
  for (let i = 0; i < 170; i++) { const x = rnd() * W, y = rnd() * H * 0.5, r = rnd() * 1.4 + 0.3; g.globalAlpha = 0.25 + rnd() * 0.7; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  const moon = g.createRadialGradient(1120, 92, 8, 1120, 92, 90);
  moon.addColorStop(0, 'rgba(255,240,200,.95)'); moon.addColorStop(0.35, 'rgba(255,240,200,.35)'); moon.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = moon; g.fillRect(1010, 0, 220, 200);
  g.fillStyle = '#f7ead0'; g.beginPath(); g.arc(1120, 92, 30, 0, 7); g.fill();
  g.fillStyle = '#141b45'; g.beginPath(); g.arc(1136, 82, 26, 0, 7); g.fill();
  // rooftops with lit windows
  const roof = (baseY, colour, winAlpha) => {
    g.fillStyle = colour;
    let x = -20;
    while (x < W + 40) {
      const w = 90 + rnd() * 130, h = 90 + rnd() * 150;
      g.fillRect(x, baseY - h, w, h);
      g.beginPath(); g.moveTo(x - 8, baseY - h); g.lineTo(x + w / 2, baseY - h - 34 - rnd() * 26); g.lineTo(x + w + 8, baseY - h); g.closePath(); g.fill();
      for (let wy = baseY - h + 18; wy < baseY - 16; wy += 26)
        for (let wx = x + 12; wx < x + w - 14; wx += 24)
          if (rnd() < 0.42) { g.fillStyle = `rgba(255,196,86,${winAlpha * (0.5 + rnd() * 0.5)})`; g.fillRect(wx, wy, 9, 12); g.fillStyle = colour; }
      x += w + 6;
    }
  };
  roof(H + 10, '#10163a', 0.55);
  roof(H + 26, '#080d28', 0.95);
  // lantern strings
  for (const [y0, sag] of [[64, 46], [128, 60]]) {
    g.strokeStyle = 'rgba(20,16,40,.9)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(-10, y0);
    g.quadraticCurveTo(W / 2, y0 + sag * 2, W + 10, y0 - 12); g.stroke();
    const cols = ['#f5c04e', '#4fc3e8', '#f0604e'];
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13;
      const x = -10 + t * (W + 20);
      const y = (1 - t) * (1 - t) * y0 + 2 * (1 - t) * t * (y0 + sag * 2) + t * t * (y0 - 12);
      const c = cols[i % 3];
      const glow = g.createRadialGradient(x, y + 16, 2, x, y + 16, 34);
      glow.addColorStop(0, c + 'cc'); glow.addColorStop(1, c + '00');
      g.fillStyle = glow; g.fillRect(x - 36, y - 18, 72, 72);
      g.fillStyle = c; g.beginPath(); g.ellipse(x, y + 16, 9, 12, 0, 0, 7); g.fill();
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(x - 3, y + 11, 3, 5, 0, 0, 7); g.fill();
    }
  }
  // fog banks
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = H * 0.42 + rnd() * H * 0.5, r = 90 + rnd() * 200;
    const fog = g.createRadialGradient(x, y, 0, x, y, r);
    fog.addColorStop(0, 'rgba(168,182,230,.10)'); fog.addColorStop(1, 'rgba(168,182,230,0)');
    g.fillStyle = fog; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
}

// ---------- rendering ----------
function cardHtml(cardId, i = -1) {
  const c = CARD_BY_ID[cardId];
  const cost = state.phase === 'play' ? cardCost(state, c) : c.cost;
  const afford = state.phase !== 'play' || cost <= state.oil;
  return `<button class="card ${c.colour} ${i === selected ? 'selected' : ''} ${afford ? '' : 'unaffordable'}"
      ${i >= 0 ? `data-card="${i}"` : ''} aria-label="${esc(c.name)}, cost ${cost} oil. ${esc(c.text)}">
    <span class="cost" title="oil cost">${cost}</span>
    <span class="cname">${esc(c.name)}</span>
    <span class="suit">${COLOURS[c.colour].glyph} ${COLOURS[c.colour].name} · ${c.target === 'street' ? 'one street' : c.target === 'all' ? 'all streets' : 'town'}</span>
    <span class="art">${ART[c.colour]}</span>
    <span class="ctext">${esc(c.text)}</span>
    <span class="rarity">${c.rarity}</span>
    ${i >= 0 ? `<span class="key">${i + 1}</span>` : ''}
  </button>`;
}

function intentText(fog) {
  const info = INTENT_INFO[fog.intent];
  const v = fog.intentValue;
  const what = {
    attack: `attack town for <b>${Math.max(0, v - fog.weaken)}</b>`,
    dim: `dim lamps: <b>−${Math.max(0, v - fog.weaken)} oil</b>`,
    steal: `<b>steal a card</b> from your hand`,
    advance: `<b>advance</b>: +${v} strength`,
    extinguish: `<b>extinguish a colour</b> (+1 cost)`,
  }[fog.intent];
  return `${info.glyph} Fog hand: ${what}`;
}

function streetHtml(street, i) {
  const fog = street.fog;
  const selCard = selected >= 0 ? CARD_BY_ID[state.hand[selected]] : null;
  const targetable = fog && selCard && selCard.target === 'street';
  if (!fog) return `<section class="street"><h3>${street.name}</h3>
    <div class="cleared"><span class="glyph">🏮</span>Street clear.<br>The lanterns hold.</div></section>`;
  const badges = [
    fog.weaken ? `🪶 weakened −${fog.weaken}` : '',
    fog.burn ? `🔥 burning ${fog.burn}` : '',
    fog.frozen ? '❄ frozen' : '',
    fog.strength ? `➤ strength +${fog.strength}` : '',
  ].filter(Boolean).join(' · ');
  return `<section class="street ${targetable ? 'targetable' : ''} ${target === i && selCard ? 'targeted' : ''}" data-street="${i}">
    <h3>${street.name}</h3>
    <div class="fog"><div class="glyph">${fog.glyph}</div><div class="name">${fog.name}</div>
      <div class="foghp"><div style="width:${Math.max(0, fog.hp / fog.maxHp * 100)}%"></div></div>
      <div class="foghptext">❤ ${Math.max(0, fog.hp)} / ${fog.maxHp} life</div>
      <div class="intent">${intentText(fog)}</div>
      <div class="badges">${badges}</div>
    </div></section>`;
}

function topbarHtml() {
  const dots = Array.from({ length: 8 }, (_, i) => i < state.night ? '●' : '○').join('');
  const oilPips = '🪔'.repeat(Math.min(state.oil, 12)) || '—';
  return `<header class="topbar">
    <div class="logo">🏮 Lanternfall <small>灯落</small></div>
    <div class="stat">Night <b>${Math.max(1, state.night)}</b>/8 <span class="nightdots">${dots}</span></div>
    <div class="stat">🏘 Town <b>${state.townHp}</b>/${state.townMax}
      <span class="hpbar"><span class="hpfill" style="display:block;width:${state.townHp / state.townMax * 100}%"></span></span></div>
    <div class="stat">🛡 Shield <b>${state.shield}</b></div>
    <div class="stat">Oil <b>${state.oil}</b>/${state.oilMax} <span class="oilpips">${oilPips}</span></div>
    <div class="stat">✦ Glow <b>${state.score}</b></div>
    <div class="relics">${state.relics.map(r => `<span class="relic" title="${esc(RELIC_BY_ID[r].name)}: ${esc(RELIC_BY_ID[r].text)}">${RELIC_BY_ID[r].glyph}</span>`).join('')}</div>
    <div class="spacer"></div>
    <div class="stat" title="seed">🌱 ${esc(state.seedText)} · ${DIFFICULTIES[state.difficulty].name}</div>
    <button class="iconbtn" data-act="mute">${isMuted() ? '🔇 Sound' : '🔊 Sound'}</button>
    <button class="iconbtn" data-act="help">? Help (H)</button>
    <button class="iconbtn" data-act="restart">↺ New run</button>
  </header>`;
}

function tableHtml() {
  const chainOrbs = state.playedThisTurn.map((id, i) => {
    const c = CARD_BY_ID[id];
    return `${i ? '<span class="link"></span>' : ''}<span class="orb ${c.colour}" title="${esc(c.name)}">${COLOURS[c.colour].glyph}</span>`;
  }).join('');
  const chainText = state.chain.count >= 2
    ? `${COLOURS[state.chain.colour].name} chain ×${state.chain.count} — ${COLOURS[state.chain.colour].chain}`
    : state.chain.count === 1
      ? `Chain started: play another ${COLOURS[state.chain.colour].name} card to link it.`
      : 'Play same-colour cards back-to-back to build a chain.';
  return `${topbarHtml()}
  <div class="streets">${state.streets.map(streetHtml).join('')}</div>
  <div class="midrow">
    <div class="chainbox"><span class="label">Lantern chain</span>
      <span class="orbs">${chainOrbs || '<span class="chaintext">—</span>'}</span>
      <span class="chaintext">${chainText}</span>
      ${state.extinguished ? `<span class="extinguished">🌑 ${COLOURS[state.extinguished].name} extinguished: +1 oil cost</span>` : ''}
      ${state.oil === 0 ? '<span class="extinguished">⚠ Oil empty: the dark town takes +1 damage</span>' : ''}
    </div>
    <div class="log">${state.log.slice(-3).map(l => `<div>${esc(l)}</div>`).join('')}</div>
  </div>
  <div class="handrow">
    <div class="piles"><div class="pile">🂠</div><div class="pilelabel">Deck<br>${state.drawPile.length}</div></div>
    <div class="hand">${state.hand.map((id, i) => cardHtml(id, i)).join('') || '<div class="chaintext">Hand empty — end the turn.</div>'}</div>
    <div class="piles"><div class="pile">♻</div><div class="pilelabel">Discard<br>${state.discard.length}</div></div>
    <button class="endturn" data-act="end">End turn<small>Space · fog acts on its intents</small></button>
  </div>`;
}

function titleHtml() {
  const saved = loadSave();
  const diffs = Object.entries(DIFFICULTIES).map(([id, d]) =>
    `<button class="diff ${state.difficulty === id ? 'sel' : ''}" data-diff="${id}">${d.name}<small>${d.desc}</small></button>`).join('');
  return `${topbarHtml()}
  <div class="overlay"><div class="sheet">
    <h1>🏮 Lanternfall 灯落</h1>
    <p class="sub">You are the lantern-keeper of a fog-bound town. For <b>eight nights</b>, mist creatures
    press down <b>three streets</b> — and the fog plays with an open hand: every intent is shown face-up.
    Answer with gold, azure and crimson lantern cards, mind the one shared pool of oil,
    and on the eighth night face <b>The Moonless</b>, who snuffs out a whole colour.</p>
    <div class="rules">
      <div class="rule"><b>◆ Gold guards</b>Shield and oil. Gold chains add shield every step.</div>
      <div class="rule"><b>● Azure flows</b>Draw and freeze intents. Azure chains draw more cards.</div>
      <div class="rule"><b>▲ Crimson flares</b>Burn the fog down. Crimson chains multiply damage.</div>
      <div class="rule"><b>🪔 One oil pool</b>Strong cards drink from the same oil. Empty oil = a dark town that takes +1 damage.</div>
      <div class="rule"><b>🌙 Night market</b>Clear a night, then draft a card, claim a relic, or thin your deck. ${CARDS.length} cards, 12 relics.</div>
      <div class="rule"><b>⌨ Keyboard + mouse</b>Click a card, click a street. Or 1–9 select, ←/→ aim, Enter play, Space end turn.</div>
    </div>
    <div class="diffrow">${diffs}</div>
    <button class="bigbtn" data-act="start">Light the lanterns</button>
    ${saved && saved.phase !== 'title' ? `<button class="ghostbtn" data-act="continue">Continue night ${saved.night} (Glow ${saved.score})</button>` : ''}
    <div class="seedrow">Seed <input id="seed" value="${esc(state.seedText)}" maxlength="24"> — same seed, same fog. Offline, no account, synthesized sound.</div>
  </div></div>`;
}

function marketHtml() {
  const offers = state.market.offers.map((o, i) => {
    if (o.kind === 'card') return `<button class="offer" data-offer="${i}">${cardHtml(o.id)}<h4>Draft this card</h4><p>It joins your deck for the remaining nights.</p></button>`;
    if (o.kind === 'relic') { const r = RELIC_BY_ID[o.id]; return `<button class="offer" data-offer="${i}"><span class="big">${r.glyph}</span><h4>${r.name}</h4><p>${r.text}</p></button>`; }
    if (o.kind === 'remove') return `<button class="offer" data-offer="${i}"><span class="big">🔥</span><h4>Burn a weak card</h4><p>Thin your deck: a basic card becomes kindling, so your best cards come up more often.</p></button>`;
    return `<button class="offer" data-offer="${i}"><span class="big">🧵</span><h4>Mend the town</h4><p>Heal 8 town life before the next night.</p></button>`;
  }).join('');
  return `${tableHtml()}
  <div class="overlay"><div class="sheet">
    <h2>🌙 Night ${state.night} cleared — the night market</h2>
    <p class="sub">Under the awnings, one choice before the fog returns. Town ${state.townHp}/${state.townMax} · deck ${state.deck.length} cards · Glow ${state.score}.</p>
    <div class="offers">${offers}</div>
  </div></div>`;
}

function endHtml(won) {
  const s = state.stats;
  return `${tableHtml()}
  <div class="overlay"><div class="sheet">
    <h2>${won ? '🌅 Dawn over Lanternfall' : '🌑 The last lantern goes out'}</h2>
    <p class="sub">${won
      ? 'The Moonless dissolves, the market bells ring, and every street still burns. You kept the town lit for all eight nights.'
      : `The fog keeps the town on night ${state.night}. Somewhere in the mist, a lantern is still warm — light it again.`}</p>
    <div class="stats">
      <span><b>${state.score}</b>Glow score</span>
      <span><b>${state.night}/8</b>nights</span>
      <span><b>${s.fogBanished}</b>fog banished</span>
      <span><b>×${s.bestChain}</b>best chain</span>
      <span><b>${s.cardsPlayed}</b>cards played</span>
      <span><b>${state.deck.length}</b>deck size</span>
    </div>
    <button class="bigbtn" data-act="again">Play again (same seed)</button>
    <button class="ghostbtn" data-act="restart">New seed / difficulty</button>
  </div></div>`;
}

function helpHtml() {
  return `<div class="overlay"><div class="sheet">
    <h2>How to keep the lanterns</h2>
    <div class="rules">
      <div class="rule"><b>Read the fog hand</b>Each street shows its intent: attack, dim your oil, steal a card, advance, or (the Moonless) extinguish a colour. Plan around it.</div>
      <div class="rule"><b>Chains</b>Same colour back-to-back: gold +shield per step, azure draws at ×2/×4, crimson +damage per step. Switching colour resets the chain.</div>
      <div class="rule"><b>Oil is shared</b>You gain 3 oil a turn and keep leftovers. Cards cost 0–3. Ending a turn on 0 oil darkens the town (+1 damage taken).</div>
      <div class="rule"><b>Shield</b>Blocks attacks, then halves at end of turn. Weakened fog hits for less; frozen fog skips its intent; burning fog takes damage first.</div>
      <div class="rule"><b>Eight nights</b>Clear all three streets to open the night market: draft, relic, or deck-thinning. Night 8: the Moonless in the centre street.</div>
      <div class="rule"><b>Controls</b>Click card → click street (or click card twice). Keys: 1–9 select, ←/→ or A/D aim, Enter play, Space end turn, M mute, H help.</div>
    </div>
    <button class="bigbtn" data-act="help">Back to the watch</button>
  </div></div>`;
}

function render() {
  let html;
  if (state.phase === 'title') html = titleHtml();
  else if (state.phase === 'market') html = marketHtml();
  else if (state.phase === 'win') html = endHtml(true);
  else if (state.phase === 'loss') html = endHtml(false);
  else html = tableHtml();
  if (showHelp) html += helpHtml();
  if (toastMsg) html += `<div class="toast">${esc(toastMsg)}</div>`;
  app.innerHTML = html;
}

// ---------- actions ----------
function tryPlay(i, streetIdx) {
  const before = state.streets.map(s => s.fog?.hp ?? 0).join(',');
  const res = playCard(state, i, streetIdx);
  if (!res.ok) { sfx.denied(); toast(`Can't play that: ${res.reason}.`); return; }
  sfx.play(res.card.colour, res.chain);
  if (res.chain >= 2) sfx.chain(res.chain);
  if (state.streets.map(s => s.fog?.hp ?? 0).join(',') !== before) sfx.hit();
  if (state.phase === 'win') sfx.win();
  if (state.phase === 'market') sfx.market();
  selected = -1;
  save(); render();
}
function doEndTurn() {
  if (state.phase !== 'play') return;
  const hpBefore = state.townHp;
  endTurn(state);
  if (state.townHp < hpBefore) sfx.hurt(); else sfx.turn();
  if (state.phase === 'loss') sfx.loss();
  if (state.phase === 'win') sfx.win();
  selected = -1;
  save(); render();
}

app.addEventListener('click', e => {
  const cardEl = e.target.closest('[data-card]');
  const streetEl = e.target.closest('[data-street]');
  const diffEl = e.target.closest('[data-diff]');
  const offerEl = e.target.closest('[data-offer]');
  const actEl = e.target.closest('[data-act]');
  if (diffEl) {
    state = createRun(document.getElementById('seed')?.value || state.seedText, diffEl.dataset.diff);
    render(); return;
  }
  if (offerEl) {
    chooseMarket(state, Number(offerEl.dataset.offer));
    sfx.market(); selected = -1; save(); render(); return;
  }
  if (actEl) {
    const act = actEl.dataset.act;
    if (act === 'start') {
      const seed = document.getElementById('seed')?.value.trim() || 'first-lantern';
      state = startRun(createRun(seed, state.difficulty));
      selected = -1; sfx.market(); save(); render();
    } else if (act === 'continue') {
      const saved = loadSave(); if (saved) { state = saved; selected = -1; render(); }
    } else if (act === 'again') {
      state = startRun(createRun(state.seedText, state.difficulty));
      selected = -1; save(); render();
    } else if (act === 'restart') {
      state = createRun(state.seedText, state.difficulty); selected = -1; render();
    } else if (act === 'end') doEndTurn();
    else if (act === 'mute') { setMuted(!isMuted()); render(); }
    else if (act === 'help') { showHelp = !showHelp; render(); }
    return;
  }
  if (cardEl) {
    const i = Number(cardEl.dataset.card);
    const card = CARD_BY_ID[state.hand[i]];
    if (selected === i) { tryPlay(i, target); return; }
    selected = i;
    if (card.target !== 'street') { tryPlay(i, target); return; }
    const living = state.streets.findIndex(s => s.fog);
    if (!state.streets[target]?.fog && living >= 0) target = living;
    render(); return;
  }
  if (streetEl) {
    const i = Number(streetEl.dataset.street);
    target = i;
    if (selected >= 0 && CARD_BY_ID[state.hand[selected]]?.target === 'street') tryPlay(selected, i);
    else render();
  }
});

document.addEventListener('keydown', e => {
  if (e.target.tagName === 'INPUT') return;
  const k = e.key.toLowerCase();
  if (k === 'h') { showHelp = !showHelp; render(); return; }
  if (k === 'm') { setMuted(!isMuted()); render(); return; }
  if (state.phase === 'title' && (k === 'enter' || k === ' ')) {
    e.preventDefault();
    state = startRun(createRun(state.seedText, state.difficulty)); save(); render(); return;
  }
  if (state.phase !== 'play') return;
  if (/^[1-9]$/.test(k)) {
    const i = Number(k) - 1;
    if (state.hand[i]) {
      selected = i;
      if (CARD_BY_ID[state.hand[i]].target !== 'street') tryPlay(i, target); else render();
    }
  } else if (k === 'arrowleft' || k === 'a') { target = Math.max(0, target - 1); render(); }
  else if (k === 'arrowright' || k === 'd') { target = Math.min(2, target + 1); render(); }
  else if (k === 'enter' && selected >= 0) tryPlay(selected, target);
  else if (k === ' ') { e.preventDefault(); doEndTurn(); }
  else if (k === 'escape') { selected = -1; showHelp = false; render(); }
});

// ---------- deterministic screenshot staging (real renders of this same UI) ----------
function stageShot(kind) {
  if (kind === 'title') { state = createRun('first-lantern', 'standard'); return; }
  state = startRun(createRun('first-lantern', 'standard'));
  if (kind === 'play') {
    // A mid-run table: night 4, two relics claimed, a crimson chain already lit.
    state.relics = ['fog-bell', 'crimson-seal'];
    state.deck.push('dragon-lantern', 'glass-harbour', 'vault-of-dawn', 'silent-snow');
    state.score = 486;
    startNight(state, 4);
    state.hand = ['flare-dart', 'cinder-kick', 'heart-of-coal', 'paper-shield', 'tide-lamp', 'ember-rain'];
    state.oil = 9; state.shield = 6;
    playCard(state, 0, 1);           // Flare Dart into the brute
    playCard(state, 0, 1);           // Cinder Kick — crimson chain ×2
    selected = 0; target = 1;        // Heart of Coal aimed, chain ready to flare
  } else if (kind === 'win') {
    state.night = 8; state.phase = 'win'; state.score = 2140; state.townHp = 17;
    state.relics = ['fog-bell', 'oil-flask', 'night-cat', 'crimson-seal'];
    state.deck.push('dragon-lantern', 'glass-harbour', 'vault-of-dawn', 'silent-snow', 'last-match');
    state.stats = { cardsPlayed: 87, chains: 31, bestChain: 5, fogBanished: 24, damageDealt: 612 };
    state.streets.forEach(s => { s.fog = null; });
    state.hand = ['paper-shield', 'tide-lamp', 'flare-dart'];
    state.log.push('Dawn. The Moonless is gone and every lantern still burns.');
  } else if (kind === 'loss') {
    state.night = 6; state.phase = 'loss'; state.score = 731; state.townHp = 0; state.shield = 0; state.oil = 0;
    state.relics = ['fog-bell', 'azure-prism'];
    state.stats = { cardsPlayed: 54, chains: 18, bestChain: 4, fogBanished: 13, damageDealt: 388 };
    state.log.push('The last lantern goes out. The fog keeps the town.');
  }
}

paintBackdrop();
const shot = params.get('shot');
if (shot) stageShot(shot);
render();
window.__lanternfall = { get state() { return state; }, playCard: tryPlay, endTurn: doEndTurn };
