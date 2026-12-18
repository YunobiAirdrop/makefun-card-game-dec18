# Emberfall Duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/YunobiAirdrop/makefun-card-game-dec18/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/YunobiAirdrop/makefun-card-game-dec18/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

A complete, original card duel for the browser. Five rivals sit across the
table — Pippa the Kindler (34 HP) up to the Ashen Sovereign (92 HP) — and
every one of them **telegraphs its next move** before it lands, so each hand
is a decision: race it, guard through it, weaken it, or build a combo.

## How it plays

- **Three suits, one triangle.** Ember burns Thorn, Thorn drinks Tide, Tide
  douses Ember. A card played into its winning matchup deals **+2 Sundered**
  damage. Suits differ by colour *and* glyph shape (flame / droplet / leaf).
- **Combos.** Playing the same suit back-to-back grows a combo streak worth
  +1 damage per step; Seedburst pays +3 per combo step.
- **Energy.** 3 energy a turn, growing to 5; cards cost 0–3. Hand of 5,
  draw/discard piles reshuffle, guard, heal, burn/poison over time, weaken,
  card draw and energy refunds all combine.
- **The ladder.** Win a duel, draft 1 of 3 new cards (one rare guaranteed),
  heal 8, face the next rival. Rivals strike, guard, hex, drain — and charge
  up heavy blows (19–23 damage) you can see coming a turn ahead.
- **Score** for every point of damage, duel bonuses, biggest-hit tracking,
  victory and defeat screens with full run stats.

## Controls

- Mouse: hover to inspect a card, click to play it, click **END TURN**.
- Keys **1–7** play a card, **Space/Enter** ends the turn, **←/→** move
  selection, **M** mutes. All sound is synthesized with WebAudio — no files.

## Run it

Static files, no build step, no network: serve `game/` with any static HTTP
server and open `index.html` in desktop Chrome.

Hand-in: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts` copies
`game/` + `screenshots/` to `out/` and writes `out/dossier.json`.

## Layout

- `game/src/cards.js` — suits, the 21-card pool, starter deck, drafting
- `game/src/state.js` — rivals, battle rules, intents, combos
- `game/src/render.js` — table, portraits, cards, every screen
- `game/src/effects.js` — particles, floating numbers, shake, card flights
- `game/src/audio.js` — WebAudio-synthesized sound effects
- `game/src/main.js` — input and screen flow
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover` etc.)

MIT licensed. Original idea, art, names and sounds.
