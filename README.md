# Ember Sigil — Roguelike Deckbuilder

[![make.fun bounty](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ls2297218287-ship-it/roguelike-deckbuilder/rank.svg)
![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ls2297218287-ship-it/roguelike-deckbuilder/reward.svg)

Entry for the make.fun bounty: [Make the best roguelike deckbuilder game](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)

> Badge note: the three badges above follow the make.fun badge URL format
> (`/badge/<bounty>.svg`, `/badge/<bounty>/<owner>/<repo>/rank.svg`,
> `/badge/<bounty>/<owner>/<repo>/reward.svg`) with repository name
> `roguelike-deckbuilder`. If the repository is created under a different
> name, update the rank/reward badge URLs to match before submitting.

An original roguelike deckbuilder for the desktop browser. Climb **10 floors**
of the burning reliquary as the Ashwalker: fight turn-based card battles,
draft **1 of 3** cards after every victory, collect relics, rest, shop, gamble
with ghosts — and dethrone **The Sigil Tyrant**. Death is permanent; every run
is seeded and different.

![Battle](screenshots/02-battle.png)

## How to play

Open `game/index.html` in any desktop browser — it runs fully offline from
static files, with **zero network requests** and no dependencies.

| Input | Action |
|---|---|
| Mouse click on a card | Play it (click an enemy first to target it) |
| `1`–`9` | Play the card in that hand slot |
| `E` / `Space` | End turn |
| `D` | View your deck |
| `M` | Mute / unmute sound |
| `R` | Restart the run |

## The run

- **10-floor climb** — each floor you choose your path: Battle, Elite,
  Rest Site, Merchant, or Strange Event; floor 5 guards a relic, floor 10 is
  the boss.
- **Turn-based combat** — 3 Energy per turn, draw 5, enemy **intents** shown
  up front, Block / Burn / Weak / Vulnerable / Strength status system,
  multi-hit and AoE cards, Exhaust.
- **Deckbuilding** — 25-card pool across common/uncommon/rare; draft 1 of 3
  after each battle (or skip), upgrade cards at rest sites, buy and remove
  cards at the merchant.
- **Relics** — 8 passive relics from elites, events, and the shop
  (extra draw, energy, strength, healing, gold…).
- **Events** — shrines, wandering smiths, ember springs, a gambling ghost.
- **HUD & scoring** — HP, gold, floor, deck size, relics, score, and a live
  run timer; victory screen with star rating, kills, cards played, and time.
  Best score persists in `localStorage`.
- **Presentation** — gradient ember/violet reliquary theme, animated enemy
  sigils, fanned hand with hover lift, combat log, synthesized WebAudio
  sound effects (mutable).

![Draft reward](screenshots/03-reward.png)

## Project layout

```
main.ts               Node 22+ entry: self-check + balance simulation / static server
game/
  index.html          page structure & HUD
  style.css           ember reliquary theme
  game.js             card pool, enemies, relics, combat, map, shop, events
screenshots/          real rendered captures (start / battle / reward / victory)
LICENSE               MIT
```

## Verify / run

```sh
node main.ts            # checks files, offline-ness, and simulates 600 full runs
node main.ts --serve    # optional: serve game/ at http://localhost:8138
```

Deterministic demo states (used for the screenshots) are available via URL
parameters, e.g. `game/index.html?seed=20261213&state=battle`
(`state` = `start` | `battle` | `reward` | `victory`).

## License

MIT — see [LICENSE](LICENSE). All code, names, and card designs are original;
no commercial game assets are used.
