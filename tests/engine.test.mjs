// Lanternfall engine tests — run: node tests/engine.test.mjs
import assert from 'node:assert';
import { CARDS, RELICS } from '../game/src/data.js';
import { createRun, startRun, playCard, endTurn, chooseMarket, cardCost, serialize, deserialize } from '../game/src/engine.js';
import { CARD_BY_ID } from '../game/src/data.js';

let passed = 0;
const t = (name, fn) => { fn(); passed++; console.log('ok -', name); };

t('42 cards, 12 relics, three colours', () => {
  assert.equal(CARDS.length, 42);
  assert.equal(RELICS.length, 12);
  for (const c of ['gold', 'azure', 'crimson'])
    assert.equal(CARDS.filter(x => x.colour === c).length, 14);
  assert.equal(new Set(CARDS.map(c => c.id)).size, 42);
});

t('seed reproduces the same opening', () => {
  const a = startRun(createRun('abc', 'standard'));
  const b = startRun(createRun('abc', 'standard'));
  assert.deepEqual(a.hand, b.hand);
  assert.deepEqual(a.streets.map(s => [s.fog.kind, s.fog.hp, s.fog.intent]),
                   b.streets.map(s => [s.fog.kind, s.fog.hp, s.fog.intent]));
  const c = startRun(createRun('xyz', 'standard'));
  assert.notDeepEqual(a.hand, c.hand);
});

t('oil gates expensive cards', () => {
  const s = startRun(createRun('oil', 'standard'));
  s.hand = ['dragon-lantern']; s.oil = 2;
  assert.equal(playCard(s, 0, 0).ok, false);
  s.oil = 3;
  assert.equal(playCard(s, 0, 0).ok, true);
  assert.equal(s.oil, 0);
});

t('crimson chain adds flare damage', () => {
  const s = startRun(createRun('chain', 'standard'));
  s.hand = ['flare-dart', 'cinder-kick']; s.oil = 9;
  const hp0 = s.streets[1].fog.hp;
  playCard(s, 0, 1);           // 4 dmg
  const r = playCard(s, 0, 1); // 7 + 2 chain
  assert.equal(r.chain, 2);
  assert.equal(hp0 - s.streets[1].fog.hp, 13);
});

t('gold chain shields, azure chain draws', () => {
  const s = startRun(createRun('chain2', 'standard'));
  s.hand = ['paper-shield', 'street-warden']; s.oil = 9; s.shield = 0;
  playCard(s, 0, 0); playCard(s, 0, 0);
  assert.equal(s.shield, 6 + 4 + 2);
  const s2 = startRun(createRun('chain3', 'standard'));
  s2.hand = ['mist-reader', 'tide-lamp']; s2.oil = 9;
  playCard(s2, 0, 0);
  const before = s2.hand.length;
  playCard(s2, 0, 0); // draw 2 + chain draw 1
  assert.equal(s2.hand.length, before - 1 + 3);
});

t('fog intents resolve on end turn; freeze skips', () => {
  const s = startRun(createRun('intent', 'standard'));
  s.streets.forEach(st => { st.fog.intent = 'attack'; st.fog.intentValue = 5; st.fog.weaken = 0; });
  s.streets[0].fog.frozen = true;
  s.shield = 0; const hp = s.townHp;
  endTurn(s);
  assert.equal(hp - s.townHp, 10);
});

t('empty oil darkens the town (+1 damage)', () => {
  const s = startRun(createRun('dark', 'standard'));
  s.streets.forEach((st, i) => { if (i) st.fog = null; st.fog && (st.fog.intent = 'attack', st.fog.intentValue = 5, st.fog.weaken = 0); });
  s.shield = 0; s.oil = 0; const hp = s.townHp;
  endTurn(s);
  assert.equal(hp - s.townHp, 6);
});

t('clearing a night opens the market; choosing advances', () => {
  const s = startRun(createRun('market', 'standard'));
  s.hand = ['last-match', 'last-match', 'last-match']; s.oil = 9;
  s.streets.forEach(st => { st.fog.hp = 5; });
  playCard(s, 0, 0); playCard(s, 0, 1);
  assert.equal(s.phase, 'play');
  playCard(s, 0, 2);
  assert.equal(s.phase, 'market');
  assert.ok(s.market.offers.length >= 3);
  chooseMarket(s, 0);
  assert.equal(s.phase, 'play');
  assert.equal(s.night, 2);
});

t('loss is reachable and final', () => {
  const s = startRun(createRun('loss', 'blackout'));
  s.townHp = 3; s.shield = 0;
  s.streets[0].fog.intent = 'attack'; s.streets[0].fog.intentValue = 9; s.streets[0].fog.weaken = 0;
  endTurn(s);
  assert.equal(s.phase, 'loss');
  assert.equal(playCard(s, 0, 0).ok, false);
});

t('extinguished colour costs +1', () => {
  const s = startRun(createRun('ext', 'standard'));
  s.extinguished = 'gold';
  assert.equal(cardCost(s, CARD_BY_ID['paper-shield']), 2);
  assert.equal(cardCost(s, CARD_BY_ID['cool-flame']), 1);
});

t('save / load round-trips', () => {
  const s = startRun(createRun('save', 'ember'));
  playCard(s, 0, 0);
  const back = deserialize(serialize(s));
  assert.deepEqual(back.hand, s.hand);
  assert.equal(back.score, s.score);
});

t('a greedy bot can finish runs (win or loss) across seeds', () => {
  let wins = 0, losses = 0;
  for (let seed = 0; seed < 40; seed++) {
    const s = startRun(createRun('bot-' + seed, 'standard'));
    let guard = 0;
    while ((s.phase === 'play' || s.phase === 'market') && guard++ < 3000) {
      if (s.phase === 'market') { chooseMarket(s, 0); continue; }
      // play the most damaging affordable card at the weakest fog, else end turn
      let best = -1, bestVal = -1;
      s.hand.forEach((id, i) => {
        const c = CARD_BY_ID[id];
        if (cardCost(s, c) > s.oil) return;
        const v = (c.fx.dmg || 0) + (c.fx.dmgAll || 0) * 2 + (c.fx.shield || 0) * 0.7 + (c.fx.draw || 0) * 3 + (c.fx.oil || 0) * 2 + (c.fx.heal || 0);
        if (v > bestVal) { bestVal = v; best = i; }
      });
      if (best < 0) { endTurn(s); continue; }
      const living = s.streets.map((st, i) => st.fog ? i : -1).filter(i => i >= 0);
      const target = living.sort((a, b) => s.streets[a].fog.hp - s.streets[b].fog.hp)[0] ?? 0;
      if (!playCard(s, best, target).ok) endTurn(s);
      if (s.hand.length === 0 && s.phase === 'play') endTurn(s);
    }
    assert.ok(s.phase === 'win' || s.phase === 'loss', `seed ${seed} ended in ${s.phase}`);
    if (s.phase === 'win') wins++; else losses++;
  }
  console.log(`   bot record: ${wins} wins / ${losses} losses on Standard`);
  assert.ok(wins > 0, 'game must be winnable');
});

console.log(`\n${passed} tests passed`);
