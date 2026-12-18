# Lanternfall 灯落

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/GGKKSG/lanternfall-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/GGKKSG/lanternfall-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A lantern-keeper card game: for eight nights, fog creatures press down three streets of a
night town — and the fog plays with an open hand. Every intent (attack, dim your oil, steal a
card, advance, extinguish a colour) is shown face-up, so each turn is a puzzle you can read.

## How it plays

- **Three streets, one town.** Lantern Row, Canal Steps and Bell Market each hold a fog creature
  with its own life total and intent card. Your hand answers theirs; the town's life is yours.
- **Three lantern colours, one chain rule.** Playing same-colour cards back-to-back builds a
  chain, drawn on the table as linked lanterns: **gold** chains add shield every step,
  **azure** chains draw extra cards, **crimson** chains flare for growing bonus damage.
- **One shared pool of oil.** Strong cards drink from the same oil (+3 a turn, leftovers kept).
  A huge crimson turn starves tomorrow's gold guard — and ending a turn on empty oil darkens
  the town, so fog hits harder.
- **Eight nights, then the Moonless.** Clear all three streets to open the **night market**:
  draft a card, claim a relic, or burn a weak card to thin your deck. On night 8 the Moonless
  takes the centre street and extinguishes a whole colour each turn (+1 oil cost), forcing you
  to rebuild your chain around the dark.
- **42 cards, 12 relics, 3 difficulties** (Ember / Standard / Blackout), seeded runs
  (`?seed=your-words` reproduces the same fog), local save/continue, synthesized WebAudio
  chimes, full keyboard play (1–9 select, ←/→ aim, Enter play, Space end turn, M mute, H help).

## Run it

```sh
python3 -m http.server -d game 8080   # then open http://localhost:8080
# entry program (Node 22): copies game/ + screenshots/ and writes dossier.json
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
node tests/engine.test.mjs            # engine tests incl. a bot balance sweep
```

The game is static files under `game/` with no build step, no library and no network request:
`game/src/data.js` (42 cards, 12 relics, fog, nights), `game/src/engine.js` (pure seeded
rules, DOM-free), `game/src/main.js` (table UI + painted backdrop), `game/src/audio.js`
(synthesized sound), `game/src/style.css`.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
